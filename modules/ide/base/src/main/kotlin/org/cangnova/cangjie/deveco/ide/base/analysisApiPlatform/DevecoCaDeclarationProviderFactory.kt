@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.analysisApiPlatform

import com.intellij.openapi.project.Project
import com.intellij.psi.search.GlobalSearchScope
import org.cangnova.cangjie.analysis.api.platform.CaDeserializedDeclarationsOrigin
import org.cangnova.cangjie.analysis.api.platform.CaPlatformSettings
import org.cangnova.cangjie.analysis.api.platform.declarations.CangJieCompositeDeclarationProvider
import org.cangnova.cangjie.analysis.api.platform.declarations.CangJieDeclarationProvider
import org.cangnova.cangjie.analysis.api.platform.declarations.CangJieDeclarationProviderFactory
import org.cangnova.cangjie.analysis.api.platform.declarations.CangJieDeclarationProviderMerger
import org.cangnova.cangjie.analysis.api.platform.declarations.CangJieEmptyDeclarationProvider
import org.cangnova.cangjie.analysis.api.platform.declarations.CangJieFileBasedDeclarationProvider
import org.cangnova.cangjie.analysis.api.projectStructure.CaModule

/**
 * DevEco 平台的主声明 provider 工厂。
 *
 * 工厂只基于作用域构造 provider；库 stub 声明是否并入由平台设置（STUBS）决定，
 * 保证 source → .cjo / stdlib 的引用绑定可建立。
 */
class DevecoCaDeclarationProviderFactory(
    private val project: Project,
) : CangJieDeclarationProviderFactory {
    override fun createDeclarationProvider(
        scope: GlobalSearchScope,
        contextualModule: CaModule?,
    ): CangJieDeclarationProvider {
        val includeCompiledFiles =
            CaPlatformSettings.getInstance(project).deserializedDeclarationsOrigin ==
                CaDeserializedDeclarationsOrigin.STUBS
        val files = DevecoCaScopeCangJieFileCollector(project).collect(scope, includeCompiledFiles)
        if (files.isEmpty()) return CangJieEmptyDeclarationProvider

        return CangJieCompositeDeclarationProvider.create(files.map(::CangJieFileBasedDeclarationProvider))
    }
}

/**
 * DevEco 平台的声明 provider merger。
 */
class DevecoCaDeclarationProviderMerger : CangJieDeclarationProviderMerger {
    override fun merge(providers: List<CangJieDeclarationProvider>): CangJieDeclarationProvider =
        CangJieCompositeDeclarationProvider.create(providers)
}