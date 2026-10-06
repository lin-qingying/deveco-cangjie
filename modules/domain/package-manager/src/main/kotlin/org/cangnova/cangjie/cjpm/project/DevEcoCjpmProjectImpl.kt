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

import com.intellij.openapi.diagnostic.logger
import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VirtualFile
import org.cangnova.cangjie.cjpm.config.toml.CjpmTomlParser
import org.cangnova.cangjie.cjpm.project.model.toml.WorkspaceConfig
import org.cangnova.cangjie.project.model.CjModule
import org.cangnova.cangjie.project.model.CjProject
import org.cangnova.cangjie.project.model.CjWorkspace
import org.cangnova.cangjie.project.model.roots
import org.cangnova.cangjie.project.service.CjDependencyService

/**
 * DevEco（hvigor HarmonyOS 工程）的仓颉项目模型，workspace 形态。
 *
 * 成员模块来自工程根 `build-profile.json5` 的 `modules[].srcPath`（相对工程根），
 * 每个成员目录下的 `cjpm.toml`（由 hvigor cangjie-build-support 生成/维护）通过
 * 上游 [CjpmWorkspaceImpl] 加载为 [CjpmModuleImpl]——模块名、src-dir
 * （`src/main/cangjie` 源码集）、依赖声明（[dependencies] / bin-dependencies）全部
 * 复用上游 CJPM 解析语义，不重新发明。
 *
 * 注意：hvigor 同步之前 cjpm.toml 可能尚未生成（新建工程），此时 workspace 为空、
 * [isValid] 为 false；`DevecoCjpmProjectProvider` 把 `/cjpm.toml` 加入监听规则，
 * hvigor 首次生成 cjpm.toml 的创建事件会触发项目刷新补上模块。刷新只重置缓存，
 * **不执行 cjpm update**（DevEco 的依赖解析由 hvigor build-support 负责）。
 */
class DevEcoCjpmProjectImpl(
    override val rootDir: VirtualFile,
    override val intellijProject: Project,
) : CjProject {

    companion object {
        private val LOG = logger<DevEcoCjpmProjectImpl>()

        private const val BUILD_PROFILE_FILE = "build-profile.json5"
        private const val MANIFEST_FILE = "cjpm.toml"

        /** 提取 modules[].srcPath（build-profile.json5 允许注释，用文本正则而非严格 JSON 解析） */
        private val SRC_PATH_PATTERN = Regex("\"srcPath\"\\s*:\\s*\"([^\"]+)\"")
    }

    /** 成员模块相对路径缓存（相对工程根，来自 build-profile.json5） */
    private val moduleSrcPathsCache = resettableLazy { scanModuleSrcPaths() }

    /**
     * 当前已知的有效性状态（workspace 是否含成员模块）。
     *
     * 由 [workspaceCache] 的构建过程写入：构造（Dispatchers.IO）与 [refresh]（后台同步任务）两条路径。
     * [isValid] 只读该字段，保证任意线程（含 EDT）读取都不会触发 build-profile.json5 扫描 / 成员解析或等待锁。
     */
    @Volatile
    private var knownValid: Boolean = false

    private val workspaceCache = resettableLazy {
        buildWorkspace().also { ws ->
            // 与构建在同一线程发布，保证状态与结果一致
            knownValid = ws?.modules?.isNotEmpty() == true
        }
    }

    init {
        // 预热：构造发生在 Dispatchers.IO（deveco CjProjectsServiceImpl.discoverProject / loadState），
        // 在此完成首次 workspace 构建，避免首次访问落到 EDT 或阻塞在 ResettableLazy 的锁上
        workspaceCache.value
    }

    override val name: String
        get() = intellijProject.name

    override val isWorkspace: Boolean
        get() = true

    override val module: CjModule?
        get() = null

    override val workspace: CjWorkspace?
        get() = workspaceCache.value

    override val isValid: Boolean
        get() = knownValid

    override val indexableDirectories: List<VirtualFile>
        get() = buildIndexableDirectories()

    @Throws(Exception::class)
    override fun refresh(onComplete: (() -> Unit)?) {
        LOG.info("Refreshing DevEco CangJie project: $name")

        // 清除依赖解析缓存
        CjDependencyService.getInstance(intellijProject).clearCache()

        // 重置 build-profile.json5 与 workspace 缓存（不执行 cjpm update：
        // DevEco 的依赖下载与解析由 hvigor build-support 负责）
        moduleSrcPathsCache.reset()
        workspaceCache.reset()
        // 立即在后台线程重建 workspace：更新有效性并预热缓存（同步任务后续依赖该结果）
        workspaceCache.value

        // 同步任务（CangJieProjectSyncTask.doSync）以回调驱动 workspace 同步，
        // 必须同步回调，否则刷新流程悬空
        onComplete?.invoke()
    }

    override fun findModule(name: String): CjModule? {
        return workspace?.findModule(name)
    }

    private fun buildIndexableDirectories(): List<VirtualFile> {
        val directories = mutableListOf(rootDir)
        val currentWorkspace = workspace
        if (currentWorkspace != null) {
            for (workspaceModule in currentWorkspace.modules) {
                for (sourceSet in workspaceModule.sourceSets) {
                    directories.addAll(sourceSet.roots)
                }
            }
        }
        return directories
    }

    /**
     * 从 build-profile.json5 提取 modules[].srcPath，并保留目录下存在 cjpm.toml 的成员。
     */
    private fun scanModuleSrcPaths(): List<String> {
        val profile = rootDir.findChild(BUILD_PROFILE_FILE) ?: return emptyList()
        val text = try {
            String(profile.contentsToByteArray(), Charsets.UTF_8)
        } catch (e: Exception) {
            LOG.warn("Failed to read $BUILD_PROFILE_FILE under ${rootDir.path}", e)
            return emptyList()
        }
        return SRC_PATH_PATTERN.findAll(text)
            .map { it.groupValues[1].replace('\\', '/').trimEnd('/') }
            .distinct()
            .toList()
    }

    private fun buildWorkspace(): CjWorkspace? {
        val members = moduleSrcPathsCache.value.filter { srcPath ->
            val memberDir = rootDir.findFileByRelativePath(srcPath)
            memberDir?.findChild(MANIFEST_FILE) != null
        }
        if (members.isEmpty()) {
            LOG.info("No Cangjie module manifests found under ${rootDir.path}; workspace is empty")
            return null
        }
        LOG.info("DevEco CangJie workspace members: $members")
        return CjpmWorkspaceImpl(
            project = this,
            rootDir = rootDir,
            workspace = WorkspaceConfig(members = members),
        )
    }
}
