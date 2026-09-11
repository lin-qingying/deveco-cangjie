package org.cangnova.cangjie.toolchain

import java.io.File

/**
 * 鸿蒙工程级工具链配置。
 *
 * 来源：
 * - `local.properties`：`sdk.dir` / `hwsdk.dir` / `nodejs.dir`（DevEco 同步时写入）；
 * - `hvigor/hvigor-config.json5`：`hvigorVersion`（best-effort 提取，供诊断/日志）。
 *
 * 注意：`local.properties` 的值可能包含 Windows 反斜杠路径，故不使用
 * [java.util.Properties]（会把 `\` 当转义符），改为按行解析。
 *
 * 纯文件系统实现，可独立单测。
 */
data class HarmonyProjectToolchainConfig(
    val projectRoot: File,
    val sdkDir: File?,
    val hwsdkDir: File?,
    val nodejsDir: File?,
    val hvigorVersion: String?,
    val issues: List<String> = emptyList(),
) {
    companion object {
        const val LOCAL_PROPERTIES_FILE = "local.properties"
        const val HVIGOR_CONFIG_FILE = "hvigor/hvigor-config.json5"

        private const val KEY_SDK_DIR = "sdk.dir"
        private const val KEY_HWSDK_DIR = "hwsdk.dir"
        private const val KEY_NODEJS_DIR = "nodejs.dir"

        private val HVIGOR_VERSION_REGEX = Regex("\"hvigorVersion\"\\s*:\\s*\"([^\"]+)\"")

        fun load(projectRoot: File): HarmonyProjectToolchainConfig {
            val issues = mutableListOf<String>()

            val localProperties = File(projectRoot, LOCAL_PROPERTIES_FILE)
            val properties = if (localProperties.isFile) {
                readProperties(localProperties)
            } else {
                issues += "缺少 $LOCAL_PROPERTIES_FILE"
                emptyMap()
            }

            val hvigorConfig = File(projectRoot, HVIGOR_CONFIG_FILE)
            val hvigorVersion = if (hvigorConfig.isFile) {
                HVIGOR_VERSION_REGEX.find(hvigorConfig.readText())?.groupValues?.get(1)
            } else {
                issues += "缺少 $HVIGOR_CONFIG_FILE"
                null
            }

            return HarmonyProjectToolchainConfig(
                projectRoot = projectRoot,
                sdkDir = properties[KEY_SDK_DIR].resolveAgainst(projectRoot),
                hwsdkDir = properties[KEY_HWSDK_DIR].resolveAgainst(projectRoot),
                nodejsDir = properties[KEY_NODEJS_DIR].resolveAgainst(projectRoot),
                hvigorVersion = hvigorVersion,
                issues = issues.toList(),
            )
        }

        /** 按行解析 `key=value`（`#`/`!` 开头为注释，`=` 与 `:` 均可作分隔符）。 */
        private fun readProperties(file: File): Map<String, String> =
            file.readLines()
                .asSequence()
                .map { it.trim() }
                .filter { it.isNotEmpty() && !it.startsWith("#") && !it.startsWith("!") }
                .mapNotNull { line ->
                    val separator = line.indexOfFirst { it == '=' || it == ':' }
                    if (separator <= 0) {
                        null
                    } else {
                        line.substring(0, separator).trim() to line.substring(separator + 1).trim()
                    }
                }
                .filter { (_, value) -> value.isNotEmpty() }
                .toMap()

        private fun String?.resolveAgainst(base: File): File? =
            this?.let { raw -> File(raw).let { if (it.isAbsolute) it else File(base, raw) } }
    }
}
