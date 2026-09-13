@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.analysisApiPlatform

import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VirtualFile
import com.intellij.psi.PsiManager
import com.intellij.psi.search.GlobalSearchScope
import org.cangnova.cangjie.analysis.api.decompiled.CaDecompiledBinaryIndex
import org.cangnova.cangjie.analysis.api.platform.projectStructure.CaModuleProvider
import org.cangnova.cangjie.analysis.api.projectStructure.CaBuiltinsModule
import org.cangnova.cangjie.analysis.api.projectStructure.CaLibraryModule
import org.cangnova.cangjie.psi.CjFile

/**
 * 收集给定搜索作用域内的仓颉声明文件（源码 + 反编译二进制）。
 *
 * - source 侧：工程内模块的 .cj 源码文件；
 * - compiled/decompiled 侧：经 [CaDecompiledBinaryIndex] 取库/内建模块的 .cjo，
 *   其反编译 PSI（CjDecompiledFile extends CjFile，由 cjo 的
 *   filetype.viewProviderFactory / decompiler 链按需生成）即 stdlib/三方库的
 *   声明来源——缺少这一侧，`import std.core.*` 等库引用必然 unresolved。
 */
internal class DevecoCaScopeCangJieFileCollector(
    private val project: Project,
) {
    private val psiManager = PsiManager.getInstance(project)
    private val moduleProvider = CaModuleProvider.getInstance(project)

    /**
     * 收集 scope 内全部仓颉声明文件。
     *
     * @param includeCompiledFiles 由 [DevecoCaPlatformSettings.deserializedDeclarationsOrigin]
     * （STUBS）决定是否并入库/内建模块的反编译 .cjo 声明。
     */
    fun collect(scope: GlobalSearchScope, includeCompiledFiles: Boolean): List<CjFile> {
        val result = linkedSetOf<CjFile>()
        result += collectSourceFiles(scope)
        if (includeCompiledFiles) {
            result += collectCompiledFiles(scope)
        }
        return result.toList()
    }

    private fun collectSourceFiles(scope: GlobalSearchScope): List<CjFile> =
        moduleProvider.allSourceFiles
            .filter { scope.contains(it.virtualFile) }
            .mapNotNull { psiManager.findFile(it.virtualFile) as? CjFile }

    /**
     * 收集库（含 stdlib）与内建（builtins）模块的反编译 .cjo 声明文件。
     *
     * CaDecompiledBinaryIndex（上游 DecompiledBinaryIndexImpl）按 CaModule 枚举其二进制
     * 根；PSI 经 cjo 的 viewProviderFactory 反编译链惰性生成。
     */
    private fun collectCompiledFiles(scope: GlobalSearchScope): List<CjFile> {
        val result = linkedSetOf<CjFile>()
        val binaryIndex = CaDecompiledBinaryIndex.getInstance(project)
        for (module in moduleProvider.allModules) {
            val binaryFiles: List<VirtualFile> = when (module) {
                is CaLibraryModule -> binaryIndex.getBinaryFiles(module)
                is CaBuiltinsModule -> binaryIndex.getBinaryFiles(module)
                else -> continue
            }
            for (binaryFile in binaryFiles) {
                if (!scope.contains(binaryFile)) {
                    continue
                }
                (psiManager.findFile(binaryFile) as? CjFile)?.let(result::add)
            }
        }
        return result.toList()
    }
}
