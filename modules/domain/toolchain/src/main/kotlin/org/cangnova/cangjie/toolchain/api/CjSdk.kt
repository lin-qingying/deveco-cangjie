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
    /** SDK 的可执行文件目录。 */
    val binPath: Path get() = homePath.resolve("bin")

    /**
     * 标准库路径：依次探测 `{sdkHome}/modules/{os}_{arch}_{toolchain}`（toolchain 先
     * `cjnative`——DevEco SDK Manager 下发的发行布局，实测
     * `modules/windows_x86_64_cjnative/std.cjo`；再 `llvm`——上游 for-ide 假定布局），
     * 都不存在时回退 `{sdkHome}/modules`。
     */
    val stdlibPath: Path
        get() {
            val modulesDir = homePath.resolve("modules")
            val platformBase = "${detectOS()}_${detectArch()}"
            for (suffix in listOf("cjnative", "llvm")) {
                val platformDir = modulesDir.resolve("${platformBase}_$suffix")
                if (platformDir.exists()) return platformDir
            }
            return modulesDir
        }

    private fun detectOS(): String {
        val osName = System.getProperty("os.name").lowercase()
        return when {
            osName.contains("win") -> "windows"
            osName.contains("mac") || osName.contains("darwin") -> "darwin"
            osName.contains("nux") -> "linux"
            else -> "unknown"
        }
    }

    private fun detectArch(): String {
        val osArch = System.getProperty("os.arch").lowercase()
        return when {
            osArch.contains("aarch64") || osArch.contains("arm64") -> "aarch64"
            osArch.contains("x86_64") || osArch.contains("amd64") -> "x86_64"
            else -> "unknown"
        }
    }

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
    fun getEnvironment(): Map<String, String> = CangJieEnv.getInstance(homePath).getEnvVars()
}
