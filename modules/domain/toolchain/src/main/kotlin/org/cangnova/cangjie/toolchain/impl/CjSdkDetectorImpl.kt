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

package org.cangnova.cangjie.toolchain.impl

import com.intellij.openapi.util.SystemInfo
import org.cangnova.cangjie.toolchain.CangJieSdkVersion
import org.cangnova.cangjie.toolchain.api.CjSdk
import org.cangnova.cangjie.toolchain.api.CjSdkDetector
import org.cangnova.cangjie.toolchain.utils.SdkVersionParser
import java.nio.file.Files
import java.nio.file.Path
import java.util.concurrent.TimeUnit
import kotlin.io.path.exists
import kotlin.io.path.isDirectory

/**
 * SDK 检测器的默认实现
 *
 * 移植自 intellij-ide `modules/domain/toolchain/impl/CjSdkDetectorImpl.kt`。
 */
internal class CjSdkDetectorImpl : CjSdkDetector {
    override val requiredExecutables: List<String> = listOf("cjc")

    override fun isValidSdk(homePath: Path): Boolean {
        if (!homePath.exists() || !homePath.isDirectory()) return false
        val binPath = homePath.resolve("bin")
        if (!binPath.exists() || !binPath.isDirectory()) return false
        return checkRequiredExecutables(homePath).isEmpty()
    }

    override fun detectVersion(homePath: Path): CangJieSdkVersion? {
        if (!isValidSdk(homePath)) return null

        val cjcExecutable = getExecutablePath(homePath, "cjc")
        if (!Files.isExecutable(cjcExecutable)) return null

        return try {
            val process = ProcessBuilder(cjcExecutable.toString(), "--version")
                .redirectErrorStream(true)
                .start()
            val output = process.inputStream.bufferedReader().readLines()
            val completed = process.waitFor(5, TimeUnit.SECONDS)
            if (!completed) {
                process.destroyForcibly()
                return null
            }
            SdkVersionParser.parseVersionFromOutput(output)
        } catch (e: Exception) {
            null
        }
    }

    override fun createSdk(homePath: Path, customName: String?): CjSdk? {
        if (!isValidSdk(homePath)) return null

        val version = detectVersion(homePath)
        return CjSdk(
            id = SdkVersionParser.generateSdkId(version),
            name = customName ?: SdkVersionParser.generateSdkName(version),
            homePath = homePath,
            version = version,
            isValid = version != null,
        )
    }

    override fun checkRequiredExecutables(homePath: Path): List<String> =
        requiredExecutables.filterNot { execName ->
            val execPath = getExecutablePath(homePath, execName)
            execPath.exists() && (execPath.toFile().canExecute() || Files.isExecutable(execPath))
        }

    private fun getExecutablePath(homePath: Path, execName: String): Path {
        val executableName = if (SystemInfo.isWindows) "$execName.exe" else execName
        return homePath.resolve("bin").resolve(executableName)
    }
}
