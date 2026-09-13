package org.cangnova.cangjie.deveco.bridge.hvigor

import com.huawei.hvigor.api.HvigorExtendEnvProvider
import com.intellij.ide.plugins.PluginManagerCore
import com.intellij.openapi.application.PathManager
import com.intellij.openapi.extensions.PluginId
import org.cangnova.cangjie.toolchain.api.CjSdkDetector
import org.cangnova.cangjie.toolchain.api.CjSdkDiscoverer
import java.io.File

/**
 * hvigor 构建环境扩展（`com.huawei.deveco.hvigor` / `extendEnvProvider`）。
 *
 * 替代官方 `CangjieBuildEnvImpl`：向 hvigor 构建进程注入仓颉构建支撑所需变量，
 * 不复用官方类、不依赖官方 SDK 管理器：
 * - `DEVECO_CANGJIE_CONFIG_PATH`：IDE 配置目录；
 * - `DEVECO_CANGJIE_PLUGIN_ENABLED`：启用标记（hvigor 侧据此加载仓颉构建支撑）；
 * - `DEVECO_HVIGOR_CANGJIE_PLUGIN`：插件内置 hvigor 构建支撑目录（存在时）。hvigorw 会把该
 *   目录链接到工程 `node_modules/@ohos/cangjie-build-support`，从而注册 `cangjieOptions` schema；
 * - `DEVECO_CANGJIE_SDK_PATH`：仓颉 SDK 路径。解析顺序为 `DEVECO_CANGJIE_SDK_PATH` 环境变量
 *   显式覆盖 → 工具链 `CjSdkDiscoverer`/`CjSdkDetector`（移植自 intellij-ide）发现的有效 SDK；
 *   解析不到则不注入；
 * - `CANGJIE_{COMPATIBLE,HARMONY,OPEN_HARMONY}_SDK_PATH`：IDE system property 透传（官方同款）。
 */
class DevEcoCangjieBuildEnvProvider : HvigorExtendEnvProvider {
    override fun getExtendEnvs(): Map<String, String> {
        val envs = LinkedHashMap<String, String>()
        envs[KEY_CONFIG_PATH] = PathManager.getConfigPath()
        envs[KEY_PLUGIN_ENABLED] = "true"

        pluginBuildSupportDir()?.let { envs[KEY_HVIGOR_CANGJIE_PLUGIN] = it.path }
        locateCangjieSdk()?.let { envs[KEY_CANGJIE_SDK_PATH] = it.path }
        collectSdkLocationProperties(envs)

        return envs
    }

    /**
     * 与官方 `CangjieBuildEnvImpl` 对齐：把 IDE 侧以 system property 记录的仓颉 SDK 定位
     * 透传给 hvigor 构建进程（hvigor 侧 `cangjie-sdk-info` 的定位链优先读这些环境变量）。
     * property 未设置时不注入。
     */
    private fun collectSdkLocationProperties(envs: MutableMap<String, String>) {
        SDK_LOCATION_PROPERTIES.forEach { (property, envName) ->
            System.getProperty(property)
                ?.takeIf { it.isNotBlank() }
                ?.let { envs[envName] = it.trim() }
        }
    }

    /** 插件内置的 hvigor 构建支撑目录：`<plugin>/lib/hvigor/cangjie-build-support`。 */
    private fun pluginBuildSupportDir(): File? =
        PluginManagerCore.getPlugin(PluginId.getId(PLUGIN_ID))
            ?.pluginPath
            ?.resolve("lib")
            ?.resolve("hvigor")
            ?.resolve("cangjie-build-support")
            ?.toFile()
            ?.takeIf { it.isDirectory }

    /** 定位仓颉 SDK：环境变量显式覆盖优先，其次走工具链发现器。 */
    private fun locateCangjieSdk(): File? {
        System.getenv(KEY_CANGJIE_SDK_PATH)?.let { raw ->
            File(raw).takeIf { it.isDirectory }?.let { return it }
        }

        val detector = CjSdkDetector.getInstance() ?: return null
        return CjSdkDiscoverer.discoverAllSdkPaths()
            .firstOrNull { detector.isValidSdk(it) }
            ?.toFile()
    }

    private companion object {
        const val PLUGIN_ID = "org.cangnova.cangjie.deveco"
        const val KEY_CONFIG_PATH = "DEVECO_CANGJIE_CONFIG_PATH"
        const val KEY_PLUGIN_ENABLED = "DEVECO_CANGJIE_PLUGIN_ENABLED"
        const val KEY_HVIGOR_CANGJIE_PLUGIN = "DEVECO_HVIGOR_CANGJIE_PLUGIN"
        const val KEY_CANGJIE_SDK_PATH = "DEVECO_CANGJIE_SDK_PATH"

        /** IDE system property → hvigor 环境变量（与官方 CangjieBuildEnvImpl 一致）。 */
        val SDK_LOCATION_PROPERTIES = listOf(
            "cangjie.compatible.sdk.location" to "CANGJIE_COMPATIBLE_SDK_PATH",
            "cangjie.harmony.sdk.location" to "CANGJIE_HARMONY_SDK_PATH",
            "cangjie.openHarmony.sdk.location" to "CANGJIE_OPEN_HARMONY_SDK_PATH",
        )
    }
}
