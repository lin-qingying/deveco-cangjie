package org.cangnova.cangjie.deveco.bridge.hostsync.nodes

import com.huawei.deveco.projectmgmt.ohos.view.provider.ProjectNodeProvider
import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.huawei.deveco.projectmodel.ohos.v2.impl.HvigorProjectModelV2
import com.intellij.ide.projectView.ViewSettings
import com.intellij.ide.util.treeView.AbstractTreeNode

/**
 * 仓颉工程树节点提供者（宿主 EP `com.huawei.projectNodeProvider`，声明于
 * `plugins/openharmony/lib/project-mgmt-*.jar` 的 `META-INF/project-mgmt.xml`）。
 *
 * 对标官方 `com.huawei.cangjie.projectmgmt.nodes.CangjieNodeProvider`：
 * 在 **DevEco 的 Project 视图**（宿主 HarmonyOS/hvigor 工程树）中，把工程/模块节点
 * 换成带仓颉语义的版本，从而在模块下显示 `src/main/cangjie` 源码节点。
 *
 * 注意与上游 for-ide 的 "CangJie Projects" 工具窗口区分：后者
 * （`CjProjectToolWindow` / `CjProjectsService`）基于 **CJPM** 工程模型，
 * 以工程根 `cjpm.toml` 判定 `CjProject.isValid`。DevEco 的 HarmonyOS 工程没有
 * `cjpm.toml`，所以那个窗口在 DevEco 下**本就应为空**——仓颉内容应当体现在
 * 宿主 Project 视图（即本 provider）中。
 */
class DevecoCangjieNodeProvider : ProjectNodeProvider {
    override fun canProcessProject(projectModel: ProjectModel): Boolean =
        projectModel is HvigorProjectModelV2<*>

    override fun getProjectNode(projectModel: ProjectModel, viewSettings: ViewSettings): AbstractTreeNode<*> =
        DevecoCangjieProjectNode(projectModel, viewSettings)
}
