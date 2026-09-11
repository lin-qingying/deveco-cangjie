package org.cangnova.cangjie.deveco.bridge.hvigor

import com.huawei.hvigor.api.HvigorExtendEnvProvider
import com.intellij.ide.plugins.PluginManagerCore
import com.intellij.openapi.application.PathManager
import com.intellij.openapi.extensions.PluginId
import org.cangnova.cangjie.toolchain.CangjieSdkLocator
import org.cangnova.cangjie.toolchain.DevEcoInstallLayout
import java.io.File

/**
 * hvigor 构建环境扩展（`com.huawei.deveco.hvigor` / `extendEnvProvider`）。
 *
 * 替代官方 `CangjieBuildEnvImpl`：向 hvigor 构建进程注入仓颉构建支撑所需变量，
 * 不复用官方类、不依赖官方 SDK 管理器：
 * - `DEVECO_CANGJIE_CONFIG_PATH`：IDE 配置目录；
 * - `DEVECO_CANGJIE_PLUGIN_ENABLED`：启用标记（hvigor 侧据此加载仓颉构建支撑）；
 * - `DEVECO_HVIGOR_CANGJIE_PLUGIN`：插件内置 hvigor 构建支撑目录（存在时）；
 * - `DEVECO_CANGJIE_SDK_PATH`：仓颉 SDK 路径（由 [CangjieSdkLocator] 解析，解析不到则不注入）。
 */
class DevEcoCangjieBuildEnvProvider : HvigorExtendEnvProvider {
    override fun getExtendEnvs(): Map<String, String> {
        val envs = LinkedHashMap<String, String>()
        envs[KEY_CONFIG_PATH] = PathManager.getConfigPath()
        envs[KEY_PLUGIN_ENABLED] = "true"

        pluginBuildSupportDir()?.let { envs[KEY_HVIGOR_CANGJIE_PLUGIN] = it.path }
        locateCangjieSdk()?.let { envs[CangjieSdkLocator.DEVECO_CANGJIE_SDK_PATH] = it.path }

        return envs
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

    private fun locateCangjieSdk(): File? {
        val devEcoHome = System.getenv(DEVECO_HOME_ENV) ?: System.getProperty(DEVECO_HOME_ENV)
        val layout = devEcoHome?.let { File(it) }?.let(DevEcoInstallLayout::probe)
        return CangjieSdkLocator.locate(System.getenv(), layout)
    }

    private companion object {
        const val PLUGIN_ID = "org.cangnova.cangjie.deveco"
        const val DEVECO_HOME_ENV = "DEVECO_HOME"
        const val KEY_CONFIG_PATH = "DEVECO_CANGJIE_CONFIG_PATH"
        const val KEY_PLUGIN_ENABLED = "DEVECO_CANGJIE_PLUGIN_ENABLED"
        const val KEY_HVIGOR_CANGJIE_PLUGIN = "DEVECO_HVIGOR_CANGJIE_PLUGIN"
    }
}
