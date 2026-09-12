package org.cangnova.cangjie.deveco.bridge.hostsync.template

import com.huawei.deveco.projectmgmt.ohos.template.parser.TemplateParser
import com.huawei.deveco.projectmgmt.ohos.template.provider.TemplateProvider
import com.intellij.openapi.application.PathManager
import java.nio.file.Path
import java.nio.file.Paths

/**
 * 仓颉模板提供器（宿主 `com.huawei.templateProvider` EP）。
 *
 * 对标官方 `CangjieTemplateProvider`：向宿主工程向导声明仓颉模板目录
 * （插件安装目录下 `lib/templates`，由打包流程从 `product/templates` 落位）。
 *
 * 官方实现中的国内区判断（isProjectChinaCountryCode）不做——deveco 开源版不分区。
 */
class DevecoCangjieTemplateProvider : TemplateProvider {
    override fun getProviderId(): String = PROVIDER_ID

    override fun getTemplatePath(): String = TEMPLATE_PATH

    override fun getPluginId(): String = PLUGIN_ID

    override fun getAddOnName(): String = ""

    override fun getType(): String = TYPE

    override fun getTemplateParser(s: String?): TemplateParser? = null

    override fun getMarketTemplateRootPaths(): List<Path> =
        listOf(Paths.get(PathManager.getSystemPath(), "templates").normalize())

    override fun getMetaFileName(): String {
        // 与官方口径一致：存在兼容 SDK 配置时用 compatible 元数据，否则用 noCompatible。
        val compatible = !System.getProperty(DevecoCangjieTemplateConstants.CANGJIE_COMPATIBLE_SDK_KEY).isNullOrBlank()
        return if (compatible) META_COMPATIBLE else META_NO_COMPATIBLE
    }

    private companion object {
        const val PROVIDER_ID = "ohos"
        const val TEMPLATE_PATH = "lib/templates"
        const val PLUGIN_ID = "org.cangnova.cangjie.deveco"
        const val TYPE = "2"
        const val META_COMPATIBLE = "templateCompatible.json"
        const val META_NO_COMPATIBLE = "templateNoCompatible.json"
    }
}
