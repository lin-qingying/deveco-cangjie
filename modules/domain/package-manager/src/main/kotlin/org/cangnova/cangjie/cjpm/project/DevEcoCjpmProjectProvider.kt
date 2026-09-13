/*
 * Copyright 2026 LinQingYing. and contributors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

package org.cangnova.cangjie.cjpm.project

import com.intellij.openapi.Disposable
import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VirtualFile
import org.cangnova.cangjie.project.extension.CjProjectProvider
import org.cangnova.cangjie.project.extension.ProjectBuildSystemId
import org.cangnova.cangjie.project.extension.WatchedFilePatterns
import org.cangnova.cangjie.project.model.CjProject
import org.cangnova.cangjie.project.model.roots
import org.cangnova.cangjie.project.service.GeneratedFilesHolder
import org.cangnova.cangjie.result.CjProcessExecutionException
import org.cangnova.cangjie.result.CjProcessResult
import org.cangnova.cangjie.result.CjResult

/**
 * DevEco（hvigor HarmonyOS 工程）构建系统标识。
 */
object DevEcoHvigorBuildSystemId : ProjectBuildSystemId {
    override val id: String = "deveco-hvigor"

    override val displayName: String = "DevEco (hvigor)"

    override val description: String =
        "DevEco Studio HarmonyOS (hvigor) project hosting Cangjie modules"
}

/**
 * DevEco 工程项目提供者（宿主 EP `org.cangnova.cangjie.project.projectProvider`）。
 *
 * ## 背景（DevEco 仓颉依赖/标准库 IDE 解析断链的修复入口）
 *
 * 上游 for-ide 的语义链 = CjProjectsService 持有 [CjProject]（从**工程根** cjpm.toml
 * 发现）→ `CjWorkspaceModelSync.syncProject()` → 注册 stdlib 项目库（sdk.stdlibPath）
 * + 仓颉 source root + 模块依赖，analysis 平台（CaIdeProjectStructureState）据此建立
 * 解析 session。DevEco 的 HarmonyOS 工程**工程根没有 cjpm.toml**（cjpm.toml 在各模块
 * 目录、由 hvigor cangjie-build-support 生成），`CjpmProjectProvider.canHandle` 恒
 * false → CjProject 恒空 → syncProject 从不执行 → `import std.*` 与第三方包全部
 * 无法解析。
 *
 * 本 provider 对 DevEco 工程补上发现入口：
 * - `canHandle` = 工程根存在 `build-profile.json5`（DevEco 工程标志）；
 * - `createProject` = [DevEcoCjpmProjectImpl]（workspace 形态，成员来自
 *   build-profile.json5 的 `modules[].srcPath`，各成员目录下的 cjpm.toml 复用
 *   [CjpmWorkspaceImpl] 加载）。
 *
 * 注册顺序在 [CjpmProjectProvider] 之前（`CjProjectsServiceImpl.discoverProject`
 * 按 canHandle 遍历，DevEco 工程根有 build-profile.json5 而无 cjpm.toml，二者互斥）。
 */
class DevEcoCjpmProjectProvider : CjProjectProvider {
    companion object {
        private const val BUILD_PROFILE_FILE = "build-profile.json5"
        private const val MANIFEST_FILE = "cjpm.toml"
    }

    override fun getBuildSystemId(): ProjectBuildSystemId = DevEcoHvigorBuildSystemId

    override val providerName: String = "DevEco"

    override fun canHandle(dir: VirtualFile): Boolean {
        return dir.findChild(BUILD_PROFILE_FILE) != null
    }

    override fun createProject(dir: VirtualFile, project: Project): CjProject? {
        if (dir.findChild(BUILD_PROFILE_FILE) == null) return null
        return try {
            DevEcoCjpmProjectImpl(rootDir = dir, intellijProject = project)
        } catch (e: Exception) {
            null
        }
    }

    /**
     * DevEco 工程由 DevEco 向导（宿主模板渲染）创建，不走 cjpm `init` 命令。
     */
    override fun createProjectFromPhysicalFile(
        sdkId: String,
        project: Project,
        owner: Disposable,
        directory: VirtualFile,
        projectType: String,
        name: String?,
    ): CjProcessResult<GeneratedFilesHolder> {
        return CjResult.Err(
            CjProcessExecutionException.FileCreation(
                UnsupportedOperationException(
                    "DevEco projects are created via the DevEco project wizard, not cjpm init",
                ),
            ),
        )
    }

    /**
     * 监听工程级 build-profile.json5 与**模块级** cjpm.toml：hvigor 同步首次生成
     * cjpm.toml（创建事件）或用户修改依赖声明时触发项目刷新，使模块/依赖及时接入
     * Workspace Model。
     */
    override fun getWatchedFilePatterns(): WatchedFilePatterns = WatchedFilePatterns(
        configFiles = listOf("/$BUILD_PROFILE_FILE", "/$MANIFEST_FILE"),
    )

    override fun getIndexableDirectories(project: CjProject): List<VirtualFile> {
        val directories = mutableListOf(project.rootDir)
        val workspace = project.workspace
        if (workspace != null) {
            for (workspaceModule in workspace.modules) {
                for (sourceSet in workspaceModule.sourceSets) {
                    directories.addAll(sourceSet.roots)
                }
            }
        }
        return directories
    }
}
