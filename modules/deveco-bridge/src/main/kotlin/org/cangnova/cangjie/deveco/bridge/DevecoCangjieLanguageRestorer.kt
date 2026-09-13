package org.cangnova.cangjie.deveco.bridge

import com.intellij.openapi.application.ApplicationManager
import com.intellij.openapi.application.runReadActionBlocking
import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.project.Project
import com.intellij.openapi.project.ProjectManager
import com.intellij.openapi.util.Disposer
import com.intellij.openapi.vfs.newvfs.BulkFileListener
import com.intellij.openapi.vfs.newvfs.events.VFileEvent
import com.intellij.util.concurrency.AppExecutorUtil
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicReference

/**
 * 纯仓颉模块语言补写调度器（main 源集，仅 platform API，双基线可加载）。
 *
 * 根因（反编译宿主 ohos-project-model-26.0.0.821 确认）：
 * 1. 宿主任何建模路径都会经 ModuleJson5Parser.parserModulesInfo 无条件
 *    setLanguage(UISyntax.ETS)；
 * 2. 官方唯一写入点 syncModule EP 只在 AbstractProjectModelHandlerV2.doSync
 *    步骤链中执行一次（partial 链）；
 * 3. hvigor 同步完成后由 ProjectFileListener → ProjectModelLoader 触发"裸重建"，
 *    不经过任何 sync EP，也不广播 syncSucceed —— syncModule 写入的
 *    language=Cangjie 被覆盖回 ArkTS，Project Structure 语言列随之显示错误。
 *
 * 修复：镜像宿主 ProjectFileListener 的判定范围（任何 .json/.json5 变更，排除
 * build/oh_modules/node_modules 等目录与 lock 文件——裸重建正是由这些事件触发），
 * 防抖后多轮（1s/3s/6s/12s/25s，幂等）触发补写，覆盖"宿主裸重建先于/后于补写"
 * 的赛跑时序。补写本体在 hostSync 源集（DevecoCangjieLanguageWritebackImpl），
 * 仅 DevEco 宿主下存在。
 */
class DevecoCangjieLanguageRestorer : BulkFileListener {
    override fun after(events: MutableList<out VFileEvent>) {
        val relevant = events.any { e -> isRelevantPath(e.path) }
        if (!relevant) {
            return
        }
        scheduleRestore()
    }

    companion object {
        private val LOG = Logger.getInstance(DevecoCangjieLanguageRestorer::class.java)

        private const val IMPL_CLASS =
            "org.cangnova.cangjie.deveco.bridge.hostsync.DevecoCangjieLanguageWritebackImpl"

        /** 防抖句柄：新事件批次取消上一轮未决调度。 */
        private val pendingRound = AtomicReference<java.util.concurrent.ScheduledFuture<*>?>(null)

        /** 多轮补写延迟（毫秒）：抗宿主重建与补写的时序赛跑。 */
        private val RESTORE_DELAYS_MS = longArrayOf(1_000, 3_000, 6_000, 12_000, 25_000)

        /** 镜像宿主 ProjectFileListener.needSkip 的排除目录（对齐其 getProject/ModuleExcludeDirNames）。 */
        private val EXCLUDED_DIR_SEGMENTS =
            listOf("/build/", "/oh_modules/", "/node_modules/", "/.test/", "/.cxx/", "/.preview/")

        /** 镜像宿主 EXCLUDES_FILE_NAME。 */
        private val EXCLUDED_FILE_NAMES = setOf("package-lock.json", "oh-package-lock.json5")

        /**
         * 判定是否为可能触发宿主裸重建的文件事件。
         *
         * 宿主只对 .json/.json5 的 PSI 变更做 shouldReloadProjectModel 判定；此前的过滤条件
         * （仅 build-profile.json5/projectOutput.json）实测过窄——同步尾段的裸重建由
         * oh-package.json5 / module.json5 等其它 json5 写入触发，补写因此错过重置时机。
         */
        private fun isRelevantPath(path: String): Boolean {
            if (!path.endsWith(".json") && !path.endsWith(".json5")) {
                return false
            }
            val name = path.substringAfterLast('/')
            if (name in EXCLUDED_FILE_NAMES) {
                return false
            }
            return EXCLUDED_DIR_SEGMENTS.none { path.contains(it) }
        }

        /** 供宿主相关组件手动触发补写。 */
        fun scheduleRestore() {
            val scheduler = AppExecutorUtil.getAppScheduledExecutorService()
            pendingRound.getAndSet(null)?.cancel(false)
            for (delay in RESTORE_DELAYS_MS) {
                scheduler.schedule(::restoreAllProjects, delay, TimeUnit.MILLISECONDS)
            }
        }

        private fun writeback(): DevecoCangjieLanguageWriteback? = try {
            val impl = Class.forName(IMPL_CLASS, true, DevecoCangjieLanguageRestorer::class.java.classLoader)
                .getDeclaredConstructor()
                .newInstance()
            impl as? DevecoCangjieLanguageWriteback
        } catch (t: Throwable) {
            // fallback 基线（无 hostSync 源集）：实现类不存在，静默跳过
            null
        }

        private fun restoreAllProjects() {
            val impl = writeback() ?: return
            for (project in ProjectManager.getInstance().openProjects) {
                if (project.isDisposed) {
                    continue
                }
                ApplicationManager.getApplication().executeOnPooledThread {
                    if (project.isDisposed) {
                        return@executeOnPooledThread
                    }
                    try {
                        runReadActionBlocking { impl.restore(project) }
                    } catch (t: Throwable) {
                        LOG.warn("DevecoCangjie restore language failed: ${project.name}", t)
                    }
                    // 工作区实体补挂：宿主同步的 workspace 更新会移除 CJPM 链创建的仓颉模块
                    // 实体（实机日志两次 syncProject 均为 "New module detected, creating" 即此），
                    // 实体一丢，.cj 文件脱离带 stdlib 依赖的仓颉模块，import std 解析失效。
                    // 与语言补写共用同一事件源与多轮时序；CjWorkspaceModelSync 为幂等增量
                    // （内容未变跳过，实测 ~80ms），fallback 基线（impl=null）不进入本流程。
                    try {
                        if (!project.isDisposed) {
                            org.cangnova.cangjie.project.service.CjProjectsService
                                .getInstance(project).refreshProject()
                        }
                    } catch (t: Throwable) {
                        LOG.warn("DevecoCangjie workspace re-sync failed: ${project.name}", t)
                    }
                }
            }
        }

        init {
            // 应用退出时取消未决任务，避免悬挂引用
            Disposer.register(ApplicationManager.getApplication()) {
                pendingRound.getAndSet(null)?.cancel(false)
            }
        }
    }
}
