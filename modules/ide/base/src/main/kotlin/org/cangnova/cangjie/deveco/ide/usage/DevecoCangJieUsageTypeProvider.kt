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

package org.cangnova.cangjie.deveco.ide.usage

import com.intellij.psi.PsiElement
import com.intellij.psi.util.PsiTreeUtil
import com.intellij.usages.impl.rules.UsageType
import com.intellij.usages.impl.rules.UsageTypeProvider
import org.cangnova.cangjie.psi.CjImportDirective
import org.cangnova.cangjie.psi.CjImportList
import org.cangnova.cangjie.psi.CjStringTemplateExpression

/**
 * 用法类型提供者（对标官方 lsp-client 的 CjReferenceUsageTypeProvider，PSI 换用上游 cangjie-frontend）。
 *
 * 在 Find Usages 结果里标注：导入处 / 字符串字面量处。
 */
class DevecoCangJieUsageTypeProvider : UsageTypeProvider {
    override fun getUsageType(element: PsiElement): UsageType? {
        if (PsiTreeUtil.getParentOfType(element, CjImportDirective::class.java, false) != null ||
            PsiTreeUtil.getParentOfType(element, CjImportList::class.java, false) != null
        ) {
            return UsageType.CLASS_IMPORT
        }
        if (PsiTreeUtil.getParentOfType(element, CjStringTemplateExpression::class.java, false) != null) {
            return UsageType.LITERAL_USAGE
        }
        return null
    }
}
