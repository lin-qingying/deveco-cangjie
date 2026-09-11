@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.projectStructure

import com.intellij.openapi.project.Project
import com.intellij.openapi.util.Key
import com.intellij.psi.PsiElement
import org.cangnova.cangjie.LanguageVersionSettings
import org.cangnova.cangjie.LanguageVersionSettingsImpl
import org.cangnova.cangjie.analysis.api.platform.projectStructure.CangJieProjectStructureProviderBase
import org.cangnova.cangjie.analysis.api.projectStructure.CaModule
import org.cangnova.cangjie.analysis.api.projectStructure.CaNotUnderContentRootModule
import org.cangnova.cangjie.platform.CangJiePlatforms

private val NOT_UNDER_CONTENT_ROOT_MODULE = Key.create<DevecoCaNotUnderContentRootModule>("deveco.not.under.content.root.module")

/**
 * DevEco 平台的工程结构 provider。
 *
 * 阶段 3 骨架：先把"内容根之外的文件"归到统一模块，保证上游 session 构造有确定归属；
 * 工程源码模块（CaSourceModule）的映射在后续提交中基于 IDE 模块图接入。
 */
class DevecoCaProjectStructureProvider(
    private val project: Project,
) : CangJieProjectStructureProviderBase() {

    override val globalLanguageVersionSettings: LanguageVersionSettings
        get() = LanguageVersionSettingsImpl.DEFAULT

    override val libraryLanguageVersionSettings: LanguageVersionSettings
        get() = LanguageVersionSettingsImpl.DEFAULT

    override fun getImplementingModules(module: CaModule): List<CaModule> = emptyList()

    override fun getModule(element: PsiElement, useSiteModule: CaModule?): CaModule {
        val containingFile = element.containingFile
        if (containingFile != null) {
            computeSpecialModule(containingFile)?.let { return it }
        }
        // 骨架阶段：内容根映射未接入前，统一归到 not-under-content-root 模块；
        // 后续基于 IDE 模块图做候选匹配（对齐 intellij-ide CaIdeProjectStructureProvider）。
        return getNotUnderContentRootModule(project)
    }

    override fun getNotUnderContentRootModule(project: Project): CaNotUnderContentRootModule {
        val existing = project.getUserData(NOT_UNDER_CONTENT_ROOT_MODULE)
        if (existing != null) return existing

        val newModule = DevecoCaNotUnderContentRootModule(
            project = project,
            name = "deveco-not-under-content-root",
            targetPlatform = defaultTargetPlatform,
            baseScope = com.intellij.psi.search.GlobalSearchScope.allScope(project),
        )
        project.putUserData(NOT_UNDER_CONTENT_ROOT_MODULE, newModule)
        return newModule
    }

    /**
     * 骨架阶段使用默认目标平台；SDK 定位（阶段 4 toolchain）后按实际 SDK 平台替换。
     */
    private val defaultTargetPlatform: org.cangnova.cangjie.platform.TargetPlatform
        get() = CangJiePlatforms.defaultCangJiePlatform
}