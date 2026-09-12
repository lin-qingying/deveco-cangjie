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

package org.cangnova.cangjie.ide.template

import com.intellij.codeInsight.template.TemplateActionContext
import com.intellij.codeInsight.template.TemplateContextType
import com.intellij.psi.PsiComment
import com.intellij.psi.PsiElement
import com.intellij.psi.PsiWhiteSpace
import com.intellij.psi.util.PsiTreeUtil
import org.cangnova.cangjie.psi.CjFile
import org.cangnova.cangjie.psi.CjImportList
import org.cangnova.cangjie.psi.CjStringTemplateExpression

/**
 * CangJie live template 上下文基类（适配官方 lsp-client 的 CangjieContextType）。
 *
 * 官方实现依赖宿主 `com.huawei.ace.language.template.TemplateContextUtils` 与官方 LSP PSI；
 * 此处改用上游 cangjie-frontend PSI（CjFile / CjImportList / CjStringTemplateExpression）。
 */
open class CangJieTemplateContextType(presentableName: String) : TemplateContextType(presentableName) {
    override fun isInContext(templateActionContext: TemplateActionContext): Boolean {
        val file = templateActionContext.file.originalFile
        if (file !is CjFile) return false

        val startOffset = templateActionContext.startOffset
        val element = file.findElementAt(startOffset.coerceAtMost(file.textLength - 1).coerceAtLeast(0))
            ?: return false
        if (element is PsiWhiteSpace) return false

        if (PsiTreeUtil.getParentOfType(element, CjImportList::class.java) != null) {
            return false
        }
        return !isInStringOrComment(element)
    }

    companion object {
        /**
         * 当前元素是否在字符串或注释中。
         */
        fun isInStringOrComment(element: PsiElement): Boolean {
            if (PsiTreeUtil.getNonStrictParentOfType(
                    element,
                    PsiComment::class.java,
                    CjStringTemplateExpression::class.java,
                ) != null
            ) {
                return true
            }
            val parent = element.parent
            if (parent != null && parent.prevSibling is PsiComment) {
                return true
            }
            return false
        }
    }
}

/** 任意 CangJie 代码位置。 */
class CangJieGenericTemplateContext : CangJieTemplateContextType("Cangjie")

/** class 声明内。 */
class CangJieClassTemplateContext : CangJieTemplateContextType("Class")

/** class 成员（属性/函数）位置。 */
class CangJieClassFieldTemplateContext : CangJieTemplateContextType("Class field")

/** @Component 组件 body 内（ArkUI/组件 DSL）。 */
class CangJieComponentTemplateContext : CangJieTemplateContextType("Component")

/** Dialog 相关位置。 */
class CangJieDialogTemplateContext : CangJieTemplateContextType("Dialog")
