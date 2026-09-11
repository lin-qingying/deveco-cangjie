package org.cangnova.cangjie.deveco.domain.projectmodel

/**
 * 鸿蒙工程模型（对齐 DevEco 工程配置结构，字段取最小解析集）。
 */

/** build-profile.json5 的 app 段。 */
data class HarmonyAppModel(
    /** 签名配置列表（仅保留存在性）。 */
    val signingConfigs: List<SigningConfigModel> = emptyList(),
    /** product 配置列表（SDK 版本等）。 */
    val products: List<ProductModel> = emptyList(),
)

data class SigningConfigModel(val name: String? = null)

data class ProductModel(
    val name: String? = null,
    val compatibleSdkVersion: String? = null,
)

/** build-profile.json5 的 module 段。 */
data class HarmonyModuleDescriptor(
    val name: String? = null,
    val srcPath: String? = null,
    val targets: List<HarmonyTarget> = emptyList(),
)

data class HarmonyTarget(
    val name: String? = null,
    val applyToProducts: List<String> = emptyList(),
)

/** module.json5 的摘要（类型/能力入口）。 */
data class HarmonyModuleJson(
    val module: ModuleEntry? = null,
) {
    data class ModuleEntry(
        val name: String? = null,
        val type: String? = null,
        val deviceTypes: List<String> = emptyList(),
    )
}

/** oh-package.json5 / oh-package.json 的依赖声明。 */
data class HarmonyOhPackage(
    val name: String? = null,
    val version: String? = null,
    val dependencies: Map<String, String> = emptyMap(),
)

/** 一个鸿蒙工程的整体模型。 */
data class HarmonyProjectModel(
    val app: HarmonyAppModel = HarmonyAppModel(),
    val modules: List<HarmonyModuleDescriptor> = emptyList(),
    val ohPackage: HarmonyOhPackage = HarmonyOhPackage(),
)