package org.cangnova.cangjie.deveco.bridge.hvigor

import com.intellij.execution.filters.Filter
import com.intellij.execution.filters.OpenFileHyperlinkInfo
import com.intellij.openapi.application.ReadAction
import com.intellij.openapi.project.DumbAware
import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.LocalFileSystem
import com.intellij.openapi.vfs.VirtualFile

/**
 * hvigor 构建控制台输出过滤：把仓颉编译诊断行解析为「文件 + 行号」跳转。
 *
 * 匹配 hvigor 的 Error Detail 形态（与宿主 hvigor-support 的过滤器一致）：
 * ```
 * [Error Detail] ==> /path/to/File.cj:12:5:
 * ```
 * 命中且文件可定位时给出文件超链接；文件不可定位时仅高亮、不产生跳转。
 *
 * 仅使用 IntelliJ Platform 公共 API（`com.intellij.execution.filters.*`），不依赖官方插件类。
 * 注：此处不用 `AbstractFileHyperlinkFilter`——它位于 IDE 产品 jar（`app.jar`），不在平台 API 编译类路径上。
 */
class DevEcoCangjieBuildOutputFilter(private val project: Project) : Filter, DumbAware {
    override fun applyFilter(line: String, entireLength: Int): Filter.Result? {
        val match = DIAGNOSTIC_LINE.find(line) ?: return null
        val path = match.groupValues[1]
        val lineNumber = match.groupValues[2].toIntOrNull() ?: return null

        val lineStart = entireLength - line.length
        val highlightStart = lineStart + match.range.first
        val highlightEnd = lineStart + match.range.last + 1

        val virtualFile = findFile(path)
            ?: return Filter.Result(highlightStart, highlightEnd, null)

        return Filter.Result(highlightStart, highlightEnd, OpenFileHyperlinkInfo(project, virtualFile, lineNumber - 1))
    }

    private fun findFile(path: String): VirtualFile? =
        try {
            ReadAction.computeCancellable<VirtualFile?, RuntimeException> {
                LocalFileSystem.getInstance().findFileByPath(path.replace('\\', '/'))
            }
        } catch (_: ReadAction.CannotReadException) {
            null
        }

    private companion object {
        private val DIAGNOSTIC_LINE =
            Regex("""^\s*(?:\[Error Detail])?\s*==>\s*(.+?):(\d+)(?::(\d+))?:?\s*$""")
    }
}
