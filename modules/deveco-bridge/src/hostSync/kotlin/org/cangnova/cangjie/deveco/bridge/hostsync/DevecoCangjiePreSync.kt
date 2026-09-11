package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.PreSync
import com.intellij.openapi.diagnostic.Logger
import org.cangnova.cangjie.deveco.domain.projectmodel.HarmonyProjectModelParser

/**
 * 鸿蒙工程同步前置阶段（preSync）。
 *
 * 解析 build-profile.json5/module.json5/oh-package.json5，为后续 syncModule 阶段
 * 提供工程模型缓存。骨架阶段先做日志与关键文件探测，实际模块图映射在工程模型
 * 解析完成后接入 IDE 模块（CaSourceModule 已在 ide:base 就绪）。
 */
class DevecoCangjiePreSync : PreSync {
    override fun checkStatus(projectModel: ProjectModel, syncRequest: SyncRequest) {
        val projectPath = projectModel.projectPath
        LOG.info("DevecoCangjie preSync: request=$syncRequest project=${projectPath}")

        val buildProfile = java.io.File(projectPath, "build-profile.json5")
        if (buildProfile.isFile) {
            val model = HarmonyProjectModelParser.parseBuildProfile(buildProfile.readText())
            LOG.info("DevecoCangjie preSync: app products=${model.app.products.size} modules=${model.modules.size}")
        }
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjiePreSync::class.java)
    }
}