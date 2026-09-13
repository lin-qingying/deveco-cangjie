package org.cangnova.cangjie.deveco.bridge.hostsync.nodes

import com.huawei.deveco.projectmgmt.ohos.view.nodes.HvigorModuleNode
import com.huawei.deveco.projectmodel.ohos.model.ModuleModel
import com.intellij.ide.projectView.ViewSettings
import com.intellij.ide.util.treeView.AbstractTreeNode
import com.intellij.openapi.project.Project

/**
 * 仓颉模块节点。
 *
 * 复用宿主 [HvigorModuleNode] 的**全部**内容（资源、ets/js、测试、构建配置、included
 * child 等），仅额外挂一个仓颉源码节点 `<module>/src/main/cangjie`。
 * 对标官方 `com.huawei.cangjie.projectmgmt.nodes.CangjieModuleNode`。
 *
 * 模块本身（entry/feature/...）由宿主 `ModuleModel` 定义，**不在这里重新建模**。
 */
class DevecoCangjieModuleNode(
    project: Project,
    moduleModel: ModuleModel,
    viewSettings: ViewSettings,
) : HvigorModuleNode(project, moduleModel, viewSettings) {
    override fun createExtraNodes(moduleModel: ModuleModel): List<AbstractTreeNode<*>> {
        val nodes = ArrayList<AbstractTreeNode<*>>(super.createExtraNodes(moduleModel))
        createCangjieSourceNode()?.let(nodes::add)
        return nodes
    }

    /** 模块内仓颉源码根：`<module>/src/main/cangjie`，不存在则不挂节点。 */
    private fun createCangjieSourceNode(): AbstractTreeNode<*>? {
        val cangjieDirectory = rootFile.findFileByRelativePath(CANGJIE_RELATIVE_PATH) ?: return null
        if (!cangjieDirectory.isDirectory) return null
        return DevecoCangjieSourceNode(project, cangjieDirectory, settings, rootFile)
    }

    private companion object {
        const val CANGJIE_RELATIVE_PATH = "src/main/cangjie"
    }
}
