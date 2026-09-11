package org.cangnova.cangjie.deveco.domain.projectmodel

import java.io.File
import java.nio.file.Paths

/**
 * 鸿蒙工程扫描：把工程目录读成 [HarmonyProjectSnapshot]。
 *
 * 读取顺序与 DevEco 一致：
 * 1. 工程根 `build-profile.json5` 给出 `modules[].srcPath`（模块目录清单）；
 * 2. 每个模块目录读取模块级 `build-profile.json5`、`module.json5`、`oh-package.json5|json`；
 * 3. `oh-package` 中 `file:` 依赖解析为模块间本地依赖，形成 [HarmonyProjectSnapshot.localDependencyEdges]，
 *    供 Analysis session 建立模块依赖 / 解析作用域。
 *
 * 纯 Kotlin + 文件系统，不依赖 IDE，可独立单测。
 */
object HarmonyProjectScanner {
    const val PROJECT_BUILD_PROFILE_FILE = "build-profile.json5"
    const val MODULE_JSON_FILE = "module.json5"
    const val OH_PACKAGE_JSON5_FILE = "oh-package.json5"
    const val OH_PACKAGE_JSON_FILE = "oh-package.json"

    private const val FILE_SPEC_PREFIX = "file:"

    /** 扫描工程根目录。工程根不存在或缺少清单时，返回带 [HarmonyProjectSnapshot.issues] 的空快照。 */
    fun scan(projectRoot: File): HarmonyProjectSnapshot {
        val issues = mutableListOf<String>()
        if (!projectRoot.isDirectory) {
            return HarmonyProjectSnapshot(projectRoot = projectRoot.absolutePath, issues = listOf("工程根不是目录：${projectRoot.path}"))
        }

        val rootProfile = File(projectRoot, PROJECT_BUILD_PROFILE_FILE)
        val projectModel = if (rootProfile.isFile) {
            HarmonyProjectModelParser.parseBuildProfile(rootProfile.readText())
        } else {
            issues += "缺少工程根 $PROJECT_BUILD_PROFILE_FILE"
            HarmonyProjectModel()
        }

        // 模块目录清单：modules[].srcPath 去 "./"、归一化、去重（保留声明顺序）
        val nameByDir = projectModel.modules
            .mapNotNull { descriptor -> descriptor.srcPath?.let { normalizeRelative(it) to descriptor.name } }
            .toMap()

        val scanned = nameByDir.entries.mapNotNull { (relativePath, name) ->
            val dir = File(projectRoot, relativePath)
            if (!dir.isDirectory) {
                issues += "模块目录不存在：$relativePath"
                return@mapNotNull null
            }
            readModule(dir, relativePath, name, issues)
        }

        return resolveLocalDependencies(
            HarmonyProjectSnapshot(
                projectRoot = projectRoot.absolutePath,
                app = projectModel.app,
                modules = scanned,
                issues = issues.toList(),
            ),
            issues,
        )
    }

    private fun readModule(
        dir: File,
        relativePath: String,
        nameHint: String?,
        issues: MutableList<String>,
    ): HarmonyScannedModule {
        val moduleProfileFile = File(dir, PROJECT_BUILD_PROFILE_FILE)
        val moduleProfile = if (moduleProfileFile.isFile) {
            HarmonyProjectModelParser.parseModuleBuildProfile(moduleProfileFile.readText())
        } else {
            HarmonyModuleBuildProfile()
        }

        val moduleJsonFile = File(dir, MODULE_JSON_FILE)
        val moduleJson = if (moduleJsonFile.isFile) {
            HarmonyProjectModelParser.parseModuleJson(moduleJsonFile.readText())
        } else {
            issues += "模块 $relativePath 缺少 $MODULE_JSON_FILE"
            HarmonyModuleJson()
        }

        val ohPackageFile = listOf(OH_PACKAGE_JSON5_FILE, OH_PACKAGE_JSON_FILE)
            .map { File(dir, it) }
            .firstOrNull { it.isFile }
        val ohPackage = ohPackageFile?.let { HarmonyProjectModelParser.parseOhPackage(it.readText()) } ?: HarmonyOhPackage()

        return HarmonyScannedModule(
            name = nameHint ?: moduleJson.module?.name ?: dir.name,
            relativePath = relativePath,
            type = moduleJson.module?.type,
            buildProfile = moduleProfile,
            ohPackage = ohPackage,
        )
    }

    /** 把 `file:` 依赖解析为工程内模块名。 */
    private fun resolveLocalDependencies(
        snapshot: HarmonyProjectSnapshot,
        issues: MutableList<String>,
    ): HarmonyProjectSnapshot {
        val nameByDir = snapshot.modules.associate { it.relativePath to it.name }
        val resolved = snapshot.modules.map { module ->
            val deps = module.ohPackage.dependencies
                .filter { (_, spec) -> spec.startsWith(FILE_SPEC_PREFIX) }
                .map { (dependencyName, spec) ->
                    val target = resolveTarget(module.relativePath, spec.removePrefix(FILE_SPEC_PREFIX).trim())
                    val targetModuleName = target?.let { nameByDir[it] }
                    if (target != null && targetModuleName == null) {
                        issues += "本地依赖未匹配到工程内模块：${module.name} -> $dependencyName ($spec)"
                    }
                    HarmonyLocalDependency(
                        name = dependencyName,
                        spec = spec,
                        targetRelativePath = target,
                        targetModuleName = targetModuleName,
                    )
                }
            module.copy(localDependencies = deps)
        }
        return snapshot.copy(modules = resolved, issues = issues.toList())
    }

    /** 计算 `file:` 目标相对工程根的路径（posix 分隔）。 */
    private fun resolveTarget(moduleRelativePath: String, specPath: String): String? =
        runCatching {
            Paths.get(moduleRelativePath).resolve(specPath).normalize().toString().replace('\\', '/')
        }.getOrNull()

    /** 归一化相对路径：去前导 `./`、折叠 `.`/`..`、统一分隔符。 */
    private fun normalizeRelative(path: String): String =
        runCatching { Paths.get(path).normalize().toString().replace('\\', '/') }.getOrDefault(path)
}
