package org.cangnova.cangjie.toolchain

import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull
import kotlin.test.assertTrue

class DevEcoToolchainTest {
    // ---------- DevEcoInstallLayout ----------

    @Test
    fun `probe resolves DevEco 6_1 layout`() {
        withTempDir { home ->
            mkdirs(home, "sdk/default/openharmony", "sdk/default/hms", "tools/node", "tools/hvigor", "tools/ohpm", "jbr")

            val layout = DevEcoInstallLayout.probe(home)

            assertEquals(File(home, "sdk/default").path, layout.defaultSdk?.path)
            assertEquals(File(home, "sdk/default/openharmony").path, layout.openHarmonySdk?.path)
            assertEquals(File(home, "sdk/default/hms").path, layout.hmsSdk?.path)
            assertEquals(File(home, "tools/node").path, layout.nodeHome?.path)
            assertEquals(File(home, "tools/hvigor").path, layout.hvigorHome?.path)
            assertEquals(File(home, "tools/ohpm").path, layout.ohpmHome?.path)
            assertEquals(File(home, "jbr").path, layout.jbrHome?.path)
            assertTrue(layout.isUsable)
            assertTrue(layout.issues.isEmpty(), "完整布局不应有 issue：${layout.issues}")
        }
    }

    @Test
    fun `probe reports issues for incomplete layout`() {
        withTempDir { home ->
            mkdirs(home, "sdk/default")

            val layout = DevEcoInstallLayout.probe(home)

            assertTrue(!layout.isUsable)
            assertTrue(layout.issues.any { it.contains("tools/node") }, layout.issues.toString())
            assertTrue(layout.issues.any { it.contains("tools/hvigor") }, layout.issues.toString())
            assertNull(layout.ohpmHome)
        }
    }

    @Test
    fun `probe on missing home reports issue`() {
        val missing = File(System.getProperty("java.io.tmpdir"), "deveco-not-exist-${System.nanoTime()}")
        val layout = DevEcoInstallLayout.probe(missing)

        assertTrue(!layout.isUsable)
        assertTrue(layout.issues.single().contains("不存在"))
    }

    // ---------- HarmonyProjectToolchainConfig ----------

    @Test
    fun `load reads local properties and hvigor version preserving backslashes`() {
        withTempDir { root ->
            // Windows 路径含反斜杠：验证解析不走 java.util.Properties 的转义处理
            val sdkPath = File(System.getProperty("user.home"), "ohos-sdk").path
            val nodePath = File(System.getProperty("user.home"), "nodejs").path
            write(
                File(root, "local.properties"),
                "# 由 DevEco 写入\nsdk.dir=$sdkPath\nnodejs.dir=$nodePath\n",
            )
            write(
                File(root, "hvigor/hvigor-config.json5"),
                """
                {
                  "hvigorVersion": "5.0.0",
                  "dependencies": { "@ohos/hvigor-ohos-plugin": "5.0.0" },
                }
                """.trimIndent(),
            )

            val config = HarmonyProjectToolchainConfig.load(root)

            assertEquals(sdkPath, config.sdkDir?.path)
            assertEquals(nodePath, config.nodejsDir?.path)
            assertEquals("5.0.0", config.hvigorVersion)
            assertNull(config.hwsdkDir)
            assertTrue(config.issues.isEmpty(), "完整配置不应有 issue：${config.issues}")
        }
    }

    @Test
    fun `load reports missing files`() {
        withTempDir { root ->
            val config = HarmonyProjectToolchainConfig.load(root)

            assertNull(config.sdkDir)
            assertNull(config.hvigorVersion)
            assertTrue(config.issues.any { it.contains("local.properties") }, config.issues.toString())
            assertTrue(config.issues.any { it.contains("hvigor-config.json5") }, config.issues.toString())
        }
    }

    // ---------- HvigorEnvironmentResolver ----------

    @Test
    fun `resolve prefers project config and composes PATH without dropping base PATH`() {
        withTempDir { home ->
            mkdirs(home, "sdk/default", "tools/node", "tools/hvigor", "tools/ohpm", "jbr")
            val layout = DevEcoInstallLayout.probe(home)
            val projectSdk = File(home, "project-sdk").apply { mkdirs() }

            val env = HvigorEnvironmentResolver.resolve(
                layout = layout,
                project = HarmonyProjectToolchainConfig(
                    projectRoot = home,
                    sdkDir = projectSdk,
                    hwsdkDir = null,
                    nodejsDir = null,
                    hvigorVersion = null,
                ),
                baseEnv = mapOf(HvigorEnvironmentResolver.PATH to "/usr/bin"),
                pathSeparator = ":",
            )

            assertEquals(projectSdk.path, env.variables[HvigorEnvironmentResolver.DEVECO_SDK_HOME], "工程级 sdk.dir 优先")
            assertEquals(File(home, "tools/node").path, env.variables[HvigorEnvironmentResolver.NODE_HOME])
            assertEquals(File(home, "jbr").path, env.variables[HvigorEnvironmentResolver.JAVA_HOME])
            assertEquals(
                listOf(
                    File(home, "tools/node").path,
                    File(home, "tools/ohpm/bin").path,
                    File(home, "tools/hvigor/bin").path,
                    "/usr/bin",
                ).joinToString(":"),
                env.variables[HvigorEnvironmentResolver.PATH],
            )
            assertTrue(env.isUsable)
            assertTrue(env.issues.isEmpty(), env.issues.toString())
        }
    }

    @Test
    fun `resolve reports issues when nothing is available`() {
        val env = HvigorEnvironmentResolver.resolve(
            layout = null,
            project = HarmonyProjectToolchainConfig(
                projectRoot = File("."),
                sdkDir = null,
                hwsdkDir = null,
                nodejsDir = null,
                hvigorVersion = null,
            ),
        )

        assertTrue(!env.isUsable)
        assertEquals(3, env.issues.size, env.issues.toString())
        assertTrue(env.variables.isEmpty(), "无可用输入时不产生任何变量：${env.variables}")
    }

    // ---------- CangjieSdkLocator ----------

    @Test
    fun `locate prefers explicit env override`() {
        withTempDir { dir ->
            val explicit = File(dir, "explicit-cangjie").apply { mkdirs() }

            val located = CangjieSdkLocator.locate(
                mapOf(
                    CangjieSdkLocator.DEVECO_CANGJIE_SDK_PATH to explicit.path,
                    CangjieSdkLocator.CANGJIE_HOME to File(dir, "cangjie-home").apply { mkdirs() }.path,
                ),
            )

            assertEquals(explicit.path, located?.path)
        }
    }

    @Test
    fun `locate falls back to CANGJIE_HOME then install layout`() {
        withTempDir { dir ->
            val cangjieHome = File(dir, "cangjie-home").apply { mkdirs() }
            assertEquals(cangjieHome.path, CangjieSdkLocator.locate(mapOf(CangjieSdkLocator.CANGJIE_HOME to cangjieHome.path))?.path)

            // 两个环境变量都缺失时回退到安装目录候选
            val home = File(dir, "deveco").apply { mkdirs() }
            mkdirs(home, "sdk/default/cangjie")
            val layout = DevEcoInstallLayout.probe(home)
            assertEquals(
                File(home, "sdk/default/cangjie").path,
                CangjieSdkLocator.locate(emptyMap(), layout)?.path,
            )
        }
    }

    @Test
    fun `locate returns null when nothing exists`() {
        assertNull(CangjieSdkLocator.locate(emptyMap(), null))
        assertNull(CangjieSdkLocator.locate(mapOf(CangjieSdkLocator.CANGJIE_HOME to "/no/such/cangjie/dir")))
    }

    // ---------- helpers ----------

    private fun withTempDir(block: (File) -> Unit) {
        val dir = Files.createTempDirectory("deveco-toolchain").toFile()
        try {
            block(dir)
        } finally {
            dir.deleteRecursively()
        }
    }

    private fun mkdirs(root: File, vararg relativePaths: String) {
        relativePaths.forEach { File(root, it).mkdirs() }
    }

    private fun write(file: File, content: String) {
        file.parentFile.mkdirs()
        file.writeText(content)
    }
}
