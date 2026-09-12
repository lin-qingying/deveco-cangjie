@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.projectStructure

import com.intellij.openapi.module.Module
import com.intellij.openapi.project.Project
import com.intellij.openapi.roots.ModuleRootManager
import com.intellij.psi.PsiFileSystemItem
import com.intellij.psi.PsiManager
import com.intellij.psi.search.GlobalSearchScope
import org.cangnova.cangjie.LanguageVersionSettings
import org.cangnova.cangjie.LanguageVersionSettingsImpl
import org.cangnova.cangjie.analysis.api.platform.projectStructure.CaModuleBase
import org.cangnova.cangjie.analysis.api.projectStructure.CaSourceModule
import org.cangnova.cangjie.platform.CangJiePlatforms
import org.cangnova.cangjie.platform.TargetPlatform

/**
 * DevEco 平台的源码模块，对应一个 IntelliJ module。
 *
 * 直接基于 openapi [Module] 构造（不依赖 workspace-model/JPS entity），
 * 内容作为 Psi 根（psiRoots）承载，content scope 按根目录祖先关系递归包含子文件。
 * 阶段 3b 暂不拆分 production/test 源根归属：模块的全部源根统一建模为该模块的源码模块，
 * 后续吸取 intellij-ide 的 CaSourceModuleKind 拆分。
 */
class DevecoCaSourceModule(
    private val intellijProject: Project,
    private val module: Module,
) : CaModuleBase(), CaSourceModule {
    override val name: String
        get() = module.name

    // 注意：构造参数不能与 override 属性同名——`get() = project` 会解析为属性自身
    // 导致无限递归 StackOverflowError（实机日志已现）。
    override val project: Project
        get() = intellijProject

    override val languageVersionSettings: LanguageVersionSettings
        get() = LanguageVersionSettingsImpl.DEFAULT

    override val psiRoots: List<PsiFileSystemItem>
        get() = psiRootsByModule(intellijProject, module)

    override val baseContentScope: GlobalSearchScope
        get() = DevecoCaModuleContentScope(intellijProject, psiRoots.mapNotNull { it.virtualFile })

    override val targetPlatform: TargetPlatform
        get() = CangJiePlatforms.defaultCangJiePlatform

    override val stableModuleName: String
        get() = "devEco:${module.name}:production"

    override val moduleDescription: String
        get() = "DevEco source module ${module.name}"

    override fun equals(other: Any?): Boolean =
        other is DevecoCaSourceModule && other.module === module

    override fun hashCode(): Int = module.hashCode()

    override fun toString(): String = "DevecoCaSourceModule(name=${module.name})"
}

/** 收集某 IntelliJ module 内容源根下的仓颉 Psi 根。 */
private fun psiRootsByModule(project: Project, module: Module): List<PsiFileSystemItem> {
    val psiManager = PsiManager.getInstance(project)
    return ModuleRootManager.getInstance(module)
        .contentRoots
        .toList()
        .sortedBy { it.path }
        .mapNotNull { root -> psiManager.findDirectory(root) ?: psiManager.findFile(root) }
}