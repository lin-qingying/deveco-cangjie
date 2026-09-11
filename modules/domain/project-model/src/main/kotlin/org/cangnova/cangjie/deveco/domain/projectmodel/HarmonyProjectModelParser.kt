package org.cangnova.cangjie.deveco.domain.projectmodel

import com.fasterxml.jackson.databind.DeserializationFeature
import com.fasterxml.jackson.databind.ObjectMapper
import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import com.fasterxml.jackson.module.kotlin.readValue

/**
 * 鸿蒙工程配置文件（JSON5）解析。
 *
 * DevEco 的 build-profile.json5 / module.json5 / oh-package.json5 使用 JSON5 方言
 * （行/块注释、尾逗号、单引号字符串）。Jackson 只解析标准 JSON，这里先做
 * 有状态的 JSON5 → JSON 规整（跟踪字符串状态，避免误删字符串内的 `//` 与尾逗号）。
 *
 * 真实工程文件字段远多于本模块建模的最小子集，故显式关闭
 * `FAIL_ON_UNKNOWN_PROPERTIES`，保证多出的字段不影响已知字段解析。
 */
object HarmonyProjectModelParser {
    private val mapper: ObjectMapper = jacksonObjectMapper().apply {
        configure(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES, false)
    }

    /** 解析 build-profile.json5。 */
    fun parseBuildProfile(content: String): HarmonyProjectModel {
        val json = normalizeJson5(content)
        val app = runCatching { mapper.readValue<HarmonyAppModel>(extractObjectField(json, "app")) }.getOrDefault(HarmonyAppModel())
        val modules = runCatching {
            mapper.readValue<List<HarmonyModuleDescriptor>>(extractArrayField(json, "modules"))
        }.getOrDefault(emptyList())
        return HarmonyProjectModel(app = app, modules = modules)
    }

    /** 解析模块级 build-profile.json5（apiType / targets / entryModules）。 */
    fun parseModuleBuildProfile(content: String): HarmonyModuleBuildProfile =
        runCatching { mapper.readValue<HarmonyModuleBuildProfile>(normalizeJson5(content)) }
            .getOrDefault(HarmonyModuleBuildProfile())

    /** 解析 module.json5。 */
    fun parseModuleJson(content: String): HarmonyModuleJson =
        runCatching { mapper.readValue<HarmonyModuleJson>(normalizeJson5(content)) }
            .getOrDefault(HarmonyModuleJson())

    /** 解析 oh-package.json5 / oh-package.json。 */
    fun parseOhPackage(content: String): HarmonyOhPackage =
        runCatching { mapper.readValue<HarmonyOhPackage>(normalizeJson5(content)) }
            .getOrDefault(HarmonyOhPackage())

    /**
     * JSON5 → JSON：去除注释、尾逗号、单引号字符串。
     */
    fun normalizeJson5(input: String): String {
        val sb = StringBuilder(input.length)
        var i = 0
        var inString = false
        var quoteChar = ' '
        while (i < input.length) {
            val c = input[i]
            val next = input.getOrNull(i + 1)
            when {
                inString -> {
                    when {
                        c == '\\' -> {
                            sb.append(c)
                            val escaped = input.getOrNull(i + 1)
                            if (escaped != null) {
                                sb.append(escaped)
                                i++
                            }
                        }

                        c == quoteChar -> {
                            inString = false
                            sb.append('"') // 单双引号统一闭合为双引号
                        }

                        else -> sb.append(c)
                    }
                }

                c == '"' || c == '\'' -> {
                    inString = true
                    quoteChar = c
                    sb.append('"') // 单双引号统一为双引号
                }

                c == '/' && next == '/' -> { // 行注释
                    i++
                    while (i < input.length && input[i] != '\n') i++
                    sb.append('\n')
                }

                c == '/' && next == '*' -> { // 块注释
                    i += 2
                    while (i < input.length && !(input[i] == '*' && input.getOrNull(i + 1) == '/')) i++
                    i++
                }

                c == ',' -> {
                    // 尾逗号：逗号后（允许跨空白/换行）紧跟 `}` 或 `]` 时跳过逗号本身，保留空白。
                    var lookahead = i + 1
                    while (lookahead < input.length && input[lookahead].isWhitespace()) lookahead++
                    val nextSignificant = input.getOrNull(lookahead)
                    if (nextSignificant != '}' && nextSignificant != ']') {
                        sb.append(c)
                    }
                }

                else -> sb.append(c)
            }
            i++
        }
        return sb.toString()
    }

    /** 提取对象字段值（`"field": { ... }`），要求字段在顶层或嵌套对象中可被简单括号匹配截取。 */
    private fun extractObjectField(json: String, field: String): String = extractField(json, field, '{', '}')

    private fun extractArrayField(json: String, field: String): String = extractField(json, field, '[', ']')

    private fun extractField(json: String, field: String, open: Char, close: Char): String {
        val idx = indexOfField(json, field) ?: return "{}"
        val valueStart = json.indexOf(open, idx)
        if (valueStart < 0) return "{}"
        var depth = 0
        var inStr = false
        var q = ' '
        for (j in valueStart until json.length) {
            val c = json[j]
            if (inStr) {
                if (c == '\\') {
                    continue
                }
                if (c == q) inStr = false
                continue
            }
            when (c) {
                '"', '\'' -> {
                    inStr = true
                    q = c
                }

                open -> depth++
                close -> {
                    depth--
                    if (depth == 0) return json.substring(valueStart, j + 1)
                }
            }
        }
        return "{}"
    }

    private fun indexOfField(json: String, field: String): Int? {
        val pattern = "\"$field\""
        var from = 0
        while (true) {
            val idx = json.indexOf(pattern, from)
            if (idx < 0) return null
            // 确认是字段名（后随冒号）
            val after = json.drop(idx + pattern.length).takeWhile { it.isWhitespace() }
            if (json.getOrNull(idx + pattern.length + after.length) == ':') return idx + pattern.length + after.length
            from = idx + pattern.length
        }
    }
}