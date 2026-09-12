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

package org.cangnova.cangjie.deveco.ide.description

import com.intellij.psi.ElementDescriptionLocation
import com.intellij.psi.ElementDescriptionProvider
import com.intellij.psi.PsiElement
import com.intellij.usageView.UsageViewNodeTextLocation
import com.intellij.usageView.UsageViewTypeLocation
import org.cangnova.cangjie.psi.CjClass
import org.cangnova.cangjie.psi.CjEnum
import org.cangnova.cangjie.psi.CjFile
import org.cangnova.cangjie.psi.CjInterface
import org.cangnova.cangjie.psi.CjMacroDeclaration
import org.cangnova.cangjie.psi.CjNamedFunction
import org.cangnova.cangjie.psi.CjNamedDeclaration

/**
 * 元素描述提供者（对标官方 lsp-client 的 CangjieElementDescriptionProvider，PSI 换用上游 cangjie-frontend）。
 *
 * 供 Find Usages / 重构对话框等展示「类型 + 名称」。
 */
class DevecoCangJieElementDescriptionProvider : ElementDescriptionProvider {
    override fun getElementDescription(
        element: PsiElement,
        location: ElementDescriptionLocation,
    ): String? {
        if (location !is UsageViewTypeLocation && location !is UsageViewNodeTextLocation) {
            return null
        }
        return when (element) {
            is CjFile -> element.name
            is CjClass -> "class ${element.name ?: ""}".trim()
            is CjInterface -> "interface ${element.name ?: ""}".trim()
            is CjEnum -> "enum ${element.name ?: ""}".trim()
            is CjMacroDeclaration -> "macro ${element.name ?: ""}".trim()
            is CjNamedFunction -> "func ${element.name ?: ""}".trim()
            is CjNamedDeclaration -> element.name ?: return null
            else -> null
        }
    }
}
