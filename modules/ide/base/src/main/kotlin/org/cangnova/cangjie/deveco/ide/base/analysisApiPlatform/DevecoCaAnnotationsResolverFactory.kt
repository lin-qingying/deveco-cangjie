@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.analysisApiPlatform

import com.intellij.psi.search.GlobalSearchScope
import org.cangnova.cangjie.analysis.api.platform.declarations.CangJieAnnotationsResolver
import org.cangnova.cangjie.analysis.api.platform.declarations.CangJieAnnotationsResolverFactory
import org.cangnova.cangjie.name.ClassId
import org.cangnova.cangjie.psi.CjAnnotated

/**
 * DevEco 平台默认注解解析器工厂。
 *
 * 尚未引入 Compiler Plugins 声明时，空解析器是正确语义：不伪造任何插件注解事实，
 * 仅保证 low-level session 构造链完整。
 */
class DevecoCaAnnotationsResolverFactory : CangJieAnnotationsResolverFactory {
    override fun createAnnotationResolver(searchScope: GlobalSearchScope): CangJieAnnotationsResolver =
        DevecoEmptyAnnotationsResolver
}

private object DevecoEmptyAnnotationsResolver : CangJieAnnotationsResolver {
    override fun declarationsByAnnotation(annotationClassId: ClassId): Set<CjAnnotated> = emptySet()

    override fun annotationsOnDeclaration(declaration: CjAnnotated): Set<ClassId> = emptySet()
}