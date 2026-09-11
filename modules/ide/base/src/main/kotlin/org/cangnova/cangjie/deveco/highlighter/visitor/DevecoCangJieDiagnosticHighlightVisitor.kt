package org.cangnova.cangjie.deveco.highlighter.visitor

import com.intellij.codeInsight.daemon.impl.HighlightInfo
import com.intellij.codeInsight.daemon.impl.HighlightInfoType
import com.intellij.codeInsight.daemon.impl.HighlightRangeExtension
import com.intellij.codeInsight.daemon.impl.HighlightVisitor
import com.intellij.codeInsight.daemon.impl.analysis.HighlightInfoHolder
import com.intellij.codeInsight.daemon.impl.analysis.HighlightingLevelManager
import com.intellij.lang.injection.InjectedLanguageManager
import com.intellij.openapi.util.TextRange
import com.intellij.psi.PsiElement
import com.intellij.psi.PsiFile
import com.intellij.xml.util.XmlStringUtil
import org.cangnova.cangjie.analysis.api.analyze
import org.cangnova.cangjie.analysis.api.components.CaDiagnosticCheckerFilter
import org.cangnova.cangjie.analysis.api.diagnostics.CaDiagnostic
import org.cangnova.cangjie.analysis.api.diagnostics.CaDiagnosticWithPsi
import org.cangnova.cangjie.analysis.api.diagnostics.CaSeverity
import org.cangnova.cangjie.analysis.api.diagnostics.getDefaultMessageWithFactoryName
import org.cangnova.cangjie.psi.CjFile

/**
 * DevEco 平台的诊断高亮 visitor。
 *
 * 在 analyze 块内收集文件级诊断（`collectDiagnostics`），按 PSI 元素分组，
 * visit 时逐个吐出 [HighlightInfo]，把上游 checkers 的诊断投影为编辑器波浪线。
 * 与 intellij-ide 的 `CangJieDiagnosticHighlightVisitor` 同构，暂不含 quick-fix 接线。
 */
internal class DevecoCangJieDiagnosticHighlightVisitor : HighlightVisitor, HighlightRangeExtension {
    /** 诊断按 PSI 元素分组，visit 时按元素顺序逐个吐出，避免整文件闪烁。 */
    private var diagnosticsMap: Map<PsiElement, List<HighlightInfo.Builder>> = emptyMap()
    private var holder: HighlightInfoHolder? = null

    override fun suitableForFile(file: PsiFile): Boolean = shouldHighlightDiagnostics(file)

    override fun visit(element: PsiElement) {
        val builders = diagnosticsMap[element] ?: return
        for (builder in builders) {
            val info = builder.create() ?: continue
            holder!!.add(info)
        }
    }

    override fun analyze(
        file: PsiFile,
        updateWholeFile: Boolean,
        holder: HighlightInfoHolder,
        action: Runnable,
    ): Boolean {
        this.holder = holder
        try {
            val contextFile = holder.contextFile as? CjFile
                ?: error("${CjFile::class.simpleName} files expected but got ${holder.contextFile::class.simpleName}")
            diagnosticsMap = analyzeFile(contextFile)
            action.run()
        } finally {
            // visitor 是 project 级扩展，不能跨文件泄漏诊断映射/editor。
            this.diagnosticsMap = emptyMap()
            this.holder = null
        }
        return true
    }

    private fun analyzeFile(file: CjFile): Map<PsiElement, List<HighlightInfo.Builder>> = analyze(file) {
        val diagnostics = file.collectDiagnostics(CaDiagnosticCheckerFilter.ONLY_COMMON_CHECKERS)
        val destination = LinkedHashMap<PsiElement, List<HighlightInfo.Builder>>()
        for (diagnostic in diagnostics) {
            val psi = diagnostic.psi
            for (range in diagnostic.effectiveRanges()) {
                destination.compute(psi) { _, old ->
                    val builder = createHighlightInfo(diagnostic, range)
                    if (old == null) listOf(builder) else old + builder
                }
            }
        }
        destination
    }

    override fun clone(): HighlightVisitor = DevecoCangJieDiagnosticHighlightVisitor()

    override fun isForceHighlightParents(file: PsiFile): Boolean = file is CjFile

    private fun CaDiagnosticWithPsi<*>.effectiveRanges(): List<TextRange> {
        val explicitRanges = textRanges.filterNot(TextRange::isEmpty)
        if (explicitRanges.isNotEmpty()) return explicitRanges
        val fallbackRange = psi.textRange
        return if (fallbackRange == null || fallbackRange.isEmpty) {
            listOf(TextRange.EMPTY_RANGE)
        } else {
            listOf(fallbackRange)
        }
    }

    private fun createHighlightInfo(
        diagnostic: CaDiagnosticWithPsi<*>,
        range: TextRange,
    ): HighlightInfo.Builder {
        val message = diagnostic.defaultMessage
        val htmlMessage = XmlStringUtil.wrapInHtml(XmlStringUtil.escapeString(message).replace("\n", "<br>"))
        return HighlightInfo.newHighlightInfo(getHighlightInfoType(diagnostic))
            .range(range)
            .description(message)
            .escapedToolTip(htmlMessage)
    }

    private fun getHighlightInfoType(diagnostic: CaDiagnostic): HighlightInfoType = when {
        diagnostic.isUnresolvedDiagnostic() -> HighlightInfoType.WRONG_REF
        diagnostic.isDeprecatedDiagnostic() -> HighlightInfoType.DEPRECATED
        diagnostic.isUnusedElementDiagnostic() -> HighlightInfoType.UNUSED_SYMBOL
        else -> when (diagnostic.severity) {
            CaSeverity.ERROR -> HighlightInfoType.ERROR
            CaSeverity.WARNING -> HighlightInfoType.WARNING
            CaSeverity.INFO -> HighlightInfoType.INFORMATION
        }
    }

    private fun CaDiagnostic.isUnresolvedDiagnostic(): Boolean {
        val factory = factoryName.uppercase()
        return factory.contains("UNRESOLVED") || factory.contains("INVISIBLE_REFERENCE") || factory.contains("MISSING_STDLIB")
    }

    private fun CaDiagnostic.isDeprecatedDiagnostic(): Boolean =
        factoryName.uppercase().contains("DEPRECATION")

    private fun CaDiagnostic.isUnusedElementDiagnostic(): Boolean {
        val factory = factoryName.uppercase()
        return factory.contains("USELESS") || factory.contains("UNUSED")
    }

    companion object {
        fun shouldHighlightDiagnostics(file: PsiFile): Boolean {
            if (file !is CjFile || file.isCompiled) return false

            val viewProvider = file.viewProvider
            val isInjection = InjectedLanguageManager.getInstance(file.project).isInjectedViewProvider(viewProvider)
            if (isInjection) {
                // 不处理注入代码诊断
                return false
            }

            val highlightingManager = HighlightingLevelManager.getInstance(file.project)
            return highlightingManager.shouldHighlight(file) && !highlightingManager.runEssentialHighlightingOnly(file)
        }
    }
}