package org.cangnova.cangjie.deveco.bridge.hostsync.nodes

import com.huawei.deveco.projectmgmt.ohos.view.nodes.HvigorProjectNode
import com.huawei.deveco.projectmodel.ohos.model.ProjectModel
import com.intellij.ide.projectView.ViewSettings
import com.intellij.ide.util.treeView.AbstractTreeNode

/**
 * 仓颉工程节点。
 *
 * **完全复用**宿主 [HvigorProjectNode]（模块列表直接取宿主
 * `ProjectModel.getModuleModelList()`，即工程 `build-profile.json5` 里声明的
 * entry/feature/shared 等 HarmonyOS 模块），只把模块节点换成
 * [DevecoCangjieModuleNode]。对标官方 `com.huawei.cangjie.projectmgmt.nodes.CangjieProjectNode`。
 *
 * 这正是 DevEco 场景下"正确的模块建模"：**以宿主工程模型为唯一事实来源**，
 * 插件只做最小侵入的节点替换。
 */
class DevecoCangjieProjectNode(
    projectModel: ProjectModel,
    viewSettings: ViewSettings,
) : HvigorProjectNode(projectModel, viewSettings) {
    override fun createModuleNodes(projectModel: ProjectModel): List<AbstractTreeNode<*>> =
        projectModel.moduleModelList.map { moduleModel ->
            DevecoCangjieModuleNode(project, moduleModel, settings)
        }
}
