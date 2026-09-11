package org.cangnova.cangjie.toolchain

import org.cangnova.cangjie.toolchain.api.CjSdk
import org.cangnova.cangjie.toolchain.impl.CjSdkDetectorImpl
import org.cangnova.cangjie.toolchain.utils.SdkVersionParser
import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * 移植自 intellij-ide 的仓颉 SDK 模型冒烟测试（版本解析 / 检测器 / SDK 路径）。
 */
class CangJieSdkModelTest {
    @Test
    fun `parseVersionFromOutput extracts version type and target`() {
        val version = SdkVersionParser.parseVersionFromOutput(
            listOf("Cangjie Compiler: 1.0.1 (cjnative)", "Target: x86_64-w64-mingw32"),
        )

        assertNotNull(version)
        assertEquals("1.0.1", version.semver.parsedVersion)
        assertEquals("cjnative", version.type)
        assertEquals("x86_64-w64-mingw32", version.targetPlatform)
        assertEquals("CangJie-1.0.1-cjnative", SdkVersionParser.generateSdkId(version))
        assertEquals("CangJie 1.0.1 (cjnative) - x86_64-w64-mingw32", SdkVersionParser.generateSdkName(version))
    }

    @Test
    fun `parseVersionFromOutput handles output without type`() {
        val version = SdkVersionParser.parseVersionFromOutput(
            listOf("Cangjie Compiler: 0.53.13", "Target: aarch64-linux-ohos"),
        )

        assertNotNull(version)
        assertEquals("0.53.13", version.semver.parsedVersion)
        assertNull(version.type)
        assertEquals("CangJie-0.53.13", SdkVersionParser.generateSdkId(version))
    }

    @Test
    fun `parseVersionFromOutput returns null for unrelated output`() {
        assertNull(SdkVersionParser.parseVersionFromOutput(emptyList()))
        assertNull(SdkVersionParser.parseVersionFromOutput(listOf("hello")))
    }

    @Test
    fun `detector accepts home with executable cjc and rejects incomplete home`() {
        val detector = CjSdkDetectorImpl()

        withTempDir { home ->
            assertTrue(!detector.isValidSdk(home.toPath()), "空目录不是有效 SDK")
            assertEquals(listOf("cjc"), detector.checkRequiredExecutables(home.toPath()))

            createExecutable(home, "cjc")
            assertTrue(detector.isValidSdk(home.toPath()), "含 bin/cjc 的目录应是有效 SDK")
            assertTrue(detector.checkRequiredExecutables(home.toPath()).isEmpty())
        }
    }

    @Test
    fun `sdk exposes bin stdlib executable and env`() {
        withTempDir { home ->
            createExecutable(home, "cjc")
            val sdk = CjSdk(
                id = "CangJie-1.0.1",
                name = "CangJie 1.0.1",
                homePath = home.toPath(),
                version = null,
                isValid = true,
            )

            assertEquals(File(home, "bin").path, sdk.binPath.toString())
            assertTrue(sdk.getExecutable("cjc").toString().startsWith(File(home, "bin").path))
            // 无平台子目录时 stdlib 回退到 modules
            assertEquals(File(home, "modules").path, sdk.stdlibPath.toString())
            assertEquals(home.path, sdk.getEnvironment()["CANGJIE_HOME"])
        }
    }

    private fun withTempDir(block: (File) -> Unit) {
        val dir = Files.createTempDirectory("cangjie-sdk").toFile()
        try {
            block(dir)
        } finally {
            dir.deleteRecursively()
        }
    }

    private fun createExecutable(home: File, name: String) {
        val fileName = if (System.getProperty("os.name").lowercase().contains("win")) "$name.exe" else name
        val binDir = File(home, "bin").apply { mkdirs() }
        File(binDir, fileName).apply {
            writeText("")
            setExecutable(true)
        }
    }
}
