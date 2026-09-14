package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.ProjectInit
import com.intellij.openapi.diagnostic.Logger
import org.cangnova.cangjie.toolchain.api.CjProjectSdkConfig
import org.cangnova.cangjie.toolchain.api.CjSdk
import org.cangnova.cangjie.toolchain.api.CjSdkDetector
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

    /**
     * 从注册表挑一个**受支持且完整**的 SDK。
     *
     * 不能只信注册表里的 `isValid` / `isSupported`（可能是历史版本写入的过期判定）：
     * 这里按 `homePath` 现算——
     * 1. [CjSdk.isSupported]：形态为鸿蒙仓颉 SDK，且必需部件齐全（标准库声明 + 鸿蒙开发包声明，
     *    见 `CangjieSdkIntegrity`）；
     * 2. 版本门槛：用检测器重算 `isValid`（≥1.0.0，`cjc --version`）。
     *
     * 一个都不满足就交给自动发现，避免继续沿用通用 SDK 或不完整的 SDK。
     * 返回值保留**注册表里的实体**（其 `id` 是工程侧 `CjProjectSdkConfig` 的引用键）。
     */
    private fun pickRegisteredSdk(): CjSdk? {
        val registered = CjSdkRegistry.getInstance().getAllSdks()
        if (registered.isEmpty()) return null

        val detector = CjSdkDetector.getInstance()
            ?: return registered.firstOrNull { it.isSupported && it.isValid }

        for (sdk in registered) {
            if (!sdk.isSupported) continue
            val fresh = detector.createSdk(sdk.homePath, sdk.name)
            if (fresh?.isValid == true) return sdk
        }

        LOG.info(
            "DevecoCangjie: 已登记的 SDK 均不可用，改走自动发现；已登记=" +
                registered.joinToString("; ") { "${it.name}@${it.homePath} -> ${it.integrity.summary}" }
        )
        return null
    }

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
