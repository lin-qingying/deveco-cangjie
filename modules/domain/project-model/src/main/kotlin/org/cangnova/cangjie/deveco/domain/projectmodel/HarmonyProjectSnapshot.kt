package org.cangnova.cangjie.deveco.domain.projectmodel

/**
 * 扫描整个鸿蒙工程得到的模型（区别于 [HarmonyProjectModel]：后者是单文件解析结果）。
 */

/** 模块级 build-profile.json5（apiType / targets / entryModules；buildOption 暂不建模）。 */
data class HarmonyModuleBuildProfile(
    val apiType: String? = null,
    val targets: List<HarmonyTarget> = emptyList(),
    val entryModules: List<String> = emptyList(),
)

/** oh-package 中指向本地路径（`file:`）的依赖。 */
data class HarmonyLocalDependency(
    /** 依赖键（oh-package `dependencies` 的 key）。 */
    val name: String,
    /** 原始声明，如 `file:../common`。 */
    val spec: String,
    /** 相对工程根归一化后的目标路径；无法归一化时为 null。 */
    val targetRelativePath: String?,
    /** 目标目录命中工程内已知模块时的模块名；否则为 null（如指向 `.har` 文件）。 */
    val targetModuleName: String?,
)

/** 扫描得到的单个模块。 */
data class HarmonyScannedModule(
    /** 模块名（优先取工程 build-profile 中的 name，其次 module.json5，最后目录名）。 */
    val name: String,
    /** 相对工程根的模块目录（posix 分隔）。 */
    val relativePath: String,
    /** module.json5 的 `module.type`（entry / feature / har ...）。 */
    val type: String?,
    val buildProfile: HarmonyModuleBuildProfile = HarmonyModuleBuildProfile(),
    val ohPackage: HarmonyOhPackage = HarmonyOhPackage(),
    /** `file:` 本地依赖。 */
    val localDependencies: List<HarmonyLocalDependency> = emptyList(),
)

/** 整个工程的扫描快照。 */
data class HarmonyProjectSnapshot(
    /** 工程根绝对路径。 */
    val projectRoot: String,
    val app: HarmonyAppModel = HarmonyAppModel(),
    val modules: List<HarmonyScannedModule> = emptyList(),
    /** 扫描过程中发现的问题（缺失文件、路径不可解析、依赖不可匹配等）。 */
    val issues: List<String> = emptyList(),
) {
    fun module(name: String): HarmonyScannedModule? = modules.firstOrNull { it.name == name }

    /** 模块间本地依赖边：from 模块名 → to 模块名（用于建立 Analysis 模块依赖关系）。 */
    val localDependencyEdges: List<Pair<String, String>>
        get() = modules.flatMap { module ->
            module.localDependencies.mapNotNull { dep -> dep.targetModuleName?.let { module.name to it } }
        }
}
