package org.cangnova.cangjie.deveco.highlighter

import com.intellij.openapi.editor.colors.TextAttributesKey
import com.intellij.openapi.fileTypes.SyntaxHighlighter
import com.intellij.openapi.options.colors.AttributesDescriptor
import com.intellij.openapi.options.colors.ColorDescriptor
import com.intellij.openapi.options.colors.ColorSettingsPage
import com.intellij.openapi.options.colors.RainbowColorSettingsPage
import org.cangnova.cangjie.codeinsight.highlighting.CangJieHighlightingColors
import org.cangnova.cangjie.lang.CangJieLanguage
import kotlin.reflect.KVisibility
import kotlin.reflect.full.memberProperties

/**
 * DevEco 仓颉配色设置页。
 *
 * 展示 CangJie 语法高亮配色并可定制。色键全部来自上游
 * [CangJieHighlightingColors]；标签暂用直写字面量（未接 i18n bundle，
 * 后续可抽取为 DevEco 消息资源）。图标暂用通用图标，待接入仓颉 logo。
 */
class DevEcoCangJieColorSettingsPage : ColorSettingsPage, RainbowColorSettingsPage {
    override fun getLanguage() = CangJieLanguage

    override fun getIcon() = com.intellij.icons.AllIcons.Nodes.Class

    override fun getHighlighter(): SyntaxHighlighter = DevEcoCangJieHighlighter()

    override fun getDemoText(): String = """/* 块注释 */
<KEYWORD>package</KEYWORD> demo

<KEYWORD>import</KEYWORD> std.{io.*}

// 类声明
<KEYWORD>class</KEYWORD> <CLASS>Demo</CLASS> {
    <KEYWORD>let</KEYWORD> <LOCAL_VARIABLE>name</LOCAL_VARIABLE>: <TYPE_REFERENCE>String</TYPE_REFERENCE> = <STRING>"hi"</STRING>

    <KEYWORD>func</KEYWORD> <FUNCTION_DECLARATION>add</FUNCTION_DECLARATION>(<PARAMETER>a</PARAMETER>: <TYPE_REFERENCE>Int</TYPE_REFERENCE>): <TYPE_REFERENCE>Int</TYPE_REFERENCE> {
        <KEYWORD>return</KEYWORD> <PARAMETER>a</PARAMETER> + <NUMBER>1</NUMBER>
    }
}"""

    override fun getAdditionalHighlightingTagToDescriptorMap(): Map<String, TextAttributesKey> {
        val map = HashMap<String, TextAttributesKey>()
        for (field in CangJieHighlightingColors::class.memberProperties) {
            if (field.visibility != KVisibility.PUBLIC) continue
            runCatching {
                map[field.name] = field.getter.call(CangJieHighlightingColors) as TextAttributesKey
            }.onFailure { /* 忽略非 TextAttributesKey 成员 */ }
        }
        return map
    }

    override fun getAttributeDescriptors(): Array<AttributesDescriptor> {
        infix fun String.to(key: TextAttributesKey) = AttributesDescriptor(this, key)

        return arrayOf(
            "关键字 Keyword" to CangJieHighlightingColors.KEYWORD,
            "let 关键字" to CangJieHighlightingColors.LET_KEYWORD,
            "const 关键字" to CangJieHighlightingColors.CONST_KEYWORD,
            "var 关键字" to CangJieHighlightingColors.VAR_KEYWORD,
            "数字 Number" to CangJieHighlightingColors.NUMBER,
            "字符串 String" to CangJieHighlightingColors.STRING,
            "字符串转义" to CangJieHighlightingColors.STRING_ESCAPE,
            "行注释" to CangJieHighlightingColors.LINE_COMMENT,
            "块注释" to CangJieHighlightingColors.BLOCK_COMMENT,
            "文档注释" to CangJieHighlightingColors.DOC_COMMENT,
            "类型引用" to CangJieHighlightingColors.TYPE_REFERENCE,
            "类型形参" to CangJieHighlightingColors.TYPE_PARAMETER,
            "类型别名" to CangJieHighlightingColors.TYPE_ALIAS,
            "枚举 Enum" to CangJieHighlightingColors.ENUM,
            "类 Class" to CangJieHighlightingColors.CLASS,
            "接口 Interface" to CangJieHighlightingColors.INTERFACE,
            "结构体 Struct" to CangJieHighlightingColors.STRUCT,
            "函数声明" to CangJieHighlightingColors.FUNCTION_DECLARATION,
            "函数调用" to CangJieHighlightingColors.FUNCTION_CALL,
            "构造调用" to CangJieHighlightingColors.CONSTRUCTOR_CALL,
            "局部变量" to CangJieHighlightingColors.LOCAL_VARIABLE,
            "可变变量" to CangJieHighlightingColors.MUTABLE_VARIABLE,
            "参数 Parameter" to CangJieHighlightingColors.PARAMETER,
            "实例属性" to CangJieHighlightingColors.INSTANCE_PROPERTY,
            "运算符" to CangJieHighlightingColors.OPERATOR_SIGN,
            "括号 Parenthesis" to CangJieHighlightingColors.PARENTHESIS,
            "花括号 Braces" to CangJieHighlightingColors.BRACES,
            "方括号 Brackets" to CangJieHighlightingColors.BRACKETS,
            "逗号" to CangJieHighlightingColors.COMMA,
            "分号" to CangJieHighlightingColors.SEMICOLON,
            "点号" to CangJieHighlightingColors.DOT,
            "宏声明" to CangJieHighlightingColors.MACRO_DECLARATION,
            "宏调用" to CangJieHighlightingColors.MACRO_CALL,
            "错误字符" to CangJieHighlightingColors.BAD_CHARACTER,
            "解析为错误" to CangJieHighlightingColors.RESOLVED_TO_ERROR,
        )
    }

    override fun getColorDescriptors(): Array<ColorDescriptor> = ColorDescriptor.EMPTY_ARRAY

    override fun getDisplayName(): String = CangJieLanguage.NAME

    override fun isRainbowType(type: TextAttributesKey): Boolean =
        type == CangJieHighlightingColors.LOCAL_VARIABLE || type == CangJieHighlightingColors.PARAMETER
}