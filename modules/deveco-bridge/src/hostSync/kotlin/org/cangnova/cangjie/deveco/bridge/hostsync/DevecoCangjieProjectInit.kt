package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.ProjectInit
import com.intellij.openapi.diagnostic.Logger
import org.cangnova.cangjie.toolchain.api.CjProjectSdkConfig
import org.cangnova.cangjie.toolchain.api.CjSdk
import org.cangnova.cangjie.toolchain.api.CjSdkDiscoverer
import org.cangnova.cangjie.toolchain.api.CjSdkRegistry

/**
 * 鸿蒙工程初始化完成回调（projectInit 阶段）。
 *
 * 在此阶段完成新工程的仓颉工具链自动分配：工程级 [CjProjectSdkConfig] 天然从空开始
 * （持久化在工程 .idea/cangjie-project-sdk.xml），因此每个新建工程都会触发
 * "Missing Toolchain" 通知、要求用户重新选择。修复策略（幂等，仅工程从未配置时生效）：
 * 1. 全局注册表 [CjSdkRegistry]（config/cangjie-sdks.xml，用户此前通过设置页配置过）
 *    中已有有效 SDK → 直接复用第一个；
 * 2. 注册表为空 → 走发现器自动发现（覆盖 DevEco SDK Manager 的 ~/.cangjie-sdk 布局），
 *    注册成功后复用。
 * 用户显式配置过的工程（sdkId 非空）不覆盖。
 */
class DevecoCangjieProjectInit : ProjectInit {
    override fun projectInit(projectModel: ProjectModel, syncRequest: SyncRequest) {
        LOG.info("DevecoCangjie projectInit: request=$syncRequest project=${projectModel.projectPath}")
        autoAssignToolchain(projectModel)
    }

    private fun autoAssignToolchain(projectModel: ProjectModel) {
        val project = projectModel.project ?: return
        if (project.isDefault || project.isDisposed) {
            return
        }
        try {
            val sdkConfig = CjProjectSdkConfig.getInstance(project)
            if (sdkConfig.getProjectSdkId() != null) {
                // 用户已显式配置（或此前已自动分配），不覆盖
                return
            }
            val sdk = pickRegisteredSdk() ?: discoverAndRegisterSdk()
            if (sdk != null) {
                LOG.info("DevecoCangjie auto-assign toolchain to ${project.name}: $sdk")
                sdkConfig.setProjectSdkId(sdk.id)
            }
        } catch (t: Throwable) {
            LOG.warn("DevecoCangjie auto-assign toolchain failed: ${project.name}", t)
        }
    }

    private fun pickRegisteredSdk(): CjSdk? =
        CjSdkRegistry.getInstance().getAllSdks().firstOrNull { it.isValid }

    private fun discoverAndRegisterSdk(): CjSdk? {
        val registry = CjSdkRegistry.getInstance()
        for (path in CjSdkDiscoverer.discoverAllSdkPaths()) {
            val sdk = try {
                registry.registerSdkPath(path)
            } catch (t: Throwable) {
                LOG.warn("DevecoCangjie register discovered sdk failed: $path", t)
                null
            }
            if (sdk != null && sdk.isValid) {
                return sdk
            }
        }
        return null
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjieProjectInit::class.java)
    }
}
