package org.cangnova.cangjie.deveco.navigation

import org.cangnova.cangjie.psi.CangJieDeclarationNavigationPolicy
import org.cangnova.cangjie.psi.CjDeclaration

/**
 * DevEco 平台的声明导航策略实现。
 *
 * 通过 `applicationService` 注册，被 PSI 层 [org.cangnova.cangjie.psi.CjDeclarationStub]
 * 在 `getOriginalElement` / `getNavigationElement` 中查询并委托，从而把
 * "Ctrl+点击/Go To Declaration 定位" 与源码 ↔ 编译文件跳转逻辑解耦。
 */
class DevecoCangJieDeclarationNavigationPolicy : CangJieDeclarationNavigationPolicy {
    override fun getOriginalElement(declaration: CjDeclaration): org.cangnova.cangjie.psi.CjElement =
        SourceNavigationHelper.getOriginalElement(declaration)

    override fun getNavigationElement(declaration: CjDeclaration): org.cangnova.cangjie.psi.CjElement =
        SourceNavigationHelper.getNavigationElement(declaration)
}