package org.cangnova.cangjie.deveco.bridge.buildsystem

import com.huawei.deveco.build.ohos.api.CompileBuildListener
import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.project.Project
import org.cangnova.cangjie.deveco.bridge.DevEcoProjectModelCache

/**
 * hvigor 构建生命周期监听（`com.huawei.deveco.build` / `compileBuildListener`）。
 *
 * 宿主扩展点接口 `com.huawei.deveco.build.ohos.api.CompileBuildListener` 位于
 * `plugins/openharmony/lib/build-system-*.jar`。
 *
 * 与官方 `CangjieRunBuildListener`（构建开始时重置 profiler 标记）不同，本实现只做与
 * 本插件能力相关的事：记录构建生命周期；构建结束（含 clean）后使工程模型缓存失效，
 * 因为构建可能改写 build-profile / hvigor 配置，需要下次同步/读取时重新扫描。
 */
class DevEcoCangjieCompileBuildListener : CompileBuildListener {
    override fun buildStart(project: Project) {
        LOG.info("DevecoCangjie compileBuildListener buildStart: project=${project.basePath}")
    }

    override fun buildEnd(project: Project, success: Boolean) {
        LOG.info("DevecoCangjie compileBuildListener buildEnd: project=${project.basePath} success=$success")
        invalidateProjectModel(project)
    }

    override fun buildEndForClean(project: Project, success: Boolean) {
        LOG.info("DevecoCangjie compileBuildListener buildEndForClean: project=${project.basePath} success=$success")
        invalidateProjectModel(project)
    }

    private fun invalidateProjectModel(project: Project) {
        project.basePath?.let(DevEcoProjectModelCache::invalidate)
    }

    private companion object {
        val LOG: Logger = Logger.getInstance(DevEcoCangjieCompileBuildListener::class.java)
    }
}
