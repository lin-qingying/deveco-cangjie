package org.cangnova.cangjie.deveco.bridge.hvigor

import com.huawei.hvigor.api.HvigorFilterFactory
import com.intellij.execution.filters.Filter
import com.intellij.openapi.project.DumbAware
import com.intellij.openapi.project.Project

/**
 * hvigor 控制台过滤器工厂（`com.huawei.deveco.hvigor` / `filterFactory`）。
 *
 * 替代官方 `CangjieBuildFilterFactory`：不复用官方类，仅向 hvigor 控制台注册
 * 仓颉诊断行 → 文件跳转过滤器。
 */
class DevEcoCangjieBuildFilterFactory : HvigorFilterFactory, DumbAware {
    override fun createFilters(project: Project): List<Filter> = listOf(DevEcoCangjieBuildOutputFilter(project))
}
