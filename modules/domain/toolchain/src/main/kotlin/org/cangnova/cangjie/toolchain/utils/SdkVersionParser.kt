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

package org.cangnova.cangjie.toolchain.utils

import com.intellij.util.text.SemVer
import org.cangnova.cangjie.toolchain.CangJieSdkVersion

/**
 * SDK 版本解析工具
 *
 * 移植自 intellij-ide `modules/domain/toolchain/utils/SdkVersionParser.kt`。
 * 负责从 `cjc --version` 输出中解析版本信息。
 */
object SdkVersionParser {
    private val COMPILER_REGEX = Regex("""Cangjie Compiler:\s*(.+)""")
    private val TARGET_REGEX = Regex("""Target:\s*(.+)""")
    private val TYPE_REGEX = Regex("""\(([^()]+)\)""")

    /**
     * 从 `cjc --version` 的输出中解析版本信息。
     *
     * 输出格式示例：
     * ```
     * Cangjie Compiler: 1.0.1 (cjnative)
     * Target: x86_64-w64-mingw32
     * ```
     *
     * @param output 命令输出行列表
     * @return 解析的版本信息，失败返回 null
     */
    fun parseVersionFromOutput(output: List<String>): CangJieSdkVersion? {
        if (output.isEmpty()) return null

        var versionLine: String? = null
        var target: String? = null

        for (line in output) {
            COMPILER_REGEX.find(line)?.let { versionLine = it.groupValues[1].trim() }
            TARGET_REGEX.find(line)?.let { target = it.groupValues[1].trim() }
        }

        if (versionLine == null || target == null) return null

        var versionText = versionLine
        var type: String? = null
        TYPE_REGEX.find(versionText)?.let { match ->
            type = match.groupValues[1]
            versionText = versionText.replace(TYPE_REGEX, "").trim()
        }

        val semVer = SemVer.parseFromText(versionText) ?: return null

        return CangJieSdkVersion(semver = semVer, targetPlatform = target, type = type)
    }

    /**
     * 生成 SDK 的默认 ID：`CangJie-x.y.z` 或 `CangJie-x.y.z-type`。
     */
    fun generateSdkId(version: CangJieSdkVersion?): String {
        if (version == null) return "CangJie-Unknown"
        val baseId = "CangJie-${version.semver}"
        return if (version.type != null) "$baseId-${version.type}" else baseId
    }

    /**
     * 生成 SDK 的默认名称：`CangJie x.y.z (type) - targetPlatform`。
     */
    fun generateSdkName(version: CangJieSdkVersion?): String {
        if (version == null) return "CangJie SDK (Unknown)"
        val baseName = "CangJie ${version.semver}"
        return if (version.type != null) {
            "$baseName (${version.type}) - ${version.targetPlatform}"
        } else {
            "$baseName - ${version.targetPlatform}"
        }
    }
}
