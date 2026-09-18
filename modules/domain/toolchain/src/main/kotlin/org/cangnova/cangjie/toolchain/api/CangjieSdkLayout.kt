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
import java.nio.file.Files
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
 * ## 鸿蒙仓颉 SDK 26.x 起的新布局（`api/` + `build-tools/`）
 * ```
 * cangjie/                            <- SDK 根（= homePath）
 *   oh-uni-package.json               <- 鸿蒙 SDK 标识（apiVersion / version / releaseType）
 *   build-tools/                      <- 工具链根
 *     bin/    cjc.exe  cjc-frontend.exe
 *     modules/<target>/std/ 下的 .cjo  <- 标准库声明（另含 std.cjo、libstd.*.bc）
 *     lib/  runtime/lib/<target>/  tools/bin/（LSPServer.exe 等）
 *   api/                              <- 鸿蒙开发包
 *     lib/<target>/ohos/ohos.*.cjo    <- ohos.* 开发包声明（同目录另有 .so）
 *     lib/<target>/kit/kit.*.cjo      <- kit.* 开发包声明
 *     modules/<target>/kit 或 ohos 目录下的 .cj.d <- 对应头文件
 *     macro/ohos/                     <- 宏 cjo + 宏动态库
 * ```
 * `<target>` 取值实测为 `linux_ohos_aarch64_cjnative`、`linux_ohos_x86_64_cjnative`、
 * `windows_x86_64_cjnative`。
 *
 * ## 旧布局（26 之前，`compiler/` + `build/`）——仍继续支持
 * ```
 * cangjie/
 *   oh-uni-package.json
 *   compiler/                         <- 工具链根
 *     bin/  lib/  runtime/  third_party/  tools/（LSPServer.exe 等）
 *     modules/<target>_llvm/std/      <- 标准库 cjo
 *   build/<ohos target>/ohos/         <- ohos.* 开发包
 *   build/<host triple>/macro/        <- 宏 cjo
 * ```
 *
 * ## 与通用 SDK 的差异
 * | 项 | 通用 SDK | 鸿蒙 SDK |
 * |---|---|---|
 * | 工具链根 | `<root>` | `<root>/build-tools` 或 `<root>/compiler` |
 * | 可执行 | `<root>/bin` | `<工具链根>/bin` |
 * | 标准库 | `<root>/modules/<os>_<arch>_cjnative` | `<工具链根>/modules/<target>` |
 * | 鸿蒙开发包 | 无 | 新：`<root>/api/lib/<target>/ohos|kit`；旧：`<root>/build/<ohos target>/ohos` |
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
    /**
     * 工具链根目录：新版（26.x）为 `<root>/build-tools`，旧版为 `<root>/compiler`，其余为 `<root>`。
     */
    val toolchainHome: Path = when {
        kind != CangjieSdkKind.HARMONY_OS -> root
        root.resolve(BUILD_TOOLS_DIR).isDirectory() -> root.resolve(BUILD_TOOLS_DIR)
        else -> root.resolve(COMPILER_DIR)
    }

    /** 是否为新版（`api/` + `build-tools/`）布局。 */
    val isNewLayout: Boolean =
        kind == CangjieSdkKind.HARMONY_OS && root.resolve(BUILD_TOOLS_DIR).isDirectory()

    /** 可执行文件目录（`cjc` / `cjc-frontend` / LSP 服务等）。 */
    val binDir: Path = toolchainHome.resolve("bin")

    /** 环境脚本（`envsetup.bat|ps1|sh`），鸿蒙 SDK 位于工具链根。 */
    val envSetupFile: Path? = listOf("envsetup.bat", "envsetup.ps1", "envsetup.sh")
        .map(toolchainHome::resolve)
        .firstOrNull { it.exists() }

    /** 鸿蒙标识文件 `oh-uni-package.json`。 */
    val ohUniPackageFile: Path = root.resolve(OH_UNI_PACKAGE_FILE)

    /** 鸿蒙组件清单的解析结果；文件缺失或不可解析时为 `null`。 */
    val ohUniPackageInfo: OhUniPackageInfo? by lazy { parseOhUniPackage(ohUniPackageFile) }

    /** 选中用于 IDE 分析的目标（如 `linux_ohos_aarch64_llvm`）。 */
    val target: String? = selectTarget()

    /** 标准库模块根：`<toolchainHome>/modules/<target>`（含 std 及各模块目录）。 */
    val modulesDir: Path? = target?.let { toolchainHome.resolve(MODULES_DIR).resolve(it) }
        ?.takeIf { it.exists() && it.isDirectory() }

    /**
     * 鸿蒙开发包根（`.cjo` 所在目录），按布局分派：
     * 1. 新版：`<root>/api/lib/<选中 target>/ohos`（另有 `<root>/api/lib/<target>/kit` 供 kit 包）；
     * 2. 旧版：`<root>/build/<选中的 target>/ohos`（常规，目标名与 `compiler/modules` 一致）；
     * 3. 各自回退：新版在 `api/lib/<任一 target>/{ohos,kit}`、旧版在 `build/<任一 target>/ohos`
     *    中声明最全的一个（按 `.cjo` 数量取最多）——部分 SDK 的目录按宿主三元组命名，
     *    与模块目标名不一致。
     */
    val ohosPackagesDir: Path? = run {
        if (isNewLayout) return@run newLayoutOhosDir()

        val byTarget = target
            ?.let { root.resolve(BUILD_DIR).resolve(it).resolve(OHOS_DIR) }
            ?.takeIf { it.exists() && it.isDirectory() }
        if (byTarget != null) return@run byTarget

        val buildDir = root.resolve(BUILD_DIR)
        if (!buildDir.exists() || !buildDir.isDirectory()) return@run null
        runCatching {
            buildDir.listDirectoryEntries()
                .filter { it.isDirectory() }
                .map { it.resolve(OHOS_DIR) }
                .filter { it.exists() && it.isDirectory() }
                .maxByOrNull { collectCjoFiles(it).size }
        }.getOrNull()
    }

    /** 新版布局下挑选 ohos 开发包目录：优先选中目标，否则取声明最多的 `api/lib/<target>/{ohos,kit}`。 */
    private fun newLayoutOhosDir(): Path? {
        val apiLib = root.resolve(API_DIR).resolve(API_LIB_DIR)
        if (!apiLib.exists() || !apiLib.isDirectory()) return null

        val candidates = runCatching {
            apiLib.listDirectoryEntries()
                .filter { it.isDirectory() }
                .flatMap { t -> listOf(OHOS_DIR, KIT_DIR).map { t.resolve(it) } }
                .filter { it.exists() && it.isDirectory() }
        }.getOrDefault(emptyList())
        if (candidates.isEmpty()) return null

        target?.let { t ->
            candidates.firstOrNull { it.parent.name == t && it.name == OHOS_DIR }
                ?.let { return it }
        }
        return candidates.maxByOrNull { collectCjoFiles(it).size }
    }

    /**
     * 宏目录：
     * 1. 新版：`<root>/api/macro`（其下直接是宏 `.cjo` 与宏动态库）；
     * 2. 旧版：`<root>/build/<host triple>/macro`。
     */
    val macroDir: Path? = run {
        if (isNewLayout) {
            return@run root.resolve(API_DIR).resolve(MACRO_DIR)
                .takeIf { it.exists() && it.isDirectory() }
        }
        val buildDir = root.resolve(BUILD_DIR)
        if (!buildDir.exists() || !buildDir.isDirectory()) return@run null
        runCatching {
            buildDir.listDirectoryEntries()
                .filter { it.isDirectory() }
                .map { it.resolve(MACRO_DIR) }
                .firstOrNull { it.exists() && it.isDirectory() }
        }.getOrNull()
    }

    /** 新版布局的 kit 包根：`<root>/api/lib/<target>/kit`（旧布局为 `null`）。 */
    val kitPackagesDir: Path? = if (isNewLayout) {
        root.resolve(API_DIR).resolve(API_LIB_DIR)
            .resolve(target ?: "").resolve(KIT_DIR)
            .takeIf { it.exists() && it.isDirectory() }
    } else {
        null
    }

    /**
     * 需要注册为项目库的目录（顺序即优先级）：
     * 标准库在前、鸿蒙开发包（ohos / kit）在后，二者都通过 `CjWorkspaceModelSync` 进入 Workspace Model。
     */
    val libraryRootDirs: List<Path> = listOfNotNull(modulesDir, ohosPackagesDir, kitPackagesDir)

    /**
     * 当前目标的可读声明文件，仅供展示/定位，不追加到 [libraryRootDirs]。
     * 新布局的 api/modules 与二进制 api/lib 分离；这里只枚举，不按包名跨目录猜测合并对象。
     */
    val cjdFiles: List<Path>
        get() = (collectCjdFiles(modulesDir) + collectCjdFiles(
            if (isNewLayout) target?.let { root.resolve(API_DIR).resolve(MODULES_DIR).resolve(it) } else null
        )).distinct()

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

    /** 标准库模块目录：`<toolchainHome>/modules/<target>/std`。 */
    val stdDir: Path? = modulesDir?.resolve(STD_DIR)

    /** 标准库声明（`std` 目录下的 `.cjo`）。非空是 `import std.core` 能解析的前提。 */
    val stdCjoFiles: List<Path> by lazy { collectCjoFiles(stdDir) }

    /** 鸿蒙开发包声明（`ohos.*.cjo` 与新版 `kit.*.cjo`）。 */
    val ohosCjoFiles: List<Path>
        get() = collectCjoFiles(ohosPackagesDir) + collectCjoFiles(kitPackagesDir)

    /** 宏产物（`build/<host triple>/macro/ohos` 目录下的 `.cjo`）。 */
    val macroCjoFiles: List<Path> by lazy { collectCjoFiles(macroDir) }

    /** 标准库之外的附加模块目录名（`encoding` / `net` / `crypto` …）。 */
    val additionalModuleNames: List<String> by lazy {
        val dir = modulesDir ?: return@lazy emptyList()
        runCatching {
            dir.listDirectoryEntries()
                .filter { it.isDirectory() && it.name != STD_DIR }
                .map { it.name }
                .sorted()
        }.getOrDefault(emptyList())
    }

    /** 编译器主可执行文件（`compiler/bin/cjc[.exe]`）。 */
    val cjcExecutable: Path
        get() = binDir.resolve(if (SystemInfo.isWindows) "cjc.exe" else "cjc")

    /** 编译器前端（`compiler/bin/cjc-frontend[.exe]`）。 */
    val cjcFrontendExecutable: Path
        get() = binDir.resolve(if (SystemInfo.isWindows) "cjc-frontend.exe" else "cjc-frontend")

    /** SDK 根目录下的组件清单文件是否存在。 */
    val hasOhUniPackageFile: Boolean get() = ohUniPackageFile.exists()

    /**
     * 执行完整性校验：逐项核对本 SDK 是否**真的具备**建立仓颉解析所需的部件。
     *
     * 与 [isUsable] 的区别是要害所在：`isUsable` 只看布局形态（目录在不在），
     * 而这里继续核对**声明是否真的有**——标准库 `std` 目录下的 `.cjo`（含 `std.core.cjo`）
     * 与鸿蒙开发包 `ohos.*.cjo` 各自非空。二者正是插件要注册进 Workspace Model
     * 的库根（见 [libraryRootDirs]）；任一为空，编辑器侧会静默出现
     * 「库没有可用的二进制根」或 `import std.core` 永不解析。
     *
     * 形态不符时不做后续判定，只返回一条明确的拒绝原因。
     */
    fun inspect(): CangjieSdkIntegrity {
        if (kind != CangjieSdkKind.HARMONY_OS) {
            val reason = layoutRejectionReason ?: "无法识别的目录布局"
            return CangjieSdkIntegrity(
                listOf(
                    SdkCheckResult(
                        name = "SDK 形态",
                        severity = SdkCheckSeverity.REQUIRED,
                        passed = false,
                        detail = reason,
                    )
                )
            )
        }

        val info = ohUniPackageInfo
        val hasVersionField = info != null && (info.version != null || info.apiVersion != null)
        val manifestDetail = when {
            !hasOhUniPackageFile -> "文件不存在：$ohUniPackageFile"
            info == null -> "文件无法解析：$ohUniPackageFile"
            !hasVersionField -> "清单缺少 version/apiVersion 字段：$ohUniPackageFile"
            else -> "displayName=${info.displayName ?: "-"}, version=${info.version ?: "-"}, " +
                "apiVersion=${info.apiVersion ?: "-"}"
        }

        val currentTarget = target
        val targetDetail = currentTarget
            ?: "在 $toolchainHome/$MODULES_DIR 下找不到任何目标目录"

        val stdPathText = stdDir?.toString() ?: "目录不存在"
        val stdDetail = if (stdCjoFiles.isNotEmpty()) {
            "${stdCjoFiles.size} 个 .cjo（$stdDir）"
        } else {
            "无 .cjo：$stdPathText"
        }

        val hasStdCore = stdCjoFiles.any { it.name == STD_CORE_FILE }
        val stdCoreDetail = if (hasStdCore) {
            "存在（import std.core 的声明来源）"
        } else {
            "缺失：$stdPathText/$STD_CORE_FILE"
        }

        val ohosPathText = ohosPackagesDir?.toString()
            ?: if (isNewLayout) {
                "在 $root/$API_DIR/$API_LIB_DIR/<target>/$OHOS_DIR|$KIT_DIR 下找不到鸿蒙开发包目录"
            } else {
                "在 $root/$BUILD_DIR/*/$OHOS_DIR 下找不到鸿蒙开发包目录"
            }
        val ohosDetail = if (ohosCjoFiles.isNotEmpty()) {
            "${ohosCjoFiles.size} 个 .cjo（$ohosPathText）"
        } else {
            "无 .cjo：$ohosPathText"
        }

        val additionalModulesDetail = if (additionalModuleNames.isEmpty()) {
            "$MODULES_DIR/<target> 下除 $STD_DIR 外没有其它模块目录"
        } else {
            additionalModuleNames.joinToString(", ")
        }

        val macroPathText = macroDir?.toString()
            ?: if (isNewLayout) {
                "$API_DIR/$MACRO_DIR 不存在"
            } else {
                "$BUILD_DIR/<host triple>/$MACRO_DIR 不存在"
            }
        val macroDetail = if (macroCjoFiles.isNotEmpty()) {
            "${macroCjoFiles.size} 个 .cjo（$macroPathText）"
        } else {
            "无宏 .cjo：$macroPathText"
        }

        val checks = listOf(
            SdkCheckResult(
                name = "SDK 形态",
                severity = SdkCheckSeverity.REQUIRED,
                passed = true,
                detail = "鸿蒙仓颉 SDK（工具链根 $toolchainHome）",
            ),
            SdkCheckResult(
                name = "鸿蒙组件清单 $OH_UNI_PACKAGE_FILE",
                severity = SdkCheckSeverity.REQUIRED,
                passed = hasVersionField,
                detail = manifestDetail,
            ),
            SdkCheckResult(
                name = "编译器 cjc",
                severity = SdkCheckSeverity.REQUIRED,
                passed = cjcExecutable.exists(),
                detail = if (cjcExecutable.exists()) cjcExecutable.toString() else "缺失：$cjcExecutable",
            ),
            SdkCheckResult(
                name = "编译器前端 cjc-frontend",
                severity = SdkCheckSeverity.RECOMMENDED,
                passed = cjcFrontendExecutable.exists(),
                detail = if (cjcFrontendExecutable.exists()) "存在" else "缺失：$cjcFrontendExecutable",
            ),
            SdkCheckResult(
                name = "平台目标 $MODULES_DIR/<target>",
                severity = SdkCheckSeverity.REQUIRED,
                passed = currentTarget != null,
                detail = targetDetail,
            ),
            SdkCheckResult(
                name = "标准库声明 $MODULES_DIR/<target>/$STD_DIR",
                severity = SdkCheckSeverity.REQUIRED,
                passed = stdCjoFiles.isNotEmpty(),
                detail = stdDetail,
            ),
            SdkCheckResult(
                name = "标准库核心 $STD_CORE_FILE",
                severity = SdkCheckSeverity.REQUIRED,
                passed = hasStdCore,
                detail = stdCoreDetail,
            ),
            SdkCheckResult(
                name = "鸿蒙开发包 $OHOS_PACKAGE_PREFIX*/$KIT_PACKAGE_PREFIX*",
                severity = SdkCheckSeverity.REQUIRED,
                passed = ohosCjoFiles.any {
                    it.name.startsWith(OHOS_PACKAGE_PREFIX) || it.name.startsWith(KIT_PACKAGE_PREFIX)
                },
                detail = ohosDetail,
            ),
            SdkCheckResult(
                name = "标准库附加模块",
                severity = SdkCheckSeverity.RECOMMENDED,
                passed = additionalModuleNames.isNotEmpty(),
                detail = additionalModulesDetail,
            ),
            SdkCheckResult(
                name = "宏产物",
                severity = SdkCheckSeverity.RECOMMENDED,
                passed = macroCjoFiles.isNotEmpty(),
                detail = macroDetail,
            ),
        )

        return CangjieSdkIntegrity(checks)
    }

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
        // 退宿主目标（新旧后缀都试）。
        for (hostCandidate in hostTargetNames()) {
            if (available.contains(hostCandidate)) return hostCandidate
        }
        return available.first()
    }

    /** 宿主目标候选名，旧版 `_llvm` 在前、新版 `_cjnative` 在后。 */
    private fun hostTargetNames(): List<String> {
        val base = hostTargetBaseName() ?: return emptyList()
        return listOf("${base}_llvm", "${base}_cjnative")
    }

    private fun hostTargetBaseName(): String? {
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
        return "${os}_${arch}"
    }

    companion object {
        const val OH_UNI_PACKAGE_FILE: String = "oh-uni-package.json"
        const val COMPILER_DIR: String = "compiler"
        const val BUILD_TOOLS_DIR: String = "build-tools"
        const val MODULES_DIR: String = "modules"
        const val BUILD_DIR: String = "build"
        const val API_DIR: String = "api"
        const val API_LIB_DIR: String = "lib"
        const val OHOS_DIR: String = "ohos"
        const val KIT_DIR: String = "kit"
        const val MACRO_DIR: String = "macro"

        /** 标准库模块目录名（`modules/<target>/std`）。 */
        const val STD_DIR: String = "std"

        /** 标准库核心声明文件名（`import std.core` 的直接依据）。 */
        const val STD_CORE_FILE: String = "std.core.cjo"

        /** 鸿蒙开发包文件名前缀（`ohos.ability.cjo`、`ohos.component.cjo` …）。 */
        const val OHOS_PACKAGE_PREFIX: String = "ohos."

        /** 鸿蒙 kit 包文件名前缀（新版布局：`kit.AbilityKit.cjo` …）。 */
        const val KIT_PACKAGE_PREFIX: String = "kit."

        /** 仓颉编译产物扩展名。 */
        const val CJO_EXTENSION: String = ".cjo"

        /** 目标覆盖开关（调试用，默认不设）。 */
        const val TARGET_OVERRIDE_PROPERTY: String = "cangjie.sdk.target"

        /** 鸿蒙设备目标优先级（旧版 `_llvm` 与新版 `_cjnative` 后缀并存）。 */
        private val PREFERRED_OHOS_TARGETS = listOf(
            "linux_ohos_aarch64_llvm",
            "linux_ohos_x86_64_llvm",
            "linux_ohos_aarch64_cjnative",
            "linux_ohos_x86_64_cjnative",
        )

        fun detect(root: Path): CangjieSdkLayout =
            CangjieSdkLayout(kind = detectKind(root), root = root)

        private fun detectKind(root: Path): CangjieSdkKind {
            if (!root.exists() || !root.isDirectory()) return CangjieSdkKind.UNKNOWN

            val hasOhUniPackage = root.resolve(OH_UNI_PACKAGE_FILE).exists()
            val hasCompilerModules = root.resolve(COMPILER_DIR).resolve(MODULES_DIR).isDirectory()
            val hasBuildDir = root.resolve(BUILD_DIR).isDirectory()
            // 新版（26.x）布局：工具链在 build-tools/，开发包在 api/lib/<target>/{ohos,kit}。
            val hasBuildTools = root.resolve(BUILD_TOOLS_DIR).isDirectory()
            val hasApiPackages = root.resolve(API_DIR).resolve(API_LIB_DIR).isDirectory()

            if (hasOhUniPackage ||
                (hasCompilerModules && hasBuildDir) ||
                (hasBuildTools && hasApiPackages)
            ) return CangjieSdkKind.HARMONY_OS

            val hasGenericLayout = root.resolve(MODULES_DIR).isDirectory() && root.resolve("bin").isDirectory()
            if (hasGenericLayout) return CangjieSdkKind.GENERIC

            return CangjieSdkKind.UNKNOWN
        }

        /** 只读枚举声明文件，不将目录、大小写变体或 `.cj.d.txt` 当作 sidecar。 */
        private fun collectCjdFiles(dir: Path?): List<Path> {
            if (dir == null || !Files.isDirectory(dir)) return emptyList()
            return try {
                Files.walk(dir).use { paths ->
                    paths.filter { path ->
                        org.cangnova.cangjie.CjSourceKind.fromFileName(path.fileName.toString()) ==
                            org.cangnova.cangjie.CjSourceKind.DECLARATION &&
                            Files.isRegularFile(path) && Files.isReadable(path)
                    }.sorted().toList()
                }
            } catch (_: java.io.IOException) {
                emptyList()
            } catch (_: java.io.UncheckedIOException) {
                emptyList()
            }
        }

        /**
         * 收集目录下的 `.cjo` 文件（递归至多 [maxDepth] 层）。
         *
         * 目录形态在同版本内稳定（`std/`、`ohos/` 下均为平铺文件），但不同 SDK 版本
         * 可能按包分层，故保留有限递归；读目录失败按「没有文件」处理，不抛异常。
         */
        private fun collectCjoFiles(dir: Path?, maxDepth: Int = 3): List<Path> {
            if (dir == null || !dir.exists() || !dir.isDirectory()) return emptyList()
            val result = mutableListOf<Path>()
            fun visit(current: Path, depth: Int) {
                val entries = runCatching { current.listDirectoryEntries() }.getOrNull() ?: return
                for (entry in entries) {
                    if (entry.isDirectory()) {
                        if (depth < maxDepth) visit(entry, depth + 1)
                    } else if (entry.name.endsWith(CJO_EXTENSION)) {
                        result.add(entry)
                    }
                }
            }
            visit(dir, 1)
            return result
        }
    }
}

/**
 * `oh-uni-package.json` 的轻量解析结果。
 *
 * 只取完整性校验与展示需要的字段。该文件是 DevEco SDK Manager 生成的单层组件清单，
 * 形如 `{"apiVersion":"15","displayName":"Cangjie","version":"5.0.5.165","releaseType":"Beta2"}`，
 * 因此不引入 JSON 依赖，直接按字段名提取。
 */
data class OhUniPackageInfo(
    val displayName: String?,
    val version: String?,
    val apiVersion: String?,
    val releaseType: String?,
)

/** 解析 `oh-uni-package.json`；文件缺失、为空或读取失败时返回 `null`。 */
private fun parseOhUniPackage(file: Path): OhUniPackageInfo? {
    if (!file.exists()) return null
    val text = runCatching { Files.readString(file) }.getOrNull() ?: return null
    if (text.isBlank()) return null

    fun field(name: String): String? =
        Regex("\"$name\"\\s*:\\s*\"([^\"]*)\"")
            .find(text)
            ?.groupValues
            ?.get(1)
            ?.takeIf { it.isNotBlank() }

    return OhUniPackageInfo(
        displayName = field("displayName"),
        version = field("version"),
        apiVersion = field("apiVersion"),
        releaseType = field("releaseType"),
    )
}
