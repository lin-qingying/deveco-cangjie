@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.projectStructure

import com.intellij.openapi.project.Project
import com.intellij.psi.search.GlobalSearchScope
import org.cangnova.cangjie.analysis.api.projectStructure.CaModule
import org.cangnova.cangjie.analysis.api.projectStructure.CaNotUnderContentRootModule
import org.cangnova.cangjie.platform.TargetPlatform

/**
 * 位于内容根之外的仓颉文件所属模块。
 *
 * 对任何未落入工程源码目录的 CjFile（临时文件、od 文件中未归类的文件等），都归于该模块，
 * 保证 analyze/session 构造对这类文件仍有确定归属。
 */
class DevecoCaNotUnderContentRootModule(
    project: Project,
    name: String,
    targetPlatform: TargetPlatform,
    val baseScope: GlobalSearchScope,
) : CaNotUnderContentRootModule {
    override val project: Project = project
    override val name: String = name
    override val baseContentScope: GlobalSearchScope = baseScope
    override val contentScope: GlobalSearchScope = baseScope
    override val targetPlatform: TargetPlatform = targetPlatform

    override fun equals(other: Any?): Boolean =
        other is CaNotUnderContentRootModule && other.project == project && other.name == name

    override fun hashCode(): Int = 31 * project.hashCode() + name.hashCode()

    override fun toString(): String = "DevecoCaNotUnderContentRootModule(name=$name)"
}