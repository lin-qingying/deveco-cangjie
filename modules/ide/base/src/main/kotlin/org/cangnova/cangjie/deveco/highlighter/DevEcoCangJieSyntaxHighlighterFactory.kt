package org.cangnova.cangjie.deveco.highlighter

import com.intellij.openapi.fileTypes.SyntaxHighlighter
import com.intellij.openapi.fileTypes.SingleLazyInstanceSyntaxHighlighterFactory

/**
 * DevEco 侧仓颉语法高亮工厂。
 *
 * 词法/高亮规则定义在上游 code-insight/highlighting，本工厂仅做 IntelliJ 扩展点接线。
 */
class DevEcoCangJieSyntaxHighlighterFactory : SingleLazyInstanceSyntaxHighlighterFactory() {
    override fun createHighlighter(): SyntaxHighlighter =
        DevEcoCangJieHighlighter()
}