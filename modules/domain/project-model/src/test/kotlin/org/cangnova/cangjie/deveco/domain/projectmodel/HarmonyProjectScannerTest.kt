package org.cangnova.cangjie.deveco.domain.projectmodel

import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

class HarmonyProjectScannerTest {
    @Test
    fun `scan builds modules with type, module build profile and local dependency edges`() {
        withTempProject { root ->
            write(
                root,
                "build-profile.json5",
                """
                {
                  // 工程级配置（含未知字段，应被忽略）
                  "app": { "products": [ { "name": "default", "compatibleSdkVersion": "5.0.0(12)" } ] },
                  "modules": [
                    { "name": "entry", "srcPath": "./entry", "targets": [ { "name": "default" } ] },
                    { "name": "common", "srcPath": "./common" },
                  ],
                }
                """.trimIndent(),
            )
            write(
                root,
                "entry/build-profile.json5",
                """{ "apiType": "stageMode", "targets": [ { "name": "default", "runtimeOS": "HarmonyOS" } ] }""",
            )
            write(
                root,
                "entry/module.json5",
                """
                {
                  "module": {
                    "name": "entry",
                    "type": "entry",
                    "deviceTypes": ["phone"],
                    "abilities": [ { "name": "EntryAbility" } ],
                    "pages": "${'$'}profile:main_pages"
                  }
                }
                """.trimIndent(),
            )
            write(
                root,
                "entry/oh-package.json5",
                """
                {
                  "name": "entry",
                  "dependencies": {
                    "common": "file:../common",
                    "@ohos/hypium": "1.0.19",
                  },
                }
                """.trimIndent(),
            )
            write(root, "common/module.json5", """{ "module": { "name": "common", "type": "har" } }""")
            write(root, "common/oh-package.json5", """{ "name": 'common' }""")

            val snapshot = HarmonyProjectScanner.scan(root)

            assertEquals(2, snapshot.modules.size, "应扫描出 entry 与 common 两个模块：${snapshot.issues}")
            assertTrue(snapshot.issues.none { it.contains("本地依赖") }, "本地依赖应全部匹配：${snapshot.issues}")

            val entry = snapshot.module("entry")
            assertNotNull(entry)
            assertEquals("entry", entry.type)
            assertEquals("stageMode", entry.buildProfile.apiType, "应解析模块级 build-profile.json5")

            // 只保留 file: 本地依赖，外部版本依赖被排除
            assertEquals(1, entry.localDependencies.size)
            val local = entry.localDependencies.single()
            assertEquals("common", local.name)
            assertEquals("common", local.targetRelativePath)
            assertEquals("common", local.targetModuleName)

            assertEquals("har", snapshot.module("common")?.type)
            assertEquals(listOf("entry" to "common"), snapshot.localDependencyEdges)
        }
    }

    @Test
    fun `scan records issues for missing module directory`() {
        withTempProject { root ->
            write(
                root,
                "build-profile.json5",
                """{ "app": {}, "modules": [ { "name": "ghost", "srcPath": "./ghost" } ] }""",
            )

            val snapshot = HarmonyProjectScanner.scan(root)

            assertTrue(snapshot.modules.isEmpty())
            assertTrue(snapshot.issues.any { it.contains("模块目录不存在") }, "应记录模块目录缺失：${snapshot.issues}")
        }
    }

    @Test
    fun `scan on non directory reports issue`() {
        val missing = File(System.getProperty("java.io.tmpdir"), "harmony-not-exist-${System.nanoTime()}")
        val snapshot = HarmonyProjectScanner.scan(missing)

        assertTrue(snapshot.modules.isEmpty())
        assertTrue(snapshot.issues.any { it.contains("不是目录") })
    }

    private fun withTempProject(block: (File) -> Unit) {
        val root = Files.createTempDirectory("harmony-scan").toFile()
        try {
            block(root)
        } finally {
            root.deleteRecursively()
        }
    }

    private fun write(root: File, relativePath: String, content: String) {
        val file = File(root, relativePath)
        file.parentFile.mkdirs()
        file.writeText(content)
    }
}
