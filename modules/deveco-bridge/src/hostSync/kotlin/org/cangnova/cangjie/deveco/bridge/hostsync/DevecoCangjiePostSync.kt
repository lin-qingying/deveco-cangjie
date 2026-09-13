package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.huawei.deveco.projectmodel.ohos.model.impl.OhosModuleModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.PostSync
import com.intellij.openapi.diagnostic.Logger

/**
 * 鸿蒙工程同步后置阶段（postSync）。
 *
 * 此时宿主管线已完成模型解析与 [ProjectModel.getModuleModelList] 注入
 * （ProjectOutputJsonParser / ProjectBuildProfileJson5ParserV2 等调用
 * setModuleModelList）。对列表内的仓颉模块再跑一次幂等的
 * [DevecoCangjieModuleOptions.apply]：
 * - 若 syncModule EP 写入的实例与最终注入列表的实例分离（实例不同源），
 *   在此对最终列表实例补写，保证 Project Structure 语言列读到的模型正确；
 * - 若同源（语言已是 "Cangjie"），本步骤为幂等 no-op。
 */
class DevecoCangjiePostSync : PostSync {
    override fun checkStatus(projectModel: ProjectModel, syncRequest: SyncRequest) {
        LOG.info("DevecoCangjie postSync: request=$syncRequest project=${projectModel.projectPath}")
        applyModuleOptionsOnModelList(projectModel)
    }

    private fun applyModuleOptionsOnModelList(projectModel: ProjectModel) {
        var applied = 0
        for (moduleModel in projectModel.moduleModelList) {
            val ohosModule = moduleModel as? OhosModuleModel ?: continue
            try {
                if (DevecoCangjieModuleOptions.apply(ohosModule)) {
                    applied++
                }
            } catch (t: Throwable) {
                LOG.warn("DevecoCangjie postSync: apply module options failed for ${ohosModule.moduleName}", t)
            }
        }
        if (applied > 0) {
            LOG.info("DevecoCangjie postSync: applied pure-Cangjie options on $applied module(s)")
        }
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjiePostSync::class.java)
    }
}
