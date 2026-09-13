package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ModuleModel
import com.huawei.deveco.projectmodel.ohos.model.impl.OhosModuleModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.SyncModule
import com.intellij.openapi.diagnostic.Logger

/**
 * 鸿蒙模块同步（syncModule 阶段），对标官方 project-mgmt 的 CangjieModuleSyncImpl。
 *
 * 具体写入逻辑收敛在 [DevecoCangjieModuleOptions]（与语言补写监听器共用）。
 * 注意：宿主在 hvigor 完成后的裸重建（文件监听 → ProjectModelLoader）会把
 * language 重置回 ArkTS 且不再经过本 EP，补写由 [DevecoCangjieLanguageRestorer] 负责。
 */
class DevecoCangjieSyncModule : SyncModule {
    override fun syncModule(moduleModel: ModuleModel, syncRequest: SyncRequest) {
        val ohosModule = moduleModel as? OhosModuleModel ?: return
        if (!DevecoCangjieModuleOptions.isCangjieModule(
                ohosModule.projectModel?.project ?: return, ohosModule)
        ) {
            return
        }
        LOG.info("DevecoCangjie syncModule: init module options for ${ohosModule.moduleName}")
        DevecoCangjieModuleOptions.apply(ohosModule)
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjieSyncModule::class.java)
    }
}
