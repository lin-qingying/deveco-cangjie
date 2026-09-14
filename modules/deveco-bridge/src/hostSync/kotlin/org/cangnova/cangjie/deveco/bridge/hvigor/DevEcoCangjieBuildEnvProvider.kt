package org.cangnova.cangjie.deveco.bridge.hvigor

import com.huawei.hvigor.api.HvigorExtendEnvProvider
import com.intellij.ide.plugins.PluginManagerCore
import com.intellij.openapi.application.ApplicationInfo
import com.intellij.openapi.application.PathManager
import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.extensions.PluginId
import com.intellij.openapi.util.SystemInfo
import org.cangnova.cangjie.toolchain.api.CangjieSdkKind
import org.cangnova.cangjie.toolchain.api.CangjieSdkLayout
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
 *   显式覆盖 → DevEco 管理目录 `%USERPROFILE%/.cangjie-sdk/<IDE短版本>/cangjie`（对标官方
 *   `CangjieBuildEnvImpl`，缺失时回退扫描任意版本目录）→ 工具链发现器发现的有效 SDK；
 *   解析不到则不注入。hvigor 侧据该变量跳过 "Unable to find components: cangjie:<api>"；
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

    /**
     * 定位仓颉 SDK，优先级：
     * 1. `DEVECO_CANGJIE_SDK_PATH` 环境变量显式覆盖；
     * 2. **DevEco 管理的默认位置** `%USERPROFILE%/.cangjie-sdk/<IDE 短版本>/cangjie`
     *    （对标官方 `CangjieBuildEnvImpl` → `CangjieIdeaSdkInfoHandler.getCangejieSdkPath()`）；
     * 3. 工具链 `CjSdkDiscoverer`/`CjSdkDetector`（移植自 intellij-ide）发现的有效 SDK
     *    ——其 `discoverSdkPaths` 只搜 `~/.cangjie`、`~/cangjie` 等，**不含 `.cangjie-sdk`**，
     *    故第 2 步不可省。
     */
    private fun locateCangjieSdk(): File? {
        System.getenv(KEY_CANGJIE_SDK_PATH)?.let { raw ->
            File(raw).takeIf { it.isDirectory }?.let { return it }
        }

        devEcoManagedCangjieSdk()?.let { return it }

        val detector = CjSdkDetector.getInstance() ?: return null
        return CjSdkDiscoverer.discoverAllSdkPaths()
            .firstOrNull { detector.isValidSdk(it) }
            ?.toFile()
    }

    /**
     * DevEco 管理的仓颉 SDK 目录：`%USERPROFILE%/.cangjie-sdk/<IDE 短版本>/cangjie`；
     * 该目录缺失时回退扫描 `.cangjie-sdk` 下任意版本目录。
     *
     * 为何需要回退：hvigor 侧 `cangjie-sdk-info` 自己也会按
     * `%USERPROFILE%/.cangjie-sdk/<CURRENT_IDE_VERSION>/cangjie` 查找，但
     * `CURRENT_IDE_VERSION` 取的是**工程** `hvigor-config.json5` 的 `modelVersion` 前两段
     * （如 `"26.0.0"` → `"26.0"`），常与 DevEco 实际安装的目录名（如 `5.0`）不一致，
     * 于是报 `Unable to find the following components: cangjie:<api>`。
     * 而 hvigor 侧只校验"目录存在且含 `uni-package.json`/`oh-uni-package.json`"，
     * **不校验 apiVersion**，故直接指向已装版本即可满足任意 compileSdkVersion。
     */
    private fun devEcoManagedCangjieSdk(): File? {
        val home = System.getenv(if (SystemInfo.isWindows) "USERPROFILE" else "HOME")
            ?.takeIf { it.isNotBlank() } ?: return null
        val root = File(home, ".cangjie-sdk")
        if (!root.isDirectory) return null

        ApplicationInfo.getInstance()?.shortVersion
            ?.takeIf { it.isNotBlank() }
            ?.let { shortVersion ->
                File(root, "$shortVersion/cangjie")
                    .takeIf { it.isValidCangjieSdk() }
                    ?.let { return it }
            }

        return root.listFiles()
            ?.asSequence()
            ?.filter { it.isDirectory }
            ?.map { File(it, "cangjie") }
            ?.firstOrNull { it.isValidCangjieSdk() }
    }

    /**
     * hvigor 侧只需要「目录 + 组件清单」即可定位 SDK（它自己不校验完整性，也不校验 apiVersion）。
     *
     * 这里先按鸿蒙仓颉 SDK 布局判定（与 IDE 分析侧同一套形态标准），不匹配时退回
     * 「存在组件清单」的宽松条件——构建链不该因为 SDK 少一个附加模块而定位失败。
     * 但若形态匹配而**完整性**不通过（缺标准库声明或鸿蒙开发包声明），记一条告警：
     * 这种 SDK 构建侧还能用，IDE 分析侧会被 `CjSdkDetectorImpl` 拒绝。
     */
    private fun File.isValidCangjieSdk(): Boolean {
        if (!isDirectory) return false

        val layout = CangjieSdkLayout.detect(toPath())
        if (layout.kind == CangjieSdkKind.HARMONY_OS) {
            val integrity = layout.inspect()
            if (!integrity.isComplete) {
                LOG.warn(
                    "仓颉 SDK 不完整，构建侧仍可用但 IDE 分析会被拒绝：$path\n${integrity.report()}"
                )
            }
            return true
        }

        return File(this, "oh-uni-package.json").isFile || File(this, "uni-package.json").isFile
    }

    private companion object {
        val LOG: Logger = Logger.getInstance(DevEcoCangjieBuildEnvProvider::class.java)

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
