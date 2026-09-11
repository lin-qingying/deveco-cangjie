package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.ProjectInit
import com.intellij.openapi.diagnostic.Logger

/**
 * 鸿蒙工程初始化完成回调（projectInit 阶段）。
 *
 * 骨架阶段仅记录同步事件；后续在此阶段完成 SDK/工具链状态传递与工程模型预热。
 */
class DevecoCangjieProjectInit : ProjectInit {
    override fun projectInit(projectModel: ProjectModel, syncRequest: SyncRequest) {
        LOG.info("DevecoCangjie projectInit: request=$syncRequest project=${projectModel.projectPath}")
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjieProjectInit::class.java)
    }
}