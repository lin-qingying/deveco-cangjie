package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.model.impl.OhosModuleModel
import com.huawei.deveco.projectmodel.ohos.util.PsiJsonFileUtil
import com.intellij.json.psi.JsonObject
import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.project.Project
import java.nio.file.Files
import java.nio.file.Path

/**
 * 纯仓颉模块的建模选项写入逻辑（官方 CangjieModuleSyncImpl.initModuleOption 的语义）。
 *
 * 被 [DevecoCangjieSyncModule]（宿主 syncModule EP）与
 * [DevecoCangjieLanguageRestorer]（宿主裸重建后的补写）共用。
 *
 * 背景：宿主管线在每次建模（partial、hvigor 全量、文件变更触发）时都会经过
 * ModuleJson5Parser.parserModulesInfo 无条件把模块 language 重置为 ETS
 * （读宿主 ohos-project-model jar 反编译确认）。官方插件仅在 syncModule EP
 * 写入一次 language=Cangjie，hvigor 完成后的裸重建（ProjectFileListener →
 * ProjectModelLoader，不经 EP 链）会把写入覆盖掉，导致 Project Structure
 * 语言列回显 ArkTS。本组件把写入逻辑收敛为幂等操作，供两处调用。
 *
 * 官方语义：
 * - 模块存在 `src/main/ets`（Ability 入口在 ArkTS）→ 混合模块：语言保持宿主默认（ArkTS），
 *   仅设 `CangjieProjectType=ArkTsCangjie`；
 * - 无 `src/main/ets` → 纯仓颉模块：`setLanguage("Cangjie")` + `CangjieProjectType=Cangjie`，
 *   并把模块 build-profile.json5 的 `buildOption.cangjieOptions` 存入 extraBuildOption。
 *
 * "是否仓颉模块"的判定 = 模块 build-profile.json5 的 `buildOption.cangjieOptions` 存在
 * （官方 FileUtils.isCangjieModule；`cangjieOptions.path` 即 cjpm.toml 的关联，由 hvigor
 * build-support 生成/消费），而非 cjpm.toml 本身。
 */
object DevecoCangjieModuleOptions {
    private val LOG = Logger.getInstance(DevecoCangjieModuleOptions::class.java)

    /**
     * 对模块执行一次幂等的仓颉建模选项写入。
     *
     * @return 该模块是否为纯仓颉模块（执行了 setLanguage）。
     */
    fun apply(module: OhosModuleModel): Boolean {
        val project = module.projectModel?.project ?: return false
        if (!isCangjieModule(project, module)) {
            return false
        }
        val etsPath = Path.of(module.modulePath, "src", "main", "ets")
        if (Files.exists(etsPath)) {
            module.setExtraBuildOption(KEY_PROJECT_TYPE, VALUE_PROJECT_TYPE_MIXED)
            return false
        }

        if (LANGUAGE_CANGJIE != module.language) {
            LOG.info("DevecoCangjie set module language to Cangjie for ${module.moduleName}")
        }
        module.setLanguage(LANGUAGE_CANGJIE)
        module.setExtraBuildOption(KEY_PROJECT_TYPE, VALUE_PROJECT_TYPE_CANGJIE)

        val cangjieOptions = getBuildOption(project, module)
            ?.let { PsiJsonFileUtil.getPsiJsonObject(it, KEY_CANGJIE_OPTIONS) }
            ?: return true
        module.setExtraBuildOption(KEY_CANGJIE_OPTIONS, PsiJsonFileUtil.getJsonText(cangjieOptions))
        return true
    }

    /**
     * 对标官方 FileUtils.isCangjieModule：模块 build-profile.json5 的
     * buildOption.cangjieOptions 存在即为仓颉模块。
     */
    fun isCangjieModule(project: Project, module: OhosModuleModel): Boolean {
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

    private const val KEY_CANGJIE_OPTIONS = "cangjieOptions"
    private const val KEY_BUILD_OPTION = "buildOption"
    private const val KEY_PROJECT_TYPE = "CangjieProjectType"
    private const val VALUE_PROJECT_TYPE_MIXED = "ArkTsCangjie"
    private const val VALUE_PROJECT_TYPE_CANGJIE = "Cangjie"
    const val LANGUAGE_CANGJIE = "Cangjie"
    private const val FILE_BUILD_PROFILE = "build-profile.json5"
}
