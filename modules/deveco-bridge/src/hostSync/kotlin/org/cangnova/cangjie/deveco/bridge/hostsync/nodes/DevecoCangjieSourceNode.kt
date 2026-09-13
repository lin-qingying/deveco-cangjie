package org.cangnova.cangjie.deveco.bridge.hostsync.nodes

import com.huawei.deveco.projectmgmt.ohos.view.nodes.SourceRootNode
import com.intellij.ide.projectView.ViewSettings
import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VirtualFile

/**
 * 仓颉源码根节点：`<module>/src/main/cangjie`。
 *
 * 对标官方 `com.huawei.cangjie.projectmgmt.nodes.CangjieNode`：
 * - 由本节点代表 `src` / `src/main` 两层（树上直接显示为 `cangjie` 节点，不展开中间层级）；
 * - 无 ohosTest / test / mock 目录；
 * - 节点类型标识用官方 `Constants.CANGJIE` 同值 `"cangjie"`。
 */
class DevecoCangjieSourceNode(
    project: Project,
    dir: VirtualFile,
    viewSettings: ViewSettings,
    rootFile: VirtualFile,
) : SourceRootNode(project, dir, viewSettings, rootFile, CANGJIE_NODE_TYPE) {
    override fun relativeDirectoryRepresentedByCurrentNode(): List<String> = REPRESENTED_DIRECTORIES

    override fun getOhosTestFileDirectory(): VirtualFile? = null

    override fun getTestFileDirectory(): VirtualFile? = null

    override fun getMockFileDirectory(): VirtualFile? = null

    private companion object {
        /** 与官方 `com.huawei.cangjie.projectmgmt.utils.Constants.CANGJIE` 一致。 */
        const val CANGJIE_NODE_TYPE = "cangjie"

        val REPRESENTED_DIRECTORIES = listOf("src", "src/main")
    }
}
