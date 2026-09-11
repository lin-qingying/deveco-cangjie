package org.cangnova.cangjie.deveco.domain.projectmodel

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class HarmonyProjectModelParserTest {
    @Test
    fun `normalizeJson5 strips comments trailing commmas and single quotes`() {
        val json5 = """
            {
              // 行注释
              "a": 1, // 行尾注释
              "b": 'single-quoted', /* 块注释 */
              "c": "http://x/y",
              "d": {
                "e": 2,
              },
            }
        """.trimIndent()

        val normalized = HarmonyProjectModelParser.normalizeJson5(json5)
        // 字符串内的 // 应保留
        assertTrue(normalized.contains("http://x/y"), "string content must be preserved: $normalized")
        // 单引号归一
        assertTrue(normalized.contains("\"single-quoted\""), "single quotes must be normalized: $normalized")
        // 行/块注释被移除
        assertTrue(!normalized.contains("行注释"), "comments must be removed: $normalized")
        // 尾逗号被移除：不应出现 ,}
        assertTrue(!normalized.contains(",}"), "trailing commas must be removed: $normalized")
    }

    @Test
    fun `parseBuildProfile extracts app and modules`() {
        val json5 = """
            {
              "app": {
                "signingConfigs": [],
                "products": [
                  { "name": "default", "compatibleSdkVersion": "5.0.0(12)" }
                ]
              },
              "modules": [
                { "name": "entry", "srcPath": "./entry", "targets": [ { "name": "default" } ] }
              ]
            }
        """.trimIndent()

        val model = HarmonyProjectModelParser.parseBuildProfile(json5)
        assertEquals("default", model.app.products.single().name)
        assertEquals("5.0.0(12)", model.app.products.single().compatibleSdkVersion)
        assertEquals("entry", model.modules.single().name)
        assertEquals("default", model.modules.single().targets.single().name)
    }

    @Test
    fun `parseModuleJson extracts module entry`() {
        val json5 = """
            {
              "module": {
                "name": "entry",
                "type": "entry",
                "deviceTypes": [ "phone", "tablet" ]
              }
            }
        """.trimIndent()

        val model = HarmonyProjectModelParser.parseModuleJson(json5)
        assertEquals("entry", model.module?.name)
        assertEquals("entry", model.module?.type)
        assertEquals(listOf("phone", "tablet"), model.module?.deviceTypes)
    }

    @Test
    fun `parseBuildProfile tolerates trailing commas across newlines`() {
        // 真实 DevEco 文件常见写法：尾逗号后换行再闭合
        val json5 = """
            {
              "app": { "products": [ { "name": "default" } ] },
              "modules": [
                { "name": "entry", "srcPath": "./entry" },
                { "name": "common", "srcPath": "./common" },
              ],
            }
        """.trimIndent()

        val model = HarmonyProjectModelParser.parseBuildProfile(json5)
        assertEquals(listOf("entry", "common"), model.modules.map { it.name })
    }

    @Test
    fun `parseModuleBuildProfile extracts apiType and targets`() {
        val json5 = """
            {
              // 模块级
              "apiType": "stageMode",
              "targets": [ { "name": "default", "runtimeOS": "HarmonyOS" } ],
              "buildOption": { "debuggable": true },
            }
        """.trimIndent()

        val profile = HarmonyProjectModelParser.parseModuleBuildProfile(json5)
        assertEquals("stageMode", profile.apiType)
        assertEquals("default", profile.targets.single().name)
    }

    @Test
    fun `parseOhPackage extracts dependencies`() {
        val json5 = """
            {
              "name": "entry",
              "version": "1.0.0",
              "dependencies": {
                "@ohos/hypium": "1.0.19",
                "hypium": "1.0.19"
              }
            }
        """.trimIndent()

        val model = HarmonyProjectModelParser.parseOhPackage(json5)
        assertEquals("entry", model.name)
        assertEquals("1.0.19", model.dependencies["@ohos/hypium"])
    }
}