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
 * The use of this source code is governed by the Apache License 2.0,
 * which allows users to freely use, modify, and distribute the code,
 * provided they adhere to the terms of the license.
 *
 * The software is provided "as-is", and the authors are not responsible for
 * any damages or issues arising from its use.
 *
 */

package org.cangnova.cangjie.toolchain.api

import com.intellij.openapi.util.SystemInfo
import org.cangnova.cangjie.toolchain.CangJieSdkVersion
import org.cangnova.cangjie.toolchain.env.CangJieEnv
import java.nio.file.Path
import kotlin.io.path.exists

/**
 * 仓颉 SDK 信息
 *
 * 移植自 intellij-ide `modules/domain/toolchain/api/CjSdk.kt`。
 *
 * @property id SDK 唯一标识符，通常 `CangJie-{version}`
 * @property name 显示名称
 * @property homePath SDK 根目录
 * @property version 版本信息（无法解析时为 null）
 * @property isValid 必需可执行文件是否齐全
 */
data class CjSdk(
    val id: String,
    val name: String,
    val homePath: Path,
    val version: CangJieSdkVersion?,
    val isValid: Boolean,
) {
    /**
     * SDK 目录布局（鸿蒙 / 通用 / 未知）。
     *
     * 本插件只支持鸿蒙仓颉 SDK；通用 SDK 的拒绝原因见
     * [CangjieSdkLayout.layoutRejectionReason]。
     */
    val layout: CangjieSdkLayout by lazy { CangjieSdkLayout.detect(homePath) }

    /**
     * 完整性校验结果：必需部件（组件清单 / 编译器 / 平台目标 / 标准库声明 /
     * 鸿蒙开发包声明）是否齐全。报告文案见 [CangjieSdkIntegrity.report]。
     */
    val integrity: CangjieSdkIntegrity by lazy { layout.inspect() }

    /** 该 SDK 是否可被本插件用于 IDE 分析：形态受支持且必需部件齐全（不含版本门槛）。 */
    val isSupported: Boolean get() = integrity.isComplete

    /** 因不可用而拒绝的原因（格式化的多行报告）；[isSupported] 为 true 时为 null。 */
    val unsupportedReason: String? get() = if (isSupported) null else integrity.report()

    /** SDK 的可执行文件目录（鸿蒙 SDK 为 `<root>/compiler/bin`）。 */
    val binPath: Path get() = layout.binDir

    /**
     * 需要注册为项目库的目录：标准库模块目录 + 鸿蒙开发包目录。
     *
     * 例如鸿蒙 SDK 会返回
     * `[<root>/compiler/modules/<target>_llvm, <root>/build/<ohos target>/ohos]`，
     * 前者提供 `std.*` 等标准库声明，后者提供 `ohos.*` 鸿蒙开发包声明。
     */
    val libraryRootDirs: List<Path> get() = layout.libraryRootDirs

    /**
     * 标准库模块目录（保留单目录语义，供只需主标准库的消费方使用）。
     *
     * 鸿蒙 SDK → `<root>/compiler/modules/<target>_llvm`；
     * 通用 SDK → `<root>/modules/<os>_<arch>_cjnative|llvm`；
     * 两者都不存在时回退 `<root>/modules`。
     */
    val stdlibPath: Path
        get() = layout.modulesDir ?: homePath.resolve("modules")

    /**
     * 平台特定的可执行文件路径（Windows 自动补 `.exe`）。
     *
     * @param name 不带后缀的可执行文件名（如 `cjc`、`cjc-frontend`）
     * @param paths 可选路径段，从 [homePath] 起拼接；为空时使用 [binPath]
     */
    fun getExecutable(name: String, vararg paths: String): Path {
        val execName = if (SystemInfo.isWindows) "$name.exe" else name
        return if (paths.isEmpty()) {
            binPath.resolve(execName)
        } else {
            paths.fold(homePath) { acc, p -> acc.resolve(p) }.resolve(execName)
        }
    }

    /** 宏动态库扩展名：Windows `dll` / macOS `dylib` / 其他 `so`。 */
    val macroLibExtension: String
        get() = when {
            SystemInfo.isWindows -> "dll"
            SystemInfo.isMac -> "dylib"
            else -> "so"
        }

    override fun toString(): String = "$name ($version) at $homePath"

    /** SDK 运行环境变量（CANGJIE_HOME / PATH / 动态库路径）。 */
    fun getEnvironment(): Map<String, String> = CangJieEnv.getInstance(layout.toolchainHome).getEnvVars()
}
