package org.cangnova.cangjie.deveco.bridge.hostsync.template

import com.huawei.deveco.projectmgmt.ohos.template.render.RenderHashMap
import java.util.Locale

/** 视图名推导（对标官方 `RenderUtil.setViewName`）。 */
internal object DevecoCangjieRenderUtil {
    /** 模块名 → 视图名（`entry` → `EntryView`），缺省 `MyView`。 */
    fun setViewName(renderParameterMap: RenderHashMap) {
        val moduleName = renderParameterMap.getString(DevecoCangjieTemplateConstants.MODULE_NAME)
        if (moduleName.isNullOrEmpty()) {
            renderParameterMap.putIfAbsent(DevecoCangjieTemplateConstants.VIEW_NAME, "MyView")
        } else {
            val viewName = moduleName.substring(0, 1).uppercase(Locale.ROOT) + moduleName.substring(1) + "View"
            renderParameterMap.putIfAbsent(DevecoCangjieTemplateConstants.VIEW_NAME, viewName)
        }
    }
}
