/*
 * Copyright 2026 LinQingYing. and contributors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * The use of this software is governed by the Apache License 2.0,
 * which allows users to freely use, modify, and distribute the code,
 * provided they adhere to the terms of the license.
 *
 * The software is provided "as-is", and the authors are not responsible for
 * any damages or issues arising from its use.
 *
 */

package org.cangnova.cangjie.toolchain.api

import com.intellij.openapi.util.SystemInfo
import java.nio.file.Path
import kotlin.io.path.exists
import kotlin.io.path.isDirectory
import kotlin.io.path.listDirectoryEntries
import kotlin.io.path.name

/**
 * 仓颉 SDK 的发行形态。
 *
 * 本插件只支持 [HARMONY_OS]：通用仓颉 SDK 不含 `ohos.*` 鸿蒙开发包，
 * 无法支撑 HarmonyOS 仓颉工程，且其 `.cjo` 与上游分析链的格式代次可能不一致。
 */
enum class CangjieSdkKind {
    /** DevEco SDK Manager 下发的鸿蒙仓颉 SDK（`compiler/` 布局 + `oh-uni-package.json`）。 */
    HARMONY_OS,

    /** cangjie-lang.cn 的通用仓颉 SDK（`bin/` + `modules/` 布局），本插件不支持。 */
    GENERIC,

    /** 既不像鸿蒙也不像通用的目录。 */
    UNKNOWN,
}

/**
 * 仓颉 SDK 的目录布局解析结果。
 *
 * ## 鸿蒙仓颉 SDK 的实测布局（以官方发行包为样本）
 * ```
 * cangjie/                            <- SDK 根（= homePath）
 *   oh-uni-package.json               <- 鸿蒙 SDK 标识（apiVersion / version / releaseType）
 *   NOTICE.txt  SysR.cj
 *   compiler/                         <- 工具链根
 *     envsetup.bat | envsetup.ps1 | envsetup.sh
 *     bin/    cjc.exe  cjc-frontend.exe  libcangjie-lsp.dll
 *     lib/  runtime/  third_party/  tools/（LSPServer.exe 等）
 *     modules/                        <- 标准库 cjo
 *       <target>/std/ 下的 .cjo        （另含 encoding / crypto / net / numeric / log /
 *                                       fuzz / serialization / compress 等模块目录）
 *   build/                            <- 平台/开发包 cjo
 *     <ohos target>/ohos/ 下的 ohos.xxx.cjo   <- 鸿蒙开发包（ability / component / ark_interop …）
 *     x86_64-w64-mingw32/macro/ohos/          <- 宏 cjo + 宏动态库
 *   c_wrapper_diff/<target>/ 与 c_wrapper_mock/<target>/ 下的 .so
 *   musl/usr/…
 * ```
 * `<target>` 取值实测为 `linux_ohos_aarch64_llvm`、`linux_ohos_x86_64_llvm`、`windows_x86_64_llvm`。
 *
 * ## 与通用 SDK 的差异
 * | 项 | 通用 SDK | 鸿蒙 SDK |
 * |---|---|---|
 * | 工具链根 | `<root>` | `<root>/compiler` |
 * | 可执行 | `<root>/bin` | `<root>/compiler/bin` |
 * | 标准库 | `<root>/modules/<os>_<arch>_cjnative` | `<root>/compiler/modules/<target>_llvm` |
 * | 鸿蒙开发包 | 无 | `<root>/build/<ohos target>/ohos` |
 *
 * 因此「按布局识别 + 只用鸿蒙」既可挡住通用 SDK，也能把标准库与鸿蒙开发包
 * 一并交给 [libraryRootDirs] 去注册为项目库。
 */
class CangjieSdkLayout private constructor(
    /** 形态判定结果。 */
    val kind: CangjieSdkKind,
    /** SDK 根目录（用户选择的目录，即 `homePath`）。 */
    val root: Path,
) {
    /** 工具链根目录：鸿蒙 SDK 为 `<root>/compiler`，其余为 `<root>`。 */
    val toolchainHome: Path =
        if (kind == CangjieSdkKind.HARMONY_OS) root.resolve(COMPILER_DIR) else root

    /** 可执行文件目录（`cjc` / `cjc-frontend` / LSP 服务等）。 */
    val binDir: Path = toolchainHome.resolve("bin")

    /** 环境脚本（`envsetup.bat|ps1|sh`），鸿蒙 SDK 位于工具链根。 */
    val envSetupFile: Path? = listOf("envsetup.bat", "envsetup.ps1", "envsetup.sh")
        .map(toolchainHome::resolve)
        .firstOrNull { it.exists() }

    /** 鸿蒙标识文件 `oh-uni-package.json`。 */
    val ohUniPackageFile: Path = root.resolve(OH_UNI_PACKAGE_FILE)

    /** 选中用于 IDE 分析的目标（如 `linux_ohos_aarch64_llvm`）。 */
    val target: String? = selectTarget()

    /** 标准库模块根：`<toolchainHome>/modules/<target>`（含 std 及各模块目录）。 */
    val modulesDir: Path? = target?.let { toolchainHome.resolve(MODULES_DIR).resolve(it) }
        ?.takeIf { it.exists() && it.isDirectory() }

    /** 鸿蒙开发包根：`<root>/build/<ohos target>/ohos`。 */
    val ohosPackagesDir: Path? = target?.let { t ->
        listOf(root.resolve(BUILD_DIR).resolve(t).resolve(OHOS_DIR))
            .firstOrNull { it.exists() && it.isDirectory() }
    }

    /** 宏目录（宿主侧 `macro` 目录），鸿蒙 SDK 位于 `build/<host-triple>/macro`。 */
    val macroDir: Path? = run {
        val buildDir = root.resolve(BUILD_DIR)
        if (!buildDir.exists() || !buildDir.isDirectory()) return@run null
        runCatching {
            buildDir.listDirectoryEntries()
                .filter { it.isDirectory() }
                .map { it.resolve(MACRO_DIR) }
                .firstOrNull { it.exists() && it.isDirectory() }
        }.getOrNull()
    }

    /**
     * 需要注册为项目库的目录（顺序即优先级）：
     * 标准库在前、鸿蒙开发包在后，二者都通过 `CjWorkspaceModelSync` 进入 Workspace Model。
     */
    val libraryRootDirs: List<Path> = listOfNotNull(modulesDir, ohosPackagesDir)

    /** 因形态不受支持而拒绝的原因；为 `null` 表示布局本身可用。 */
    val layoutRejectionReason: String? = when {
        kind == CangjieSdkKind.HARMONY_OS -> null
        kind == CangjieSdkKind.GENERIC ->
            "检测到通用仓颉 SDK：本插件仅支持 DevEco SDK Manager 下发的鸿蒙仓颉 SDK" +
                "（需含 `$OH_UNI_PACKAGE_FILE` 与 `$COMPILER_DIR/$MODULES_DIR`）。"
        else ->
            "无法识别为仓颉 SDK：既没有鸿蒙标识 `$OH_UNI_PACKAGE_FILE`，" +
                "也没有通用布局的 `$MODULES_DIR`。"
    }

    /** 是否可作为 IDE 分析的 SDK 使用（仅形态层面，不含版本门槛）。 */
    val isUsable: Boolean
        get() = layoutRejectionReason == null && modulesDir != null

    override fun toString(): String =
        "CangjieSdkLayout(kind=$kind, target=$target, toolchainHome=$toolchainHome)"

    private fun selectTarget(): String? {
        val modulesRoot = toolchainHome.resolve(MODULES_DIR)
        if (!modulesRoot.exists() || !modulesRoot.isDirectory()) return null
        val available = runCatching {
            modulesRoot.listDirectoryEntries().filter { it.isDirectory() }.map { it.name }
        }.getOrNull().orEmpty()
        if (available.isEmpty()) return null

        // 显式覆盖（调试/特殊目标用）。
        val override = System.getProperty(TARGET_OVERRIDE_PROPERTY)?.takeIf { it.isNotBlank() }
        if (override != null && available.contains(override)) return override

        // 鸿蒙工程优先设备目标：aarch64 再 x86_64。
        for (preferred in PREFERRED_OHOS_TARGETS) {
            if (available.contains(preferred)) return preferred
        }
        // 退宿主目标。
        hostTargetName()?.let { if (available.contains(it)) return it }
        return available.first()
    }

    private fun hostTargetName(): String? {
        val os = when {
            SystemInfo.isWindows -> "windows"
            SystemInfo.isMac -> "darwin"
            SystemInfo.isLinux -> "linux"
            else -> return null
        }
        // 用 os.arch 判定，避免依赖平台版本的 SystemInfo 便捷字段。
        val archName = System.getProperty("os.arch").orEmpty().lowercase()
        val arch = when {
            archName.contains("aarch64") || archName.contains("arm64") -> "aarch64"
            archName.contains("64") -> "x86_64"
            else -> return null
        }
        return "${os}_${arch}_llvm"
    }

    companion object {
        const val OH_UNI_PACKAGE_FILE: String = "oh-uni-package.json"
        const val COMPILER_DIR: String = "compiler"
        const val MODULES_DIR: String = "modules"
        const val BUILD_DIR: String = "build"
        const val OHOS_DIR: String = "ohos"
        const val MACRO_DIR: String = "macro"

        /** 目标覆盖开关（调试用，默认不设）。 */
        const val TARGET_OVERRIDE_PROPERTY: String = "cangjie.sdk.target"

        /** 鸿蒙设备目标优先级。 */
        private val PREFERRED_OHOS_TARGETS = listOf(
            "linux_ohos_aarch64_llvm",
            "linux_ohos_x86_64_llvm",
        )

        fun detect(root: Path): CangjieSdkLayout =
            CangjieSdkLayout(kind = detectKind(root), root = root)

        private fun detectKind(root: Path): CangjieSdkKind {
            if (!root.exists() || !root.isDirectory()) return CangjieSdkKind.UNKNOWN

            val hasOhUniPackage = root.resolve(OH_UNI_PACKAGE_FILE).exists()
            val hasCompilerModules = root.resolve(COMPILER_DIR).resolve(MODULES_DIR).isDirectory()
            val hasBuildDir = root.resolve(BUILD_DIR).isDirectory()

            if (hasOhUniPackage || (hasCompilerModules && hasBuildDir)) return CangjieSdkKind.HARMONY_OS

            val hasGenericLayout = root.resolve(MODULES_DIR).isDirectory() && root.resolve("bin").isDirectory()
            if (hasGenericLayout) return CangjieSdkKind.GENERIC

            return CangjieSdkKind.UNKNOWN
        }
    }
}
