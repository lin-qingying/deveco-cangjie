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
    fun `detector accepts complete harmony sdk and rejects generic layout`() {
        val detector = CjSdkDetectorImpl()

        withTempDir { home ->
            assertTrue(!detector.isValidSdk(home.toPath()), "空目录不是有效 SDK")

            // 通用布局（`bin` + `modules`）被形态判定拒绝：没有鸿蒙开发包 `ohos.*`
            createExecutable(home, "cjc")
            assertTrue(!detector.isValidSdk(home.toPath()), "通用布局应被拒绝")

            // 补成完整鸿蒙 SDK 才通过
            createHarmonySdk(home)
            assertTrue(detector.isValidSdk(home.toPath()), "完整鸿蒙 SDK 应有效")
            assertTrue(detector.checkRequiredExecutables(home.toPath()).isEmpty())
        }
    }

    @Test
    fun `detector rejects harmony sdk missing stdlib or ohos declarations`() {
        val detector = CjSdkDetectorImpl()

        withTempDir { home ->
            createHarmonySdk(home, withStdCjo = false)
            assertTrue(!detector.isValidSdk(home.toPath()), "标准库声明缺失时不可用")
        }

        withTempDir { home ->
            createHarmonySdk(home, withOhosPackage = false)
            assertTrue(!detector.isValidSdk(home.toPath()), "鸿蒙开发包声明缺失时不可用")
        }
    }

    @Test
    fun `sdk exposes layout driven paths for generic and harmony layouts`() {
        withTempDir { home ->
            createExecutable(home, "cjc")
            val generic = CjSdk(
                id = "CangJie-1.0.1",
                name = "CangJie 1.0.1",
                homePath = home.toPath(),
                version = null,
                isValid = true,
            )

            assertEquals(File(home, "bin").path, generic.binPath.toString())
            assertTrue(generic.getExecutable("cjc").toString().startsWith(File(home, "bin").path))
            // 无平台子目录时 stdlib 回退到 modules
            assertEquals(File(home, "modules").path, generic.stdlibPath.toString())
            assertEquals(home.path, generic.getEnvironment()["CANGJIE_HOME"])
        }

        withTempDir { home ->
            createHarmonySdk(home)
            val harmony = CjSdk(
                id = "CangJie-1.0.5",
                name = "CangJie 1.0.5",
                homePath = home.toPath(),
                version = null,
                isValid = true,
            )

            // 鸿蒙布局：工具链根为 compiler，可执行在 compiler/bin，标准库在 compiler/modules/<target>/std
            assertEquals(File(home, "compiler/bin").path, harmony.binPath.toString())
            assertEquals(
                File(home, "compiler/modules/$HARMONY_TARGET/std").path,
                harmony.stdlibPath.toString(),
            )
            assertEquals(File(home, "compiler").path, harmony.getEnvironment()["CANGJIE_HOME"])
            assertEquals(2, harmony.libraryRootDirs.size, "库根 = 标准库 + 鸿蒙开发包")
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
        createExecutableAt(File(home, "bin"), name)
    }

    private fun createExecutableAt(binDir: File, name: String) {
        val fileName = if (System.getProperty("os.name").lowercase().contains("win")) "$name.exe" else name
        binDir.mkdirs()
        File(binDir, fileName).apply {
            writeText("")
            setExecutable(true)
        }
    }

    /**
     * 造一个完整的鸿蒙仓颉 SDK 目录骨架（`compiler/` 布局 + 组件清单 + 标准库 + 鸿蒙开发包）。
     *
     * 目标固定用 [HARMONY_TARGET]——它在 `CangjieSdkLayout` 的鸿蒙设备目标优先级列表内，
     * 因此不受测试机宿主平台影响。
     */
    private fun createHarmonySdk(
        home: File,
        withStdCjo: Boolean = true,
        withOhosPackage: Boolean = true,
    ) {
        File(home, "oh-uni-package.json").writeText(
            """{"apiVersion":"15","displayName":"Cangjie","version":"1.0.5","releaseType":"Release"}"""
        )
        createExecutableAt(File(home, "compiler/bin"), "cjc")
        createExecutableAt(File(home, "compiler/bin"), "cjc-frontend")

        val stdDir = File(home, "compiler/modules/$HARMONY_TARGET/std").apply { mkdirs() }
        if (withStdCjo) {
            File(stdDir, "std.core.cjo").writeText("")
        }

        if (withOhosPackage) {
            val ohosDir = File(home, "build/$HARMONY_TARGET/ohos").apply { mkdirs() }
            File(ohosDir, "ohos.ability.cjo").writeText("")
        }
    }

    private companion object {
        /** `CangjieSdkLayout` 鸿蒙设备目标优先级中的第一项，跨宿主平台稳定。 */
        const val HARMONY_TARGET = "linux_ohos_aarch64_llvm"
    }
}
