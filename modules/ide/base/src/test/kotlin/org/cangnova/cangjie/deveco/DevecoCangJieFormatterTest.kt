package org.cangnova.cangjie.deveco

import com.intellij.openapi.command.WriteCommandAction
import com.intellij.psi.codeStyle.CodeStyleManager
import com.intellij.testFramework.fixtures.BasePlatformTestCase
import kotlin.test.assertEquals

/**
 * 代码格式化冒烟测试。
 *
 * 验证 `CangJieFormattingModelBuilder` 已注册为 lang.formatter，
 * 经 CodeStyleManager.reformat 对 .cj 文件按仓颉风格恢复缩进。
 */
class DevecoCangJieFormatterTest : BasePlatformTestCase() {
    override fun getTestDataPath(): String = "src/test/testData"

    fun `test reformat indents nested function body`() {
        myFixture.configureByText(
            "A.cj",
            """
            class Holder {
            func memberFunction(parameter: Int64): Int64 {
            return parameter
            }
            }
            """.trimIndent(),
        )

        WriteCommandAction.runWriteCommandAction(project) {
            CodeStyleManager.getInstance(project).reformat(myFixture.file)
        }

        val expected = """
            class Holder {
                func memberFunction(parameter: Int64): Int64 {
                    return parameter
                }
            }
        """.trimIndent()
        assertEquals(expected, myFixture.editor.document.text)
    }
}