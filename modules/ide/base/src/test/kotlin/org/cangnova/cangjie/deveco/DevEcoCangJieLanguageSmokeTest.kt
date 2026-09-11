package org.cangnova.cangjie.deveco

import com.intellij.openapi.fileTypes.SyntaxHighlighterFactory
import com.intellij.testFramework.fixtures.BasePlatformTestCase
import org.cangnova.cangjie.lang.CangJieLanguage
import kotlin.test.assertNotNull

/**
 * 语言壳冒烟测试（IDE 平台 fixture）。
 *
 * 验证 CangJie 语言的语法高亮工厂可创建。注意：完整语言/文件类型/诊断验证依赖
 * 插件 descriptor 的测试加载（intellij-ide 通过 test-support 提供），deveco 当前
 * 未移植该基建，此处仅做不依赖 descriptor 的高亮器断言。
 */
class DevEcoCangJieLanguageSmokeTest : BasePlatformTestCase() {
    override fun getTestDataPath(): String = "src/test/testData"

    fun `test syntax highlighter factory available`() {
        val file = myFixture.configureByText("A.cj", "class A {}\n")
        val highlighter = SyntaxHighlighterFactory
            .getSyntaxHighlighter(CangJieLanguage, myFixture.project, file.virtualFile)
        assertNotNull(highlighter, "CangJie 语言的语法高亮器应可创建")
    }
}