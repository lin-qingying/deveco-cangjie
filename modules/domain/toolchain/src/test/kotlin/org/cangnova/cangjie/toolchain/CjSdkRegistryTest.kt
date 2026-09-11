package org.cangnova.cangjie.toolchain

import com.intellij.testFramework.fixtures.BasePlatformTestCase
import org.cangnova.cangjie.toolchain.api.CjProjectSdkConfig
import org.cangnova.cangjie.toolchain.api.CjSdk
import org.cangnova.cangjie.toolchain.api.CjSdkRegistry
import java.io.File
import java.nio.file.Files
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

/**
 * SDK 注册中心 / 项目 SDK 配置服务测试（移植自 intellij-ide 的 toolchain 服务）。
 *
 * 依赖测试 descriptor（`src/test/resources/META-INF/plugin.xml`）注册的扩展点与服务。
 */
class CjSdkRegistryTest : BasePlatformTestCase() {
    fun `test registry service registers and unregisters sdk path`() {
        val registry = CjSdkRegistry.getInstance()
        assertNotNull(registry, "CjSdkRegistry 应作为 applicationService 注册")

        withFakeSdkHome { home ->
            val sdk = registry.registerSdkPath(home.toPath())
            assertNotNull(sdk, "含 bin/cjc 的目录应可注册为 SDK")
            assertTrue(registry.isSdkPathRegistered(home.toPath()))
            assertTrue(registry.getSdkByPath(home.toPath()) != null)
            assertTrue(registry.getAllSdks().any { it.id == sdk!!.id })

            assertTrue(registry.unregisterSdk(sdk!!.id))
            assertTrue(!registry.isSdkRegistered(sdk.id))
        }
    }

    fun `test project sdk config stores id and resolves registered sdk`() {
        val registry = CjSdkRegistry.getInstance()
        val config = CjProjectSdkConfig.getInstance(project)
        assertNotNull(config, "CjProjectSdkConfig 应作为 projectService 注册")
        assertTrue(!config!!.hasProjectSdk())

        withFakeSdkHome { home ->
            val sdkId = "test-project-sdk-${System.nanoTime()}"
            val sdk = CjSdk(
                id = sdkId,
                name = "Test SDK",
                homePath = home.toPath(),
                version = null,
                isValid = true,
            )
            assertTrue(registry.registerSdk(sdk))

            try {
                config.setProjectSdkId(sdkId)
                assertEquals(sdkId, config.getProjectSdkId())
                assertTrue(config.hasProjectSdk())
                assertEquals(sdk, config.getProjectSdk())

                config.setProjectSdkId(null)
                assertNull(config.getProjectSdkId())
            } finally {
                registry.unregisterSdk(sdkId)
            }
        }
    }

    private fun withFakeSdkHome(block: (File) -> Unit) {
        val home = Files.createTempDirectory("cangjie-sdk-registry").toFile()
        try {
            val fileName = if (System.getProperty("os.name").lowercase().contains("win")) "cjc.exe" else "cjc"
            val binDir = File(home, "bin").apply { mkdirs() }
            File(binDir, fileName).apply {
                writeText("")
                setExecutable(true)
            }
            block(home)
        } finally {
            home.deleteRecursively()
        }
    }
}
