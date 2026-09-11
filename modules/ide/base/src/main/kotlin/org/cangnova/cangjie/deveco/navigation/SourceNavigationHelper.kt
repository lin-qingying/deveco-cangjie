package org.cangnova.cangjie.deveco.navigation

import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.project.DumbService
import org.cangnova.cangjie.psi.CjDeclaration
import org.cangnova.cangjie.psi.CjElement
import org.cangnova.cangjie.psi.CjPsiUtil
import org.cangnova.cangjie.psi.CjVisitor

/**
 * 源码 ↔ 编译文件（反编译/库）之间的导航助手。
 *
 * 行为对齐上游 intellij-ide 的 `SourceNavigationHelper`：
 * - `getOriginalElement`：面向 SOURCES_TO_CLASS_FILES，将源码声明定位到其编译产物（库/类文件）。
 * - `getNavigationElement`：面向 CLASS_FILES_TO_SOURCES，将编译文件中的声明定位回源码。
 *
 * 由于仓颉当前接入的是"源码 + SDK 库"形态，库内次亦为源码（decompiled 文件），
 * 实际转换逻辑由 [SourceAndDecompiledConversionVisitor] 视 [NavigationKind] 决定是否产生跳转；
 * 无法转换时原样返回声明本身。
 */
object SourceNavigationHelper {
    private val LOG = Logger.getInstance(SourceNavigationHelper::class.java)

    fun getOriginalElement(declaration: CjDeclaration): CjElement {
        return navigateToDeclaration(declaration, NavigationKind.SOURCES_TO_CLASS_FILES)
    }

    fun getNavigationElement(declaration: CjDeclaration): CjElement {
        return navigateToDeclaration(declaration, NavigationKind.CLASS_FILES_TO_SOURCES)
    }

    enum class NavigationKind {
        CLASS_FILES_TO_SOURCES,
        SOURCES_TO_CLASS_FILES,
    }

    private fun navigateToDeclaration(
        from: CjDeclaration,
        navigationKind: NavigationKind,
    ): CjDeclaration {
        if (!from.isValid || DumbService.isDumb(from.project)) return from

        when (navigationKind) {
            NavigationKind.CLASS_FILES_TO_SOURCES -> if (!from.getContainingCjFile().isCompiled) return from
            NavigationKind.SOURCES_TO_CLASS_FILES -> {
                if (CjPsiUtil.isLocal(from)) return from
            }
        }

        return from.accept(SourceAndDecompiledConversionVisitor(navigationKind), Unit) ?: from
    }

    private class SourceAndDecompiledConversionVisitor(private val navigationKind: NavigationKind) :
        CjVisitor<CjDeclaration?, Unit>()
}