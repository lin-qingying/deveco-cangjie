package org.cangnova.cangjie.deveco.ide.base.projectStructure

import com.intellij.openapi.module.Module
import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VfsUtilCore
import com.intellij.openapi.vfs.VirtualFile
import com.intellij.psi.search.GlobalSearchScope

/**
 * DevEco 模块根目录作用域。
 *
 * `GlobalSearchScope.files*Scope` 只把传入根视为精确文件集合；source root 是目录时必须
 * 按祖先关系递归包含子文件，否则同一源码模块中的普通 `.cj` 文件会被 Analysis API 拒绝分析。
 */
internal class DevecoCaModuleContentScope(
    private val owningProject: Project,
    private val roots: List<VirtualFile>,
) : GlobalSearchScope(owningProject) {
    override fun contains(file: VirtualFile): Boolean =
        roots.any { root -> root.isValid && file.isValid && root.containsFile(file) }

    /**
     * IntelliJ 在高亮/注入路径上可能给同一路径不同 VirtualFile 包装，这里同时按对象祖先
     * 与 URL 祖先判断，避免同一源码根下的声明被误判为越界 PSI。
     */
    private fun VirtualFile.containsFile(file: VirtualFile): Boolean =
        this == file ||
            VfsUtilCore.isAncestor(this, file, false) ||
            VfsUtilCore.isEqualOrAncestor(url, file.url)

    override fun isSearchInModuleContent(aModule: Module): Boolean = true

    override fun isSearchInLibraries(): Boolean = false

    override fun getProject(): Project? = owningProject

    override fun toString(): String =
        "Deveco module content scope (${roots.joinToString { it.presentableUrl }})"
}