@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.analysisApiPlatform

import com.intellij.openapi.project.Project
import com.intellij.psi.PsiManager
import com.intellij.psi.search.GlobalSearchScope
import org.cangnova.cangjie.analysis.api.platform.projectStructure.CaModuleProvider
import org.cangnova.cangjie.psi.CjFile

/**
 * 收集给定搜索作用域内的仓颉源码文件。
 *
 * 当前实现覆盖 source 侧（工程内模块的源码文件）；compiled/decompiled（cjo/stub）收集
 * 依赖 CaDecompiledBinaryIndex，待后续工程同步阶段接入 binary index 后补充。
 */
internal class DevecoCaScopeCangJieFileCollector(
    private val project: Project,
) {
    private val psiManager = PsiManager.getInstance(project)
    private val moduleProvider = CaModuleProvider.getInstance(project)

    /**
     * 收集 scope 内全部仓颉源文件。
     */
    fun collect(scope: GlobalSearchScope, includeCompiledFiles: Boolean): List<CjFile> {
        val result = linkedSetOf<CjFile>()
        result += collectSourceFiles(scope)
        return result.toList()
    }

    private fun collectSourceFiles(scope: GlobalSearchScope): List<CjFile> =
        moduleProvider.allSourceFiles
            .filter { scope.contains(it.virtualFile) }
            .mapNotNull { psiManager.findFile(it.virtualFile) as? CjFile }
}