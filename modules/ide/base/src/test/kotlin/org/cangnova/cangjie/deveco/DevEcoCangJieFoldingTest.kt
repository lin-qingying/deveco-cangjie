package org.cangnova.cangjie.deveco

import com.intellij.lang.folding.FoldingBuilder
import com.intellij.testFramework.fixtures.BasePlatformTestCase
import org.cangnova.cangjie.deveco.ide.editor.folding.DevecoCangJieFoldingBuilder
import kotlin.test.assertTrue

/**
 * 代码折叠冒烟测试。
 *
 * 经 FoldingBuilder 接口调用 buildFoldRegions，
 * 验证 .cj 文件产生块/类体折叠区域。
 */
class DevEcoCangJieFoldingTest : BasePlatformTestCase() {
    override fun getTestDataPath(): String = "src/test/testData"

    fun `test folding regions for class body and function block`() {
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

        val builder: FoldingBuilder = DevecoCangJieFoldingBuilder()
        val descriptors = builder.buildFoldRegions(myFixture.file.node, myFixture.editor.document)

        assertTrue(descriptors.isNotEmpty(), "类体/函数块应有折叠区域")
    }
}