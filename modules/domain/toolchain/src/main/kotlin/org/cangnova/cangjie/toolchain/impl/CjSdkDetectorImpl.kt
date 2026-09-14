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

import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.util.SystemInfo
import com.intellij.util.text.SemVer
import org.cangnova.cangjie.toolchain.CangJieSdkVersion
import org.cangnova.cangjie.toolchain.api.CangjieSdkKind
import org.cangnova.cangjie.toolchain.api.CangjieSdkLayout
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
 * 移植自 intellij-ide `modules/domain/toolchain/impl/CjSdkDetectorImpl.kt`，
 * 并按 DevEco 形态改造：**只接受鸿蒙仓颉 SDK**（[CangjieSdkKind.HARMONY_OS]）。
 *
 * 判定分两层：
 * 1. 形态（[isValidSdk]）—— 按目录布局判定，必须是 `compiler/` 布局 + `oh-uni-package.json`；
 *    通用仓颉 SDK（根下 `bin/` + `modules/`）直接拒绝（它没有 `ohos.*` 鸿蒙开发包）。
 * 2. 版本（[createSdk]）—— 工具链版本不低于 [MIN_SUPPORTED_VERSION]：上游分析链的 `.cjo`
 *    解析面向上游 1.0.x 起的格式，更早产物（如 0.53.x）包名字段布局不同，会被解成 JSON
 *    元数据，导致库符号整体不解析。
 */
internal class CjSdkDetectorImpl : CjSdkDetector {
    override val requiredExecutables: List<String> = listOf("cjc")

    override fun isValidSdk(homePath: Path): Boolean {
        if (!homePath.exists() || !homePath.isDirectory()) return false

        val layout = CangjieSdkLayout.detect(homePath)
        val rejection = layout.layoutRejectionReason
        if (rejection != null) {
            LOG.info("Rejected Cangjie SDK at $homePath: $rejection")
            return false
        }

        val binDir = layout.binDir
        if (!binDir.exists() || !binDir.isDirectory()) {
            LOG.info("Rejected Cangjie SDK at $homePath: 可执行目录不存在（$binDir）")
            return false
        }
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
        val versionOk = satisfiesMinimumVersion(version)
        if (version != null && !versionOk) {
            LOG.warn(
                "Cangjie SDK at $homePath has toolchain version ${version.semver}, " +
                    "below the minimum supported $MIN_SUPPORTED_VERSION; " +
                    "its .cjo format is not consumable by the bundled analyzer. " +
                    "Install a newer HarmonyOS Cangjie SDK from DevEco SDK Manager."
            )
        }
        return CjSdk(
            id = SdkVersionParser.generateSdkId(version),
            name = customName ?: SdkVersionParser.generateSdkName(version),
            homePath = homePath,
            version = version,
            isValid = version != null && versionOk,
        )
    }

    override fun checkRequiredExecutables(homePath: Path): List<String> =
        requiredExecutables.filterNot { execName ->
            val execPath = getExecutablePath(homePath, execName)
            execPath.exists() && (execPath.toFile().canExecute() || Files.isExecutable(execPath))
        }

    /** 版本门槛：上游分析链要求工具链不低于 [MIN_SUPPORTED_VERSION]。 */
    private fun satisfiesMinimumVersion(version: CangJieSdkVersion?): Boolean {
        if (version == null) return false
        val minimum = SemVer.parseFromText(MIN_SUPPORTED_VERSION) ?: return true
        return version.semver >= minimum
    }

    private fun getExecutablePath(homePath: Path, execName: String): Path {
        val executableName = if (SystemInfo.isWindows) "$execName.exe" else execName
        return CangjieSdkLayout.detect(homePath).binDir.resolve(executableName)
    }

    private companion object {
        val LOG: Logger = Logger.getInstance(CjSdkDetectorImpl::class.java)

        /**
         * 最低支持的工具链版本。
         *
         * 上游分析链按 1.0.x 起的 `.cjo` 格式实现（标识与字段布局）；更早的产物会被解成
         * 错误包名，进而导致库符号整体不解析。可用系统属性 `cangjie.sdk.minVersion` 覆盖以便排查。
         */
        val MIN_SUPPORTED_VERSION: String =
            System.getProperty("cangjie.sdk.minVersion")?.takeIf { it.isNotBlank() } ?: "1.0.0"
    }
}
