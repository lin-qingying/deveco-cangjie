package org.cangnova.cangjie.deveco.ide.editor.folding

import com.intellij.lang.ASTNode
import com.intellij.lang.folding.CustomFoldingBuilder
import com.intellij.lang.folding.FoldingDescriptor
import com.intellij.openapi.editor.Document
import com.intellij.openapi.project.DumbAware
import com.intellij.openapi.util.TextRange
import com.intellij.psi.PsiElement
import org.cangnova.cangjie.codeinsight.folding.CangJieFoldingRangeCollector
import org.cangnova.cangjie.psi.CjFile
import org.cangnova.cangjie.psi.CjNodeTypes

/**
 * DevEco 仓颉折叠扩展外壳。
 *
 * 折叠规则由上游 `code-insight:folding` 的 [CangJieFoldingRangeCollector] 维护，
 * IDE 侧只负责转换为 IntelliJ [FoldingDescriptor]。
 */
class DevecoCangJieFoldingBuilder : CustomFoldingBuilder(), DumbAware {
    override fun buildLanguageFoldRegions(
        descriptors: MutableList<FoldingDescriptor>,
        root: PsiElement,
        document: Document,
        quick: Boolean,
    ) {
        if (root !is CjFile) return

        CangJieFoldingRangeCollector.collect(root, document).forEach { region ->
            descriptors.add(
                FoldingDescriptor(region.element.node, region.range).apply {
                    setCanBeRemovedWhenCollapsed(region.canBeRemovedWhenCollapsed)
                },
            )
        }
    }

    override fun getLanguagePlaceholderText(node: ASTNode, range: TextRange): String =
        CangJieFoldingRangeCollector.placeholderText(node)

    override fun isRegionCollapsedByDefault(node: ASTNode): Boolean = false

    override fun isCustomFoldingRoot(node: ASTNode): Boolean =
        node.elementType == CjNodeTypes.BLOCK || node.elementType == CjNodeTypes.CLASS_BODY
}