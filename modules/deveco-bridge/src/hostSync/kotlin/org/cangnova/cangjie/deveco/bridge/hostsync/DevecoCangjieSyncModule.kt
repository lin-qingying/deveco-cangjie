package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.ModuleModel
import com.huawei.deveco.projectmodel.ohos.model.impl.OhosModuleModel
import com.huawei.deveco.projectmodel.ohos.sync.SyncRequest
import com.huawei.deveco.projectmodel.ohos.sync.syncinterface.SyncModule
import com.huawei.deveco.projectmodel.ohos.util.PsiJsonFileUtil
import com.intellij.json.psi.JsonObject
import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.project.Project
import java.nio.file.Files
import java.nio.file.Path

/**
 * 鸿蒙模块同步（syncModule 阶段），对标官方 project-mgmt 的 CangjieModuleSyncImpl。
 *
 * 官方逻辑（initModuleOption）：
 * - 模块存在 `src/main/ets`（Ability 入口在 ArkTS）→ 混合模块：语言保持宿主默认（ArkTS），
 *   仅设 `CangjieProjectType=ArkTsCangjie`；
 * - 无 `src/main/ets` → 纯仓颉模块：`setLanguage("Cangjie")` + `CangjieProjectType=Cangjie`，
 *   并把模块 build-profile.json5 的 `buildOption.cangjieOptions` 存入 extraBuildOption。
 *
 * 模块语言影响宿主 Project Structure 的语言列与模板行为（官方按 `getLanguage()` 取 UI 语法路径）。
 * "是否仓颉模块"的判定 = 模块 build-profile.json5 的 `buildOption.cangjieOptions` 存在
 * （官方 FileUtils.isCangjieModule；`cangjieOptions.path` 即 cjpm.toml 的关联，由 hvigor
 * build-support 生成/消费），而非 cjpm.toml 本身。
 */
class DevecoCangjieSyncModule : SyncModule {
    override fun syncModule(moduleModel: ModuleModel, syncRequest: SyncRequest) {
        val ohosModule = moduleModel as? OhosModuleModel ?: return
        if (!isCangjieModule(ohosModule)) {
            return
        }
        LOG.info("DevecoCangjie syncModule: init module options for ${ohosModule.moduleName}")
        initModuleOption(ohosModule)
    }

    private fun initModuleOption(moduleModel: OhosModuleModel) {
        val etsPath = Path.of(moduleModel.modulePath, "src", "main", "ets")
        if (Files.exists(etsPath)) {
            moduleModel.setExtraBuildOption(KEY_PROJECT_TYPE, VALUE_PROJECT_TYPE_MIXED)
            return
        }

        moduleModel.setLanguage(LANGUAGE_CANGJIE)
        moduleModel.setExtraBuildOption(KEY_PROJECT_TYPE, VALUE_PROJECT_TYPE_CANGJIE)

        val project = moduleModel.projectModel?.project ?: return
        val cangjieOptions = getBuildOption(project, moduleModel)
            ?.let { PsiJsonFileUtil.getPsiJsonObject(it, KEY_CANGJIE_OPTIONS) }
            ?: return
        moduleModel.setExtraBuildOption(KEY_CANGJIE_OPTIONS, PsiJsonFileUtil.getJsonText(cangjieOptions))
    }

    /**
     * 对标官方 FileUtils.isCangjieModule：模块 build-profile.json5 的
     * buildOption.cangjieOptions 存在即为仓颉模块。
     */
    private fun isCangjieModule(module: OhosModuleModel): Boolean {
        val project = module.projectModel?.project ?: return false
        val buildOption = getBuildOption(project, module) ?: return false
        return PsiJsonFileUtil.getPsiJsonObject(buildOption, KEY_CANGJIE_OPTIONS) != null
    }

    /**
     * 对标官方 FileUtils.getBuildOption：读模块级 build-profile.json5 的 buildOption 段。
     */
    private fun getBuildOption(project: Project, module: OhosModuleModel): JsonObject? {
        val buildProfilePath = Path.of(module.modulePath, FILE_BUILD_PROFILE)
        if (!Files.exists(buildProfilePath)) {
            return null
        }
        val buildProfile = PsiJsonFileUtil.findPsiFileJsonObject(project, buildProfilePath) ?: return null
        return PsiJsonFileUtil.getPsiJsonObject(buildProfile, KEY_BUILD_OPTION)
    }

    private companion object {
        val LOG = Logger.getInstance(DevecoCangjieSyncModule::class.java)
        const val KEY_CANGJIE_OPTIONS = "cangjieOptions"
        const val KEY_BUILD_OPTION = "buildOption"
        const val KEY_PROJECT_TYPE = "CangjieProjectType"
        const val VALUE_PROJECT_TYPE_MIXED = "ArkTsCangjie"
        const val VALUE_PROJECT_TYPE_CANGJIE = "Cangjie"
        const val LANGUAGE_CANGJIE = "Cangjie"
        const val FILE_BUILD_PROFILE = "build-profile.json5"
    }
}
