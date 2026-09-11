package org.cangnova.cangjie.deveco

import com.fasterxml.jackson.module.kotlin.jacksonObjectMapper
import com.intellij.testFramework.fixtures.BasePlatformTestCase
import org.cangnova.cangjie.deveco.schema.HarmonySchemaKind
import kotlin.test.assertFalse
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/**
 * 鸿蒙 JSON5 配置 Schema 的识别规则与内置资源冒烟测试。
 *
 * 只验证 [HarmonySchemaKind.accepts] 的纯路径判定与随插件打包的 schema 资源，
 * 不加载宿主 JSON 插件，保证无头环境下稳定。
 *
 * 注：此处避免三参 `assertEquals(String, Object, Object)`——它会被 JUnit3 `TestCase`
 * 的同名成员方法截获（参数含义为 message/expected/actual），导致断言语义错位。
 */
class DevecoHarmonyJsonSchemaProviderTest : BasePlatformTestCase() {
    private val root = "/workspace/demo"

    fun `test build profile is split between project root and module dir`() {
        assertTrue(
            HarmonySchemaKind.PROJECT_BUILD_PROFILE.accepts("build-profile.json5", root, root),
            "工程根 build-profile.json5 应归工程配置",
        )
        assertFalse(
            HarmonySchemaKind.PROJECT_BUILD_PROFILE.accepts("build-profile.json5", "$root/entry", root),
            "模块目录下的 build-profile.json5 不应归工程配置",
        )
        assertTrue(
            HarmonySchemaKind.MODULE_BUILD_PROFILE.accepts("build-profile.json5", "$root/entry", root),
            "模块目录下的 build-profile.json5 应归模块配置",
        )
        assertFalse(
            HarmonySchemaKind.MODULE_BUILD_PROFILE.accepts("build-profile.json5", root, root),
            "工程根 build-profile.json5 不应归模块配置",
        )
    }

    fun `test module and package descriptors are recognized by file name`() {
        assertTrue(
            HarmonySchemaKind.MODULE_CONFIG.accepts("module.json5", "$root/entry/src/main", root),
            "module.json5 应归模块描述",
        )
        assertFalse(
            HarmonySchemaKind.OH_PACKAGE.accepts("module.json5", "$root/entry/src/main", root),
            "module.json5 不应归包描述",
        )
        assertTrue(
            HarmonySchemaKind.OH_PACKAGE.accepts("oh-package.json5", root, root),
            "oh-package.json5 应归包描述",
        )
        assertTrue(
            HarmonySchemaKind.OH_PACKAGE.accepts("oh-package.json", "$root/entry", root),
            "oh-package.json 应归包描述",
        )
        assertFalse(
            HarmonySchemaKind.MODULE_CONFIG.accepts("oh-package.json5", root, root),
            "oh-package.json5 不应归模块描述",
        )
    }

    fun `test unknown files are not claimed`() {
        HarmonySchemaKind.entries.forEach { kind ->
            assertFalse(kind.accepts("package.json", root, root), "${kind.schemaId} 不应认领 package.json")
            assertFalse(kind.accepts("build-profile.json", root, root), "${kind.schemaId} 不应认领 .json 变体")
        }
    }

    fun `test bundled schemas are valid json documents`() {
        val mapper = jacksonObjectMapper()
        HarmonySchemaKind.entries.forEach { kind ->
            val resource = HarmonySchemaKind::class.java.getResourceAsStream(kind.resourcePath)
            assertNotNull(resource, "缺少 schema 资源：${kind.resourcePath}")
            val document = resource.use { mapper.readTree(it) }
            assertTrue(
                document.path("type").asText() == "object",
                "${kind.resourcePath} 根类型应为 object，实际为 ${document.path("type").asText()}",
            )
            assertTrue(document.hasNonNull("title"), "${kind.resourcePath} 应包含 title")
            assertTrue(document.hasNonNull("\$schema"), "${kind.resourcePath} 应声明 \$schema")
        }
    }
}
