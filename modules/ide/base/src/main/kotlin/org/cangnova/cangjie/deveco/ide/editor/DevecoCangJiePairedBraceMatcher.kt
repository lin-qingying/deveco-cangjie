package org.cangnova.cangjie.deveco.ide.editor

import com.intellij.codeInsight.hint.DeclarationRangeUtil
import com.intellij.lang.BracePair
import com.intellij.lang.PairedBraceMatcher
import com.intellij.psi.PsiFile
import com.intellij.psi.tree.IElementType
import com.intellij.psi.util.elementType
import org.cangnova.cangjie.lexer.CjTokens
import org.cangnova.cangjie.psi.CjAbstractClassBody
import org.cangnova.cangjie.psi.CjNodeTypes

/**
 * DevEco 仓颉括号匹配。
 * 括号/模板 token 定义全部复用上游 lexer（CjTokens），语法构造起始定位同 intellij-ide。
 */
class DevecoCangJiePairedBraceMatcher : PairedBraceMatcher {
    override fun getPairs(): Array<BracePair> = pairs

    private val pairs: Array<BracePair> = arrayOf(
        BracePair(CjTokens.LPAR, CjTokens.RPAR, false),
        BracePair(CjTokens.LONG_TEMPLATE_ENTRY_START, CjTokens.LONG_TEMPLATE_ENTRY_END, false),
        BracePair(CjTokens.LBRACE, CjTokens.RBRACE, true),
        BracePair(CjTokens.LBRACKET, CjTokens.RBRACKET, false),
        BracePair(CjTokens.LT, CjTokens.GT, false),
    )

    override fun isPairedBracesAllowedBeforeType(lbraceType: IElementType, contextType: IElementType?): Boolean {
        return if (lbraceType == CjTokens.LONG_TEMPLATE_ENTRY_START) {
            false
        } else {
            CjTokens.WHITE_SPACE_OR_COMMENT_BIT_SET.contains(contextType)
                || contextType === CjTokens.COLON
                || contextType === CjTokens.SEMICOLON
                || contextType === CjTokens.COMMA
                || contextType === CjTokens.RPAR
                || contextType === CjTokens.RBRACKET
                || contextType === CjTokens.RBRACE
                || contextType === CjTokens.LBRACE
                || contextType === CjTokens.LONG_TEMPLATE_ENTRY_END
        }
    }

    override fun getCodeConstructStart(file: PsiFile, openingBraceOffset: Int): Int {
        val element = file.findElementAt(openingBraceOffset)
        if (element == null || element is PsiFile) return openingBraceOffset
        val parent = element.parent
        return when {
            parent is CjAbstractClassBody || parent.elementType == CjNodeTypes.BLOCK ->
                DeclarationRangeUtil.getPossibleDeclarationAtRange(parent.parent)?.startOffset ?: openingBraceOffset

            else -> openingBraceOffset
        }
    }
}