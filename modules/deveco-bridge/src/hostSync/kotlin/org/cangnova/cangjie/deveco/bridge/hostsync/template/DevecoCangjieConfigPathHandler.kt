package org.cangnova.cangjie.deveco.bridge.hostsync.template

import com.huawei.deveco.projectmgmt.ohos.template.render.RenderHashMap
import com.intellij.openapi.application.PathManager
import com.intellij.openapi.diagnostic.Logger
import java.io.File
import java.nio.file.Paths
import javax.xml.parsers.DocumentBuilderFactory
import javax.xml.xpath.XPathConstants
import javax.xml.xpath.XPathFactory

/**
 * 全局包名配置读取（对标官方 `ConfigPathHandler`）。
 *
 * 读取 `<config>/options/<os>/cangjie_settings.xml` 中用户全局配置的仓颉包名前缀，
 * 渲染模板时把 `cjPackageName` 替换为 `<配置包名>_<moduleName>`。
 */
object DevecoCangjieConfigPathHandler {
    private var packageName: String? = null
    private var enabled = false

    /** 替换仓颉包名。 */
    fun replaceCjPackageName(renderParameterMap: RenderHashMap) {
        loadConfig()
        val prefix = packageName
        if (enabled && prefix != null) {
            renderParameterMap.put(
                DevecoCangjieTemplateConstants.CANGJIE_PACKAGE_NAME,
                "${prefix}_${renderParameterMap.getString(DevecoCangjieTemplateConstants.MODULE_NAME)}",
            )
        }
    }

    private fun loadConfig() {
        val configPath = realConfigPath()
        val configFile = File(configPath)
        if (!configFile.exists()) {
            LOG.warn("cjPackageName config file doesn't exist: $configPath")
            return
        }
        try {
            val factory = DocumentBuilderFactory.newInstance().apply {
                setFeature("http://xml.org/sax/features/external-general-entities", false)
                setFeature("http://xml.org/sax/features/external-parameter-entities", false)
                setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false)
                setFeature("http://apache.org/xml/features/disallow-doctype-decl", true)
            }
            val doc = factory.newDocumentBuilder().parse(configFile)
            val xpath = XPathFactory.newInstance().newXPath()

            val pkgNode = xpath
                .evaluate("(/application/component/option[@name='packageName']/@value)[1]", doc, XPathConstants.NODE)
                as? org.w3c.dom.Node
            if (pkgNode != null) packageName = pkgNode.nodeValue

            val enableNode = xpath
                .evaluate("(/application/component/option[@name='enabled']/@value)[1]", doc, XPathConstants.NODE)
                as? org.w3c.dom.Node
            if (enableNode != null) enabled = enableNode.nodeValue.toBoolean()
        } catch (e: Exception) {
            LOG.error("read $configPath config error")
        }
    }

    private fun realConfigPath(): String =
        Paths.get(PathManager.getConfigPath(), "options", osSubDirectory(), "cangjie_settings.xml").toString()

    private fun osSubDirectory(): String {
        val osName = System.getProperty("os.name").lowercase()
        return when {
            "win" in osName -> "windows"
            "mac" in osName -> "mac"
            else -> ""
        }
    }

    private val LOG = Logger.getInstance(DevecoCangjieConfigPathHandler::class.java)
}
