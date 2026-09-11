package org.cangnova.cangjie.deveco.ide.commenter

import com.intellij.lang.CodeDocumentationAwareCommenter
import com.intellij.psi.PsiComment
import com.intellij.psi.tree.IElementType
import org.cangnova.cangjie.lexer.CjTokens.BLOCK_COMMENT
import org.cangnova.cangjie.lexer.CjTokens.DOC_COMMENT
import org.cangnova.cangjie.lexer.CjTokens.EOL_COMMENT
import org.cangnova.cangjie.lexer.cdoc.psi.CDoc

/**
 * DevEco 侧仓颉注释处理。
 * 复用上游 lexer token（EOL/BLOCK/DOC_COMMENT）与 CDoc 定义的行/块/文档注释语义。
 */
class DevEcoCangJieCommenter : CodeDocumentationAwareCommenter {
    override fun getLineCommentPrefix(): String = "//"

    override fun getBlockCommentPrefix(): String = "/*"

    override fun getBlockCommentSuffix(): String = "*/"

    override fun getCommentedBlockCommentPrefix(): String? = null

    override fun getCommentedBlockCommentSuffix(): String? = null

    override fun getLineCommentTokenType(): IElementType = EOL_COMMENT

    override fun getBlockCommentTokenType(): IElementType = BLOCK_COMMENT

    override fun getDocumentationCommentTokenType(): IElementType = DOC_COMMENT

    override fun getDocumentationCommentPrefix(): String = "/**"

    override fun getDocumentationCommentLinePrefix(): String = "*"

    override fun getDocumentationCommentSuffix(): String = "*/"

    override fun isDocumentationComment(element: PsiComment?): Boolean = element is CDoc
}