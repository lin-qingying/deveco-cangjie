package org.cangnova.cangjie.deveco.bridge.hostsync.template

import com.huawei.deveco.projectmgmt.ohos.template.freemarker.FreeMarkerParam
import com.huawei.deveco.projectmgmt.ohos.template.render.RenderHashMap
import com.huawei.deveco.projectmgmt.ohos.template.utils.TemplateConstant
import com.huawei.deveco.sdkmanager.core.domain.ApiVersion

/**
 * 模板渲染参数装配（对标官方 `CangjieTemplateUtils.setTemplateParams` 的瘦身版）。
 *
 * - `isCompatible` / 兼容 base API：复刻官方 SDK 兼容判定（反射宿主 LATEST_API_VERSION +
 *   system property）。
 * - `cjcVersion`：本批先取官方默认值（官方在拿不到 SDK 组件时同样回退该默认），
 *   后续可接 deveco CjSdkRegistry 查询真实 cjc 版本。
 * - code-linter.json5 检查：新建工程阶段该文件尚不存在，恒为 false（与官方在新建场景的实际取值一致）。
 * - 官方的 `com.huawei.cangjie.template.paramProvider` EP 收集：deveco 已声明同名 EP，
 *   当前无注册者，扩展列表为空。
 */
object DevecoCangjieTemplateParams {
    fun setTemplateParams(renderHashMap: RenderHashMap) {
        val constants = DevecoCangjieTemplateConstants
        renderHashMap.put(constants.IS_COMPATIBLE, isConfigCompatibleSdk())
        renderHashMap.put(
            constants.CANGJIE_COMPATIBLE_BASE_API,
            extractMainApiVersion(renderHashMap.get(FreeMarkerParam.COMPATIBLE_BASE_API)),
        )
        renderHashMap.put(constants.CJC_VERSION, cjcVersion())
    }

    /**
     * SDK 兼容判定（官方 [SdkUtils.isConfigCompatibleSdk] 逻辑）：
     * 最新 API 版本 ≥ 22 且未配置兼容 SDK 时视为不兼容。
     */
    fun isConfigCompatibleSdk(): Boolean {
        val latestApiVersion = latestApiVersion()
        return !(latestApiVersion >= DevecoCangjieTemplateConstants.API_VERSION_22 && !hasCompatibleSdkConfig())
    }

    private fun latestApiVersion(): Int {
        return try {
            val field = TemplateConstant::class.java.getDeclaredField("LATEST_API_VERSION")
            field.isAccessible = true
            when (val obj = field.get(null)) {
                is ApiVersion -> obj.major
                is Int -> obj
                else -> DevecoCangjieTemplateConstants.API_VERSION_22
            }
        } catch (e: ReflectiveOperationException) {
            DevecoCangjieTemplateConstants.API_VERSION_22
        }
    }

    private fun hasCompatibleSdkConfig(): Boolean =
        !System.getProperty(DevecoCangjieTemplateConstants.CANGJIE_COMPATIBLE_SDK_KEY).isNullOrBlank()

    private fun extractMainApiVersion(compatibleApiObj: Any?): Int {
        val fallback = DevecoCangjieTemplateConstants.API_VERSION_22
        return when (compatibleApiObj) {
            null -> fallback
            is Int -> compatibleApiObj
            is Number -> compatibleApiObj.toInt()
            is String -> compatibleApiObj.substringBefore('.').toIntOrNull() ?: fallback
            else -> fallback
        }
    }

    /** cjc 版本：SDK 组件查询接入前回退官方默认值。 */
    private fun cjcVersion(): String = DevecoCangjieTemplateConstants.CUR_CJC_VERSION
}
