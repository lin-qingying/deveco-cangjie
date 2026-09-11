package org.cangnova.cangjie.toolchain

import java.io.File

/**
 * hvigor 构建需要注入的环境变量（对齐 DevEco 触发构建时的环境）。
 *
 * `PATH` 为「前置项 + 原有 PATH」，避免覆盖调用方环境。
 */
data class HvigorBuildEnvironment(
    val variables: Map<String, String>,
    /** 计算过程中发现的缺口（如既无工程 SDK 也无安装 SDK）。 */
    val issues: List<String> = emptyList(),
) {
    val isUsable: Boolean get() = variables.containsKey(HvigorEnvironmentResolver.DEVECO_SDK_HOME) &&
        variables.containsKey(HvigorEnvironmentResolver.NODE_HOME)
}

/**
 * 组合「DevEco 安装布局」与「工程工具链配置」，得到 hvigor 构建环境。
 *
 * 取值优先级：工程级配置（`local.properties`）> DevEco 安装目录。
 * 纯计算，不落盘、不依赖 IDE，可独立单测；
 * 宿主的 `com.huawei.deveco.hvigor` extendEnvProvider 由 deveco-bridge 调用本类。
 */
object HvigorEnvironmentResolver {
    const val DEVECO_SDK_HOME = "DEVECO_SDK_HOME"
    const val NODE_HOME = "NODE_HOME"
    const val OHPM_HOME = "OHPM_HOME"
    const val HVIGOR_HOME = "HVIGOR_HOME"
    const val JAVA_HOME = "JAVA_HOME"
    const val PATH = "PATH"

    fun resolve(
        layout: DevEcoInstallLayout?,
        project: HarmonyProjectToolchainConfig?,
        baseEnv: Map<String, String> = emptyMap(),
        pathSeparator: String = File.pathSeparator,
    ): HvigorBuildEnvironment {
        val issues = mutableListOf<String>()

        val sdkHome = project?.sdkDir ?: project?.hwsdkDir ?: layout?.defaultSdk
        val nodeHome = project?.nodejsDir ?: layout?.nodeHome
        val ohpmHome = layout?.ohpmHome
        val hvigorHome = layout?.hvigorHome
        val javaHome = layout?.jbrHome

        if (sdkHome == null) issues += "无法定位 DevEco SDK（local.properties 无 sdk.dir，且未提供 DevEco 安装目录）"
        if (nodeHome == null) issues += "无法定位 node（local.properties 无 nodejs.dir，且未提供 DevEco 安装目录）"
        if (hvigorHome == null) issues += "无法定位 hvigor（DevEco 安装目录缺少 tools/hvigor）"

        val variables = LinkedHashMap<String, String>()
        sdkHome?.let { variables[DEVECO_SDK_HOME] = it.path }
        nodeHome?.let { variables[NODE_HOME] = it.path }
        ohpmHome?.let { variables[OHPM_HOME] = it.path }
        hvigorHome?.let { variables[HVIGOR_HOME] = it.path }
        javaHome?.let { variables[JAVA_HOME] = it.path }

        val pathEntries = buildList {
            nodeHome?.let { add(it.path) }
            ohpmHome?.let { add(File(it, "bin").path) }
            hvigorHome?.let { add(File(it, "bin").path) }
        }
        if (pathEntries.isNotEmpty()) {
            val existing = baseEnv[PATH]?.takeIf { it.isNotBlank() }
            variables[PATH] = (pathEntries + listOfNotNull(existing)).joinToString(pathSeparator)
        }

        return HvigorBuildEnvironment(variables = variables, issues = issues.toList())
    }
}
