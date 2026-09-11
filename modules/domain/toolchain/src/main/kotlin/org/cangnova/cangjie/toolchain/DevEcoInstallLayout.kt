package org.cangnova.cangjie.toolchain

import java.io.File

/**
 * DevEco Studio 安装目录内的工具链布局探测。
 *
 * 目录约定以 DevEco 6.1（本机实测）为准：
 * ```
 * <home>/sdk/default/{openharmony,hms}
 * <home>/tools/{node,hvigor,ohpm,llvm,profiler,...}
 * <home>/jbr
 * ```
 * 探测只做"存在性 + 是否为目录"判断，不假设版本号；缺失项记入 [issues]，不抛异常。
 *
 * 纯文件系统实现，不依赖 IDE，可独立单测。
 */
data class DevEcoInstallLayout(
    val home: File,
    /** `<home>/sdk`。 */
    val sdkRoot: File?,
    /** `<home>/sdk/default`（hvigor 的 DEVECO_SDK_HOME 通常指向此层或 `sdk`）。 */
    val defaultSdk: File?,
    /** `<home>/sdk/default/openharmony`。 */
    val openHarmonySdk: File?,
    /** `<home>/sdk/default/hms`。 */
    val hmsSdk: File?,
    /** `<home>/tools/node`。 */
    val nodeHome: File?,
    /** `<home>/tools/hvigor`。 */
    val hvigorHome: File?,
    /** `<home>/tools/ohpm`。 */
    val ohpmHome: File?,
    /** `<home>/jbr`（bundled JetBrains Runtime）。 */
    val jbrHome: File?,
    /** 探测过程中缺失的关键项（诊断用）。 */
    val issues: List<String> = emptyList(),
) {
    /** 是否具备最基础的构建能力（SDK + node + hvigor）。 */
    val isUsable: Boolean
        get() = defaultSdk != null && nodeHome != null && hvigorHome != null

    companion object {
        /** 探测给定 DevEco 安装目录；目录不存在时返回带 issue 的空布局。 */
        fun probe(home: File): DevEcoInstallLayout {
            if (!home.isDirectory) {
                return empty(home, "DevEco 安装目录不存在：${home.path}")
            }

            val issues = mutableListOf<String>()
            val sdkRoot = home.dir("sdk")
            val defaultSdk = home.dir("sdk", "default")
            val openHarmonySdk = home.dir("sdk", "default", "openharmony")
            val hmsSdk = home.dir("sdk", "default", "hms")
            val nodeHome = home.dir("tools", "node")
            val hvigorHome = home.dir("tools", "hvigor")
            val ohpmHome = home.dir("tools", "ohpm")
            val jbrHome = home.dir("jbr")

            if (defaultSdk == null) issues += "缺少 sdk/default"
            if (nodeHome == null) issues += "缺少 tools/node"
            if (hvigorHome == null) issues += "缺少 tools/hvigor"

            return DevEcoInstallLayout(
                home = home,
                sdkRoot = sdkRoot,
                defaultSdk = defaultSdk,
                openHarmonySdk = openHarmonySdk,
                hmsSdk = hmsSdk,
                nodeHome = nodeHome,
                hvigorHome = hvigorHome,
                ohpmHome = ohpmHome,
                jbrHome = jbrHome,
                issues = issues.toList(),
            )
        }

        private fun empty(home: File, issue: String) = DevEcoInstallLayout(
            home = home,
            sdkRoot = null,
            defaultSdk = null,
            openHarmonySdk = null,
            hmsSdk = null,
            nodeHome = null,
            hvigorHome = null,
            ohpmHome = null,
            jbrHome = null,
            issues = listOf(issue),
        )

        private fun File.dir(vararg segments: String): File? =
            File(this, segments.joinToString(File.separator)).takeIf { it.isDirectory }
    }
}
