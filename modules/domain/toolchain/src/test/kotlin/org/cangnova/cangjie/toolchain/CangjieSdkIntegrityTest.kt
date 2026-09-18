package org.cangnova.cangjie.toolchain

import org.cangnova.cangjie.toolchain.api.CangjieSdkKind
import org.cangnova.cangjie.toolchain.api.CangjieSdkLayout
import org.cangnova.cangjie.toolchain.api.SdkCheckSeverity
import org.cangnova.cangjie.toolchain.impl.CjSdkDetectorImpl
import java.io.File
import java.nio.file.Files
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

/**
 * 仓颉 SDK 完整性校验测试。
 *
 * 覆盖「形态正确但部件缺失」这一类此前会静默失败的情形：SDK 目录看起来是鸿蒙布局，
 * 但标准库声明或鸿蒙开发包声明并不存在——那会让编辑器侧出现
 * 「库没有可用的二进制根」或 `import std.core` 永不解析，且没有任何报错。
 */
class CangjieSdkIntegrityTest {
    @Test
    fun `complete harmony sdk passes all required checks`() {
        withTempDir { home ->
            createHarmonySdk(home)

            val layout = CangjieSdkLayout.detect(home.toPath())
            val integrity = layout.inspect()

            assertEquals(CangjieSdkKind.HARMONY_OS, layout.kind)
            assertTrue(integrity.isComplete, integrity.report())
            assertTrue(integrity.failedRequired.isEmpty(), integrity.report())
            assertTrue(integrity.report().contains("完整性校验通过"), integrity.report())
        }
    }

    @Test
    fun `complete new-layout sdk passes all required checks`() {
        withTempDir { home ->
            createHarmonySdk26(home)

            val layout = CangjieSdkLayout.detect(home.toPath())

            assertEquals(CangjieSdkKind.HARMONY_OS, layout.kind)
            assertTrue(layout.isNewLayout, layout.toString())
            assertEquals(HARMONY_TARGET_26, layout.target, layout.toString())
            assertEquals(
                home.resolve("build-tools/modules/$HARMONY_TARGET_26").toString(),
                layout.modulesDir?.toString(),
            )
            assertEquals(
                home.resolve("api/lib/$HARMONY_TARGET_26/ohos").toString(),
                layout.ohosPackagesDir?.toString(),
            )

            val integrity = layout.inspect()
            assertTrue(integrity.isComplete, integrity.report())
        }
    }

    @Test
    fun `declaration files are collected only for selected target without changing binary roots`() {
        withTempDir { home ->
            createHarmonySdk26(home)
            val layout = CangjieSdkLayout.detect(home.toPath())
            val roots = layout.libraryRootDirs
            val binaries = layout.stdCjoFiles
            val selected = listOf(
                "build-tools/modules/$HARMONY_TARGET_26/std/std.core.cj.d",
                "build-tools/modules/$HARMONY_TARGET_26/nested/package/deep/api.cj.d",
                "api/modules/$HARMONY_TARGET_26/kit/kit.ArkUI.cj.d",
            )
            val ignored = listOf(
                "build-tools/modules/other_target/std/other.cj.d",
                "build-tools/modules/$HARMONY_TARGET_26/std/extra.CJ.D",
                "build-tools/modules/$HARMONY_TARGET_26/std/extra.cj.d.txt",
                "build-tools/modules/$HARMONY_TARGET_26/std/.cj.d",
                "build-tools/modules/$HARMONY_TARGET_26/std/extra.cjd",
            )
            for (relative in selected + ignored) {
                home.resolve(relative).apply { parentFile.mkdirs(); writeText("package sample") }
            }
            home.resolve("build-tools/modules/$HARMONY_TARGET_26/std/directory.cj.d").mkdirs()
            assertEquals(selected.map { home.resolve(it).toPath() }.toSet(), layout.cjdFiles.toSet())
            assertEquals(roots, layout.libraryRootDirs)
            assertEquals(binaries, layout.stdCjoFiles)
            // 不缓存目录枚举；删除后同一布局对象不继续报告旧文件。
            Files.delete(home.resolve(selected.first()).toPath())
            assertEquals(selected.drop(1).map { home.resolve(it).toPath() }.toSet(), layout.cjdFiles.toSet())
        }
    }

    @Test
    fun `generic layout is rejected by form check`() {
        withTempDir { home ->
            createExecutable(home, "cjc")
            File(home, "modules/windows_x86_64_cjnative/std").mkdirs()

            val layout = CangjieSdkLayout.detect(home.toPath())
            val integrity = layout.inspect()

            assertEquals(CangjieSdkKind.GENERIC, layout.kind)
            assertTrue(!integrity.isComplete)
            assertTrue(integrity.report().contains("SDK 形态"), integrity.report())
            assertEquals(1, integrity.checks.size, "形态不符时不做后续判定")
        }
    }

    @Test
    fun `missing std core fails with actionable detail`() {
        withTempDir { home ->
            createHarmonySdk(home, withStdCore = false)

            val integrity = CangjieSdkLayout.detect(home.toPath()).inspect()

            assertTrue(!integrity.isComplete)
            val failedNames = integrity.failedRequired.map { it.name }
            assertTrue(failedNames.any { it.contains("std.core.cjo") }, integrity.report())
            // 标准库目录里仍有其它 .cjo，因此失败项只应是「核心」这一条
            assertTrue(failedNames.none { it.contains("标准库声明") }, integrity.report())
        }
    }

    @Test
    fun `empty stdlib directory fails both stdlib checks`() {
        withTempDir { home ->
            createHarmonySdk(home, withStdCore = false, withOtherStdCjo = false)

            val integrity = CangjieSdkLayout.detect(home.toPath()).inspect()

            assertTrue(!integrity.isComplete)
            val failedNames = integrity.failedRequired.map { it.name }
            assertTrue(failedNames.any { it.contains("标准库声明") }, integrity.report())
            assertTrue(failedNames.any { it.contains("std.core.cjo") }, integrity.report())
        }
    }

    @Test
    fun `missing ohos packages fails with executable hint`() {
        withTempDir { home ->
            createHarmonySdk(home, withOhosPackage = false)

            val integrity = CangjieSdkLayout.detect(home.toPath()).inspect()

            assertTrue(!integrity.isComplete)
            assertTrue(
                integrity.failedRequired.any { it.name.contains("鸿蒙开发包") },
                integrity.report(),
            )
        }
    }

    @Test
    fun `unparsable manifest fails the manifest check`() {
        withTempDir { home ->
            createHarmonySdk(home)
            // 组件清单存在但没有任何版本字段——空壳目录不应被当作有效 SDK
            File(home, "oh-uni-package.json").writeText("{ }")

            val integrity = CangjieSdkLayout.detect(home.toPath()).inspect()

            assertTrue(!integrity.isComplete)
            assertTrue(
                integrity.failedRequired.any { it.name.contains("oh-uni-package.json") },
                integrity.report(),
            )
        }
    }

    @Test
    fun `recommended checks do not block usability`() {
        withTempDir { home ->
            // 不造 cjc-frontend、附加模块与宏：属建议项，不应影响可用性判定
            createHarmonySdk(home, withFrontend = false)

            val integrity = CangjieSdkLayout.detect(home.toPath()).inspect()

            assertTrue(integrity.isComplete, integrity.report())
            assertTrue(integrity.warnings.isNotEmpty(), "建议项缺失应被记为告警")
            assertTrue(
                integrity.warnings.all { it.severity == SdkCheckSeverity.RECOMMENDED },
                integrity.report(),
            )
        }
    }

    @Test
    fun `detector reports no missing executables on harmony layout`() {
        withTempDir { home ->
            createHarmonySdk(home)

            assertTrue(CjSdkDetectorImpl().checkRequiredExecutables(home.toPath()).isEmpty())
        }
    }

    // ---------- helpers ----------

    private fun withTempDir(block: (File) -> Unit) {
        val dir = Files.createTempDirectory("cangjie-sdk-integrity").toFile()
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
     * 造鸿蒙仓颉 SDK 目录骨架。目标固定 [HARMONY_TARGET]（在布局分析器的鸿蒙设备目标
     * 优先级列表内），避免测试结果随宿主平台变化。
     */
    private fun createHarmonySdk(
        home: File,
        withStdCore: Boolean = true,
        withOtherStdCjo: Boolean = true,
        withOhosPackage: Boolean = true,
        withFrontend: Boolean = true,
    ) {
        File(home, "oh-uni-package.json").writeText(
            """{"apiVersion":"15","displayName":"Cangjie","version":"1.0.5","releaseType":"Release"}"""
        )
        createExecutableAt(File(home, "compiler/bin"), "cjc")
        if (withFrontend) {
            createExecutableAt(File(home, "compiler/bin"), "cjc-frontend")
        }

        val stdDir = File(home, "compiler/modules/$HARMONY_TARGET/std").apply { mkdirs() }
        if (withStdCore) {
            File(stdDir, "std.core.cjo").writeText("")
        }
        if (withOtherStdCjo) {
            File(stdDir, "std.collection.cjo").writeText("")
        }

        if (withOhosPackage) {
            val ohosDir = File(home, "build/$HARMONY_TARGET/ohos").apply { mkdirs() }
            File(ohosDir, "ohos.ability.cjo").writeText("")
        }
    }

    /**
     * 造 26.x 新布局（`build-tools/` + `api/`）的鸿蒙仓颉 SDK 目录骨架。
     * 样本：`harmonyos-cangjie-sdk-windows-26.0.0.821/cangjie`。
     */
    private fun createHarmonySdk26(home: File) {
        File(home, "oh-uni-package.json").writeText(
            """{"apiVersion":"26","displayName":"Cangjie","version":"26.0.0.105","releaseType":"Release"}"""
        )
        createExecutableAt(File(home, "build-tools/bin"), "cjc")
        createExecutableAt(File(home, "build-tools/bin"), "cjc-frontend")

        File(home, "build-tools/modules/$HARMONY_TARGET_26/std").apply { mkdirs() }.let { stdDir ->
            File(stdDir, "std.core.cjo").writeText("")
            File(stdDir, "std.collection.cjo").writeText("")
        }

        File(home, "api/lib/$HARMONY_TARGET_26/ohos").apply { mkdirs() }.let { ohosDir ->
            File(ohosDir, "ohos.ability.cjo").writeText("")
        }
        File(home, "api/lib/$HARMONY_TARGET_26/kit").apply { mkdirs() }.let { kitDir ->
            File(kitDir, "kit.ArkUI.cjo").writeText("")
        }
        File(home, "api/macro").apply { mkdirs() }.let { macroDir ->
            File(macroDir, "ohos.ark_interop_macro.cjo").writeText("")
        }
    }

    private companion object {
        const val HARMONY_TARGET = "linux_ohos_aarch64_llvm"
        const val HARMONY_TARGET_26 = "linux_ohos_aarch64_cjnative"
    }
}
