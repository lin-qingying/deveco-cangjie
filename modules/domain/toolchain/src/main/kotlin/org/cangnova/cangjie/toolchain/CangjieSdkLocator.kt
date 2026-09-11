package org.cangnova.cangjie.toolchain

import java.io.File

/**
 * 仓颉 SDK 定位（best-effort，纯函数，可单测）。
 *
 * 优先级：
 * 1. `DEVECO_CANGJIE_SDK_PATH`（宿主/构建注入的显式覆盖）；
 * 2. `CANGJIE_HOME`（仓颉工具链环境变量）；
 * 3. DevEco 安装目录下的候选相对路径（不同 DevEco 版本放置位置不同，故做候选探测）。
 *
 * 命中判定仅要求「存在且为目录」，不假设内部结构（仓颉 SDK 版本差异较大）。
 */
object CangjieSdkLocator {
    const val DEVECO_CANGJIE_SDK_PATH = "DEVECO_CANGJIE_SDK_PATH"
    const val CANGJIE_HOME = "CANGJIE_HOME"

    /** DevEco 安装目录下的候选相对位置（按优先级）。 */
    val INSTALL_RELATIVE_CANDIDATES = listOf(
        "sdk/default/cangjie",
        "cangjie",
        "tools/cangjie",
    )

    fun locate(env: Map<String, String>, layout: DevEcoInstallLayout? = null): File? =
        env[DEVECO_CANGJIE_SDK_PATH].existingDir()
            ?: env[CANGJIE_HOME].existingDir()
            ?: layout?.let { home ->
                INSTALL_RELATIVE_CANDIDATES
                    .map { File(home.home, it) }
                    .firstOrNull { it.isDirectory }
            }

    private fun String?.existingDir(): File? =
        this?.trim()?.takeIf { it.isNotEmpty() }?.let(::File)?.takeIf { it.isDirectory }
}
