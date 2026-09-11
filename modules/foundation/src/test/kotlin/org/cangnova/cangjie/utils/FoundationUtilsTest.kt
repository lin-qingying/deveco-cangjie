package org.cangnova.cangjie.utils

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertTrue

/**
 * 移植自 intellij-ide `modules/foundation` 的核心工具冒烟测试。
 */
class FoundationUtilsTest {
    @Test
    fun `collapseSpaces folds consecutive whitespace into single space`() {
        assertEquals("hello world test", "hello    world\n\ttest".collapseSpaces())
        assertEquals("", "".collapseSpaces())
        assertEquals("abc", "  abc  ".collapseSpaces().trim())
    }

    @Test
    fun `join concatenates with separator`() {
        assertEquals("1, 2, 3", join(listOf(1, 2, 3), ", "))
        assertEquals("", join(emptyList(), ", "))
    }

    @Test
    fun `substringWithContext marks begin and end`() {
        val text = "line1\nline2\nline3\nline4"
        val snippet = text.substringWithContext(6, 11, 5)

        assertTrue(snippet.contains("<~BEGIN~>"), snippet)
        assertTrue(snippet.contains("<~END~>"), snippet)
        assertTrue(snippet.contains("line2"), snippet)
    }

    @Test
    fun `cangjie message bundle resources are packaged`() {
        assertNotNull(
            javaClass.getResourceAsStream("/messages/CangJieBundle.properties"),
            "CangJieBundle.properties 应随模块打包",
        )
    }
}
