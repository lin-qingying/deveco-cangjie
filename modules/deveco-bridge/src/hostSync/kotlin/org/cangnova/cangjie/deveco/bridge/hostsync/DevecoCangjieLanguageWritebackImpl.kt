package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ProjectModelManager
import com.huawei.deveco.projectmodel.ohos.model.impl.OhosModuleModel
import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.project.Project
import org.cangnova.cangjie.deveco.bridge.DevecoCangjieLanguageWriteback

/**
 * 语言补写实现（hostSync 源集，仅真实 DevEco 编译打包）。
 *
 * 读取宿主 ProjectModelManager 缓存（Project Structure 对话框读取的同一份模型），
 * 对每个仓颉模块执行 [DevecoCangjieModuleOptions.apply]（幂等）。
 * 调用方保证 read action 与后台线程。
 */
class DevecoCangjieLanguageWritebackImpl : DevecoCangjieLanguageWriteback {
    override fun restore(project: Project) {
        val projectModel = ProjectModelManager.getInstance().getTargetProjectModel(project) ?: return
        for (moduleModel in projectModel.moduleModelList) {
            val ohosModule = moduleModel as? OhosModuleModel ?: continue
            try {
                DevecoCangjieModuleOptions.apply(ohosModule)
            } catch (t: Throwable) {
                LOG.warn("DevecoCangjie restore language failed for ${ohosModule.moduleName}", t)
            }
        }
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjieLanguageWritebackImpl::class.java)
    }
}
