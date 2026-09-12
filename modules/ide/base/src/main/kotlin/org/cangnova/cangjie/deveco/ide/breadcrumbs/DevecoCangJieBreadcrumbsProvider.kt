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

package org.cangnova.cangjie.deveco.ide.breadcrumbs

import com.intellij.psi.PsiElement
import com.intellij.ui.breadcrumbs.BreadcrumbsProvider
import org.cangnova.cangjie.lang.CangJieLanguage
import org.cangnova.cangjie.psi.CjClass
import org.cangnova.cangjie.psi.CjConstructor
import org.cangnova.cangjie.psi.CjEnum
import org.cangnova.cangjie.psi.CjExtend
import org.cangnova.cangjie.psi.CjInterface
import org.cangnova.cangjie.psi.CjMacroDeclaration
import org.cangnova.cangjie.psi.CjNamedFunction
import org.cangnova.cangjie.psi.CjNamedDeclaration

/**
 * 面包屑提供者（对标官方 lsp-client 的 CangjieBreadcrumbs，PSI 换用上游 cangjie-frontend）。
 *
 * 只展示「可命名的声明」链路：class/interface/extend/enum/struct、函数、构造、宏、字段。
 */
class DevecoCangJieBreadcrumbsProvider : BreadcrumbsProvider {
    override fun getLanguages(): Array<com.intellij.lang.Language> = arrayOf(CangJieLanguage)

    override fun acceptElement(element: PsiElement): Boolean =
        element is CjNamedDeclaration && element.name != null

    override fun getElementInfo(element: PsiElement): String {
        val name = (element as? CjNamedDeclaration)?.name ?: return ""
        return when (element) {
            is CjClass -> name
            is CjInterface -> name
            is CjExtend -> name
            is CjEnum -> name
            is CjNamedFunction -> name
            is CjConstructor<*> -> "init"
            is CjMacroDeclaration -> name
            else -> name
        }
    }
}
