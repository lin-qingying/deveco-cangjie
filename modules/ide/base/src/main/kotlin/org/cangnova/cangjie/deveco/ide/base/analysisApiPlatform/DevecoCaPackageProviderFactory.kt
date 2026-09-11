@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.analysisApiPlatform

import com.intellij.openapi.project.Project
import com.intellij.psi.search.GlobalSearchScope
import org.cangnova.cangjie.analysis.api.platform.packages.CangJieCompositePackageProvider
import org.cangnova.cangjie.analysis.api.platform.packages.CangJieEmptyPackageProvider
import org.cangnova.cangjie.analysis.api.platform.packages.CangJiePackageProvider
import org.cangnova.cangjie.analysis.api.platform.packages.CangJiePackageProviderFactory
import org.cangnova.cangjie.analysis.api.platform.packages.CangJiePackageProviderMerger
import org.cangnova.cangjie.analysis.api.platform.projectStructure.CaModuleProvider
import org.cangnova.cangjie.name.FqName
import org.cangnova.cangjie.name.Name
import org.cangnova.cangjie.psi.CjFile

/**
 * DevEco 平台的包 provider 工厂。
 *
 * 收集工程内源码文件的包名并构造包存在性查询；compiled（cjo/stub）包名读取
 * 依赖 CaDecompiledBinaryIndex，待工程同步阶段接入后补充。
 */
class DevecoCaPackageProviderFactory(
    private val project: Project,
) : CangJiePackageProviderFactory {
    private val moduleProvider = CaModuleProvider.getInstance(project)

    override fun createPackageProvider(searchScope: GlobalSearchScope): CangJiePackageProvider {
        val sourcePackageNames = moduleProvider.allSourceFiles
            .filter { searchScope.contains(it.virtualFile) }
            .mapNotNull { (it as? CjFile)?.packageFqName }
            .toSet()
        if (sourcePackageNames.isEmpty()) return CangJieEmptyPackageProvider

        return DevecoCaScopePackageProvider(sourcePackageNames)
    }
}

/**
 * DevEco 平台的包 provider merger。
 */
class DevecoCaPackageProviderMerger : CangJiePackageProviderMerger {
    override fun merge(providers: List<CangJiePackageProvider>): CangJiePackageProvider =
        CangJieCompositePackageProvider.create(providers)
}

/**
 * 基于内存包名集合的包 provider。
 *
 * 记录所有包名及其全部父前缀，保证 doesPackageExist 对任意中间包成立。
 */
private class DevecoCaScopePackageProvider(
    packageNames: Set<FqName>,
) : CangJiePackageProvider {
    private val subpackageNames: Map<FqName, Set<Name>> = packageNames
        .flatMap { fqName -> fqName.allParentsInclusive() }
        .groupingBy { it }
        .aggregate { _: FqName, accumulator: Set<Name>?, element: FqName, _: Boolean ->
            accumulator.orEmpty() + element.shortName()
        }

    override fun doesPackageExist(fqName: FqName): Boolean =
        fqName.isRoot || subpackageNames.containsKey(fqName)

    override fun getSubpackageNames(packageFqName: FqName): Set<Name> =
        subpackageNames[packageFqName].orEmpty()
}

/** 返回包名自身及其所有父前缀（含 root）。 */
private fun FqName.allParentsInclusive(): List<FqName> {
    val result = ArrayList<FqName>()
    var current: FqName? = this
    while (current != null && !current.isRoot) {
        result += current
        current = current.parent().takeIf { !current.isSingleSegment() }
    }
    result += FqName.ROOT
    return result
}