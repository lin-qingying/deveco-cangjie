package org.cangnova.cangjie.icon

import javax.swing.Icon

/**
 * 仓颉文件类型图标提供者（IDE 侧实现，注册为 `org.cangnova.cangjie.icon.CangJieIconProviderService`
 * 的 applicationService）。
 *
 * 背景：psi 模块的 [CangJieIconProviderService] 是抽象服务，内置的
 * `CompilerCangJieFileIconProviderService` 两个方法恒返回 `null`；而
 * `CangJieFileType.getIcon()`（psi jar）正是通过
 * `CangJieIconProviderService.getInstance().getFileIcon()` 取图标。
 *
 * 上游 intellij-ide 注册的是 `org.cangnova.cangjie.ide.CangJieIconProviderService`
 * ——**同名不同包的另一个抽象类**，与 `CangJieFileType` 查询的服务毫无关系，且其默认
 * 实现同样返回 `null`。因此 .cj 文件在编辑器标签页 / 工程树中一直没有图标。
 *
 * 注意 `CangJieFileType.myIcon` 是 `by lazy`（单例只初始化一次），本服务必须在插件
 * 加载期注册，早于任何 fileType 取图标。
 */
class DevecoCangJieIconProviderService : CangJieIconProviderService() {
    override fun getFileIcon(): Icon? = CangJieBaseResourcesIcons.CangJieFile

    override fun getBuiltInFileIcon(): Icon? = CangJieBaseResourcesIcons.CangJie
}
