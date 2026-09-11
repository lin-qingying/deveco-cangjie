package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ModuleModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.SyncModule
import com.intellij.openapi.diagnostic.Logger

/**
 * 鸿蒙模块同步（syncModule 阶段）。
 *
 * 骨架阶段记录模块事件；模块 → CaSourceModule 的映射由 ide:base 的
 * DevecoCaSourceModule（基于 IntelliJ module 图）承载，此处确认宿主模块模型
 * 与 IDE 模块的对应关系，供后续对齐 DevEco module 与 IDE module 时接入。
 */
class DevecoCangjieSyncModule : SyncModule {
    override fun syncModule(moduleModel: ModuleModel, syncRequest: SyncRequest) {
        LOG.info(
            "DevecoCangjie syncModule: request=$syncRequest module=${moduleModel.modulePath} " +
                "name=${moduleModel.moduleName} type=${moduleModel.moduleType}",
        )
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjieSyncModule::class.java)
    }
}