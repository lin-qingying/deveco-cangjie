@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.projectStructure

import com.intellij.openapi.module.ModuleManager
import com.intellij.openapi.project.Project
import com.intellij.psi.PsiFileSystemItem
import com.intellij.psi.PsiManager
import com.intellij.psi.search.FilenameIndex
import com.intellij.psi.search.GlobalSearchScope
import org.cangnova.cangjie.analysis.api.platform.projectStructure.CaModuleProvider
import org.cangnova.cangjie.analysis.api.platform.projectStructure.CaProjectStructureSnapshot
import org.cangnova.cangjie.analysis.api.projectStructure.CaModule
import org.cangnova.cangjie.psi.CjFile

/**
 * DevEco 平台的 module provider。
 *
 * 从 IntelliJ 模块图构造 [CaProjectStructureSnapshot]：每个 module 对应一个
 * [DevecoCaSourceModule]，连同 not-under-content-root 兜底模块一起暴露给上游 session。
 */
class DevecoCaModuleProvider(
    private val project: Project,
) : CaModuleProvider {
    private val psiManager = PsiManager.getInstance(project)

    override val snapshot: CaProjectStructureSnapshot
        get() {
            val sourceModules = sourceModules()
            val notUnderContentRoot = DevecoCaProjectStructureProvider(project).notUnderContentRootModule()
            val allModules: List<CaModule> = sourceModules + notUnderContentRoot
            return CaProjectStructureSnapshot(
                allModules = allModules,
                allResolvableModules = allModules,
                allSourceLikeModules = sourceModules,
                allSourceFiles = allSourceFiles(sourceModules),
            )
        }

    private fun sourceModules(): List<DevecoCaSourceModule> =
        ModuleManager.getInstance(project).modules
            .map { DevecoCaSourceModule(project, it) }

    private fun allSourceFiles(sourceModules: List<DevecoCaSourceModule>): List<PsiFileSystemItem> {
        val scope = GlobalSearchScope.filesScope(
            project,
            sourceModules.flatMap { it.psiRoots }.mapNotNull { it.virtualFile },
        )
        return FilenameIndex.getAllFilesByExt(project, "cj", scope)
            .mapNotNull { psiManager.findFile(it) as? CjFile }
    }
}