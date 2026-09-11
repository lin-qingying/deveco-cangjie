package org.cangnova.cangjie.deveco

import com.intellij.openapi.application.ApplicationManager
import com.intellij.psi.util.PsiTreeUtil
import com.intellij.testFramework.fixtures.BasePlatformTestCase
import org.cangnova.cangjie.psi.CangJieDeclarationNavigationPolicy
import org.cangnova.cangjie.psi.CjFunction
import kotlin.test.assertEquals
import kotlin.test.assertNotNull

/**
 * 导航策略冒烟测试。
 *
 * 验证 `CangJieDeclarationNavigationPolicy` 已注册为 applicationService，
 * 且源码声明（非编译文件）的导航/原始元素均为其自身（无跨文件转换）。
 */
class DevecoCangJieNavigationPolicyTest : BasePlatformTestCase() {
    override fun getTestDataPath(): String = "src/test/testData"

    fun `test navigation policy is registered as application service`() {
        val policy = ApplicationManager.getApplication().getService(CangJieDeclarationNavigationPolicy::class.java)
        assertNotNull(policy, "导航策略应作为 applicationService 注册")
    }

    fun `test source declaration navigation returns itself`() {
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
        val function = PsiTreeUtil.findChildOfType(myFixture.file, CjFunction::class.java)
        assertNotNull(function, "应解析出函数声明")

        val policy = ApplicationManager.getApplication().getService(CangJieDeclarationNavigationPolicy::class.java)

        val navigation = policy.getNavigationElement(function!!)
        assertEquals(function, navigation, "源码声明的导航目标应为其自身")

        val original = policy.getOriginalElement(function)
        assertEquals(function, original, "源码声明的原始元素应为其自身")
    }
}