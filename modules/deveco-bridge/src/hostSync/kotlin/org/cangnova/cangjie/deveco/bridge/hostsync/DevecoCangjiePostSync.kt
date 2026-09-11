package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.PostSync
import com.intellij.openapi.diagnostic.Logger

/**
 * 鸿蒙工程同步后置阶段（postSync）。
 *
 * 同步完成后触发平台模块快照失效预留：当前 IDE module 图由 IntelliJ 模块变更
 * 自动刷新（ProjectRootModificationTracker），待 DevEco 模块 ↔ IDE 模块一致性
 * 同步接入后，在此处显式 invalidate CaSessionProvider 相关缓存。
 */
class DevecoCangjiePostSync : PostSync {
    override fun checkStatus(projectModel: ProjectModel, syncRequest: SyncRequest) {
        LOG.info("DevecoCangjie postSync: request=$syncRequest project=${projectModel.projectPath}")
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjiePostSync::class.java)
    }
}