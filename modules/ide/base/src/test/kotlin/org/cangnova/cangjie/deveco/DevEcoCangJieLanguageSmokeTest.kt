package org.cangnova.cangjie.deveco

import com.intellij.lang.annotation.HighlightSeverity
import com.intellij.openapi.fileTypes.SyntaxHighlighterFactory
import com.intellij.testFramework.fixtures.BasePlatformTestCase
import org.cangnova.cangjie.lang.CangJieLanguage
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/**
 * 语言壳与语义链路冒烟测试（IDE 平台 fixture）。
 *
 * 依赖 src/test/resources/META-INF/plugin.xml（测试专用 descriptor），
 * 验证：.cj 文件被识别为 CangJie、高亮工厂可用、诊断高亮在畸形源码下不崩溃。
 */
class DevEcoCangJieLanguageSmokeTest : BasePlatformTestCase() {
    override fun getTestDataPath(): String = "src/test/testData"

    fun `test cj file is recognized as CangJie`() {
        val file = myFixture.configureByText("A.cj", "class A {}\n")
        assertEquals(CangJieLanguage, file.language)
        assertNotNull(myFixture.file.findElementAt(0))
    }

    fun `test syntax highlighter factory available`() {
        val file = myFixture.configureByText("A.cj", "class A {}\n")
        val highlighter = SyntaxHighlighterFactory
            .getSyntaxHighlighter(CangJieLanguage, myFixture.project, file.virtualFile)
        assertNotNull(highlighter, "CangJie 语言的语法高亮器应可创建")
    }

    fun `test diagnostic highlighting does not crash on malformed source`() {
        myFixture.configureByText(
            "A.cj",
            """
            func broken(x) {
                x
            }
            """.trimIndent(),
        )
        // 畸形源码至少触发解析错误诊断；重点是 analyze/HighlightInfo 路径不抛异常。
        val errors = myFixture.doHighlighting(HighlightSeverity.ERROR)
        assertTrue(errors.isNotEmpty(), "畸形仓颉源码应产生错误诊断（高亮路径可用）")
    }
}