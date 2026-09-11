package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.PreSync
import com.intellij.openapi.diagnostic.Logger
import org.cangnova.cangjie.deveco.bridge.DevEcoProjectModelCache
import org.cangnova.cangjie.deveco.domain.projectmodel.HarmonyProjectScanner

/**
 * 鸿蒙工程同步前置阶段（preSync）。
 *
 * 扫描工程根（build-profile.json5 → 模块清单 → 各模块 module.json5 / oh-package.json5），
 * 得到整工程快照并写入 [DevEcoProjectModelCache]，供 syncModule / postSync 阶段以及
 * IDE 侧建立模块依赖（→ CaSourceModule / Analysis session）使用。
 */
class DevecoCangjiePreSync : PreSync {
    override fun checkStatus(projectModel: ProjectModel, syncRequest: SyncRequest) {
        val projectPath = projectModel.projectPath
        val snapshot = HarmonyProjectScanner.scan(java.io.File(projectPath))
        DevEcoProjectModelCache.put(projectPath, snapshot)

        LOG.info(
            "DevecoCangjie preSync: request=$syncRequest project=$projectPath " +
                "modules=${snapshot.modules.size} localDependencyEdges=${snapshot.localDependencyEdges.size}",
        )
        snapshot.issues.forEach { issue -> LOG.warn("DevecoCangjie preSync issue: $issue") }
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjiePreSync::class.java)
    }
}
