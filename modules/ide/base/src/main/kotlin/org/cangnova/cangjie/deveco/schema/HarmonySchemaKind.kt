package org.cangnova.cangjie.deveco.schema

import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VirtualFile

private const val BUILD_PROFILE_FILE = "build-profile.json5"
private val OH_PACKAGE_FILES = setOf("oh-package.json5", "oh-package.json")

/**
 * 鸿蒙工程 JSON5 配置文件 → 自实现 JSON Schema 的映射。
 *
 * DevEco 工程的三类配置文件使用 JSON5 方言，字段由宿主（ArkTS / ACE）与仓颉共用，
 * 但校验规则并不由仓颉编译器提供，因此由本插件自实现并随插件分发：
 * - [PROJECT_BUILD_PROFILE]：工程根 `build-profile.json5`（app / modules / signingConfigs）；
 * - [MODULE_BUILD_PROFILE]：模块目录下的 `build-profile.json5`（apiType / buildOption / targets）；
 * - [MODULE_CONFIG]：模块 `module.json5`；
 * - [OH_PACKAGE]：`oh-package.json5` / `oh-package.json`。
 *
 * 工程根与模块目录下的 `build-profile.json5` 同名，用"是否位于工程根"区分。
 * 判定逻辑集中在纯函数 [accepts]，不依赖 IDE 运行时，便于单测。
 */
enum class HarmonySchemaKind(
    /** schema 稳定标识（对应 `JsonSchemaFileProvider.getName`）。 */
    val schemaId: String,
    /** 面向用户的展示名。 */
    val presentableName: String,
    /** 随插件打包的 schema 资源路径（classpath 绝对路径）。 */
    val resourcePath: String,
    /** 该 schema 认领的文件名。 */
    private val fileNames: Set<String>,
) {
    PROJECT_BUILD_PROFILE(
        schemaId = "harmony-project-build-profile",
        presentableName = "HarmonyOS 工程配置 (build-profile.json5)",
        resourcePath = "/schema/harmony-build-profile-project.schema.json",
        fileNames = setOf(BUILD_PROFILE_FILE),
    ),

    MODULE_BUILD_PROFILE(
        schemaId = "harmony-module-build-profile",
        presentableName = "HarmonyOS 模块配置 (build-profile.json5)",
        resourcePath = "/schema/harmony-build-profile-module.schema.json",
        fileNames = setOf(BUILD_PROFILE_FILE),
    ),

    MODULE_CONFIG(
        schemaId = "harmony-module-config",
        presentableName = "HarmonyOS 模块描述 (module.json5)",
        resourcePath = "/schema/harmony-module.schema.json",
        fileNames = setOf("module.json5"),
    ),

    OH_PACKAGE(
        schemaId = "harmony-oh-package",
        presentableName = "HarmonyOS 包描述 (oh-package.json5)",
        resourcePath = "/schema/harmony-oh-package.schema.json",
        fileNames = OH_PACKAGE_FILES,
    ),
    ;

    /**
     * 纯路径判定：给定文件名、所在目录路径与工程根路径，判断该文件是否应由本 schema 负责。
     *
     * 不触碰任何 IDE 运行时类型，可在无头环境直接单测。
     */
    fun accepts(fileName: String, parentPath: String?, projectBasePath: String?): Boolean {
        if (fileName !in fileNames) return false
        val atProjectRoot = parentPath != null && projectBasePath != null && parentPath == projectBasePath
        return when (this) {
            PROJECT_BUILD_PROFILE -> atProjectRoot
            MODULE_BUILD_PROFILE -> !atProjectRoot
            MODULE_CONFIG, OH_PACKAGE -> true
        }
    }

    /** IDE 适配：从 [VirtualFile] / [Project] 取路径后走 [accepts]。 */
    fun matches(project: Project, file: VirtualFile): Boolean =
        accepts(file.name, file.parent?.path, projectRootPath(project))
}

/**
 * 工程根路径。
 *
 * 优先 `basePath`（无头/测试环境稳定），回退 `baseDir`。注意不使用
 * `ProjectUtil.guessProjectDir`——该类位于 IDE 产品 jar（`app.jar`），不在平台 API 编译类路径上。
 */
@Suppress("DEPRECATION")
private fun projectRootPath(project: Project): String? =
    project.basePath ?: project.baseDir?.path
