package org.cangnova.cangjie.deveco.runtime

import com.intellij.openapi.project.DumbService
import com.intellij.openapi.project.Project
import com.intellij.psi.search.FilenameIndex
import com.intellij.psi.search.GlobalSearchScope

/**
 * DevEco Cangjie 插件运行时能力项。
 *
 * 每项声明本插件自注册所需的描述文件与核心类，工具窗口据此确认插件包是否携带了对应功能。
 * 不再校验任何官方（com.huawei.*）Cangjie 运行时。
 */
data class DevEcoRuntimeCapability(
    /** 面向用户展示的能力名称。 */
    val name: String,
    /** 注册该能力所需的插件描述文件路径。 */
    val descriptorPath: String,
    /** 证明能力可用所需加载成功的核心类名。 */
    val requiredClasses: List<String>,
)

/**
 * 当前插件运行时与鸿蒙项目识别结果。
 */
data class DevEcoRuntimeSnapshot(
    /** 本插件自身运行时能力检查结果。 */
    val capabilities: List<DevEcoRuntimeCapabilityStatus>,
    /** 当前项目中的鸿蒙/仓颉项目标记检查结果。 */
    val projectMarkers: List<DevEcoProjectMarkerStatus>,
    /** 当前项目是否处于 IntelliJ dumb/indexing 阶段。 */
    val indexing: Boolean,
) {
    /** 所有运行时能力是否均可用。 */
    val allCapabilitiesAvailable: Boolean
        get() = capabilities.all(DevEcoRuntimeCapabilityStatus::available)

    /** 本插件运行时是否已满足基础使用条件。 */
    val runtimeReady: Boolean
        get() = allCapabilitiesAvailable

    /** 当前项目是否检测到鸿蒙/仓颉项目标记。 */
    val harmonyProjectDetected: Boolean
        get() = projectMarkers.any(DevEcoProjectMarkerStatus::present)
}

/**
 * 单项运行时能力的检查结果。
 */
data class DevEcoRuntimeCapabilityStatus(
    /** 被检查的运行时能力定义。 */
    val capability: DevEcoRuntimeCapability,
    /** 能力描述文件是否可从插件 classpath 读取。 */
    val descriptorAvailable: Boolean,
    /** 未能加载的核心类名列表。 */
    val missingClasses: List<String>,
) {
    /** 描述文件存在且没有缺失类时能力可用。 */
    val available: Boolean
        get() = descriptorAvailable && missingClasses.isEmpty()
}

/**
 * 单个项目标记文件的检测结果。
 */
data class DevEcoProjectMarkerStatus(
    /** 项目标记文件名。 */
    val fileName: String,
    /** 当前项目中是否存在该标记文件。 */
    val present: Boolean,
)

/**
 * DevEco / OpenHarmony 项目识别标记。
 */
object DevEcoProjectMarkers {
    /** 用于识别 DevEco/OpenHarmony 项目的标记文件名集合。 */
    val fileNames: List<String> = listOf(
        "build-profile.json5",
        "module.json5",
        "oh-package.json5",
        "hvigorfile.ts",
        "cjpm.toml",
    )
}

/**
 * 本插件自注册运行时能力表。
 *
 * 描述文件为本次重构建立的自注册聚合 XML，核心类为本插件已实现且可加载的入口。
 * 后续语义链路、工程同步、构建调试等能力就绪后据此扩展。
 */
object DevEcoRuntimeCapabilities {
    /** 本插件需要自证可用的运行时能力集合。 */
    val all: List<DevEcoRuntimeCapability> = listOf(
        DevEcoRuntimeCapability(
            name = "DevEco 宿主集成壳",
            descriptorPath = "META-INF/deveco-all.xml",
            requiredClasses = listOf(
                "org.cangnova.cangjie.deveco.ui.CangjieDevEcoToolWindowFactory",
                "org.cangnova.cangjie.deveco.bridge.DevEcoBridgeMarker",
            ),
        ),
    )
}

/**
 * 汇总当前项目中的 DevEco Cangjie 插件运行时状态。
 */
class DevEcoRuntimeStatus(project: Project) {
    /** IntelliJ dumb service，用于避免索引期间查询文件索引。 */
    private val dumbService = DumbService.getInstance(project)
    /** 当前项目搜索范围。 */
    private val projectScope = GlobalSearchScope.projectScope(project)
    /** 当前插件 classloader，用于确认本插件核心类可加载。 */
    private val classLoader = javaClass.classLoader

    /**
     * 生成当前 DevEco Cangjie 插件运行时快照。
     */
    fun snapshot(): DevEcoRuntimeSnapshot {
        val indexing = dumbService.isDumb
        return DevEcoRuntimeSnapshot(
            capabilities = DevEcoRuntimeCapabilities.all.map(::capabilityStatus),
            projectMarkers = DevEcoProjectMarkers.fileNames.map { marker ->
                DevEcoProjectMarkerStatus(
                    fileName = marker,
                    present = !indexing && FilenameIndex.getVirtualFilesByName(marker, projectScope).isNotEmpty(),
                )
            },
            indexing = indexing,
        )
    }

    /**
     * 检查单个运行时能力的描述文件和类加载状态。
     */
    private fun capabilityStatus(capability: DevEcoRuntimeCapability): DevEcoRuntimeCapabilityStatus {
        val descriptorAvailable = classLoader.getResource(capability.descriptorPath) != null
        val missingClasses = capability.requiredClasses.filterNot(::isClassAvailable)
        return DevEcoRuntimeCapabilityStatus(
            capability = capability,
            descriptorAvailable = descriptorAvailable,
            missingClasses = missingClasses,
        )
    }

    /**
     * 判断指定类是否可由当前插件 classloader 加载。
     */
    private fun isClassAvailable(className: String): Boolean =
        runCatching { Class.forName(className, false, classLoader) }.isSuccess
}