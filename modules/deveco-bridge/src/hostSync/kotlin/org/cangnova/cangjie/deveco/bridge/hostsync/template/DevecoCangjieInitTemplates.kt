package org.cangnova.cangjie.deveco.bridge.hostsync.template

import com.huawei.deveco.projectmgmt.ohos.template.Template
import com.huawei.deveco.projectmgmt.ohos.template.render.RenderHashMap
import com.huawei.deveco.projectmgmt.ohos.template.render.init.InitAbilityTemplate
import com.huawei.deveco.projectmgmt.ohos.template.render.init.InitLibraryTemplate
import com.huawei.deveco.projectmgmt.ohos.template.render.init.InitModuleTemplate
import com.huawei.deveco.projectmgmt.ohos.template.render.init.InitProjectTemplate
import com.huawei.deveco.projectmgmt.ohos.template.render.init.InitSharedTemplate
import com.huawei.deveco.projectmgmt.ohos.template.render.init.InitTemplate
import com.huawei.deveco.projectmgmt.ohos.template.utils.Category
import com.huawei.deveco.projectmgmt.ohos.template.utils.TemplateUtil
import com.huawei.deveco.projectmgmt.ohos.utils.CommonConstant
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.sdkmanager.hos.idea.util.SdkUtil
import com.intellij.openapi.util.io.FileUtil

/**
 * 仓颉工程/模块/Ability/HAR 模板渲染器（宿主 `com.huawei.renderInitTemplate` EP）。
 *
 * 对标官方 `CangjieInitProjectTemplate` 等 6 个渲染器：宿主向导在渲染模板前按
 * [shouldRenderByKey] 过滤（模板名含 "cangjie"），把仓颉专属变量注入 FreeMarker 参数表。
 * 官方的 TraceUtils 埋点不移植。
 */

private val constants = DevecoCangjieTemplateConstants

/** 模板名含 "cangjie" 且动作 key 匹配时才由仓颉渲染器接管。 */
private fun shouldRenderByKey(initTemplateKey: String, renderParameterMap: RenderHashMap): Boolean =
    initTemplateKey == renderParameterMap.getString(CommonConstant.KEY_ACTION) &&
        renderParameterMap.getString(RenderHashMap.KEY_TEMPLATE_NAME)?.lowercase()?.contains("cangjie") == true

/** 注入仓颉公共渲染参数（enableCangjieAction / cjPackageName / SDK 兼容与 cjc 版本）。 */
private fun applyCommonParams(renderParameterMap: RenderHashMap) {
    renderParameterMap.putIfAbsent(constants.ENABLE_CANGJIE_ACTION, constants.NO)
    renderParameterMap.putIfAbsent(
        constants.CANGJIE_PACKAGE_NAME,
        "ohos_app_cangjie_" + renderParameterMap.getString(constants.MODULE_NAME),
    )
    DevecoCangjieConfigPathHandler.replaceCjPackageName(renderParameterMap)
    DevecoCangjieTemplateParams.setTemplateParams(renderParameterMap)
}

/** 新建仓颉工程（[InitProjectTemplate]）。 */
class DevecoCangjieInitProjectTemplate : InitProjectTemplate() {
    override fun initRenderTemplate(templates: MutableList<Template>, renderHashMap: RenderHashMap) {
        renderHashMap.put(
            constants.HW_SDK_DIR,
            FileUtil.toSystemIndependentName(SdkUtil.getSdkLocation()),
        )
        renderHashMap.put(constants.DEVECO_CANGJIE_HOME, "\${DEVECO_CANGJIE_HOME}")
        super.initRenderTemplate(templates, renderHashMap)
        applyCommonParams(renderHashMap)
        DevecoCangjieRenderUtil.setViewName(renderHashMap)
    }

    override fun shouldRender(renderParameterMap: RenderHashMap): Boolean =
        shouldRenderByKey(initTemplateKey, renderParameterMap)
}

/** 仓颉静态库（[InitLibraryTemplate]）。 */
class DevecoCangjieInitLibraryTemplate : InitLibraryTemplate() {
    override fun initRenderTemplate(templates: MutableList<Template>, renderParameterMap: RenderHashMap) {
        super.initRenderTemplate(templates, renderParameterMap)
        renderParameterMap.put(constants.DEVECO_CANGJIE_HOME, "\${DEVECO_CANGJIE_HOME}")
        renderParameterMap.put("shouldCreateOhosTest", true)
        applyCommonParams(renderParameterMap)
        DevecoCangjieRenderUtil.setViewName(renderParameterMap)
    }

    override fun shouldRender(renderParameterMap: RenderHashMap): Boolean =
        shouldRenderByKey(initTemplateKey, renderParameterMap)
}

/** 混合仓颉共享包（[InitSharedTemplate]）。 */
class DevecoCangjieInitShareTemplate : InitSharedTemplate() {
    override fun initRenderTemplate(templates: MutableList<Template>, renderParameterMap: RenderHashMap) {
        super.initRenderTemplate(templates, renderParameterMap)
        renderParameterMap.put(constants.DEVECO_CANGJIE_HOME, "\${DEVECO_CANGJIE_HOME}")
        applyCommonParams(renderParameterMap)
    }

    override fun shouldRender(renderParameterMap: RenderHashMap): Boolean =
        shouldRenderByKey(initTemplateKey, renderParameterMap)
}

/** 仓颉 Ability（[InitAbilityTemplate]）。 */
class DevecoCangjieInitAbilityTemplate : InitAbilityTemplate() {
    override fun initRenderTemplate(templates: MutableList<Template>, renderParameterMap: RenderHashMap) {
        renderParameterMap.put(constants.DEVECO_CANGJIE_HOME, "\${DEVECO_CANGJIE_HOME}")
        super.initRenderTemplate(templates, renderParameterMap)
        applyCommonParams(renderParameterMap)
        DevecoCangjieRenderUtil.setViewName(renderParameterMap)
    }

    override fun shouldRender(renderParameterMap: RenderHashMap): Boolean =
        shouldRenderByKey(initTemplateKey, renderParameterMap)

    override fun getSyncRequest(): SyncRequest = SyncRequest.ADD_MODULE
}

/** 仓颉模块（[InitModuleTemplate]）。 */
class DevecoCangjieInitModuleTemplate : InitModuleTemplate() {
    override fun initRenderTemplate(templates: MutableList<Template>, renderParameterMap: RenderHashMap) {
        renderParameterMap.put(constants.DEVECO_CANGJIE_HOME, "\${DEVECO_CANGJIE_HOME}")
        super.initRenderTemplate(templates, renderParameterMap)
        applyCommonParams(renderParameterMap)
        DevecoCangjieRenderUtil.setViewName(renderParameterMap)
    }

    override fun shouldRender(renderParameterMap: RenderHashMap): Boolean =
        shouldRenderByKey(initTemplateKey, renderParameterMap)
}

/** "Enable Cangjie HAR" 动作（[InitTemplate] 自实现，无基类模板）。 */
class DevecoCangjieEnableHarTemplate : InitTemplate {
    override fun getInitTemplateKey(): String = constants.EVENT_ENABLE_CANGJIE_HAR

    override fun initRenderTemplate(templates: MutableList<Template>, renderHashMap: RenderHashMap) {
        val template = TemplateUtil.createTemplate(
            RenderHashMap.KEY_TEMPLATE_PROVIDER_NAME,
            Category.OTHER.value(),
            renderHashMap.getString(RenderHashMap.KEY_TEMPLATE_NAME),
        )
        templates.add(template)
        renderHashMap.putIfAbsent(
            constants.CANGJIE_PACKAGE_NAME,
            "ohos_app_cangjie_" + renderHashMap.getString(constants.MODULE_NAME),
        )
        DevecoCangjieConfigPathHandler.replaceCjPackageName(renderHashMap)
        DevecoCangjieRenderUtil.setViewName(renderHashMap)
        DevecoCangjieTemplateParams.setTemplateParams(renderHashMap)
    }

    override fun getSyncRequest(): SyncRequest = SyncRequest.ADD_ABILITY
}
