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
 *
 * The use of this source code is governed by the Apache License 2.0,
 * which allows users to freely use, modify, and distribute the code,
 * provided they adhere to the terms of the license.
 *
 * The software is provided "as-is", and the authors are not responsible for
 * any damages or issues arising from its use.
 *
 */

package org.cangnova.cangjie.toolchain.api

import com.intellij.openapi.extensions.ExtensionPointName
import org.cangnova.cangjie.toolchain.CangJieSdkVersion
import java.nio.file.Path

/**
 * 仓颉 SDK 检测器
 *
 * 移植自 intellij-ide `modules/domain/toolchain/api/CjSdkDetector.kt`：
 * 检测指定路径是否为有效仓颉 SDK，并提取版本信息。
 * 扩展点：`org.cangnova.cangjie.toolchain.sdkDetector`。
 */
interface CjSdkDetector {
    /** 必需的可执行文件名列表（不含扩展名）。 */
    val requiredExecutables: List<String>

    /** 指定路径是否为有效 SDK。 */
    fun isValidSdk(homePath: Path): Boolean

    /** 从 SDK 路径检测版本信息；无法检测返回 null。 */
    fun detectVersion(homePath: Path): CangJieSdkVersion?

    /** 由路径创建 SDK 实例；路径无效返回 null。 */
    fun createSdk(homePath: Path, customName: String? = null): CjSdk?

    /** 检查必需可执行文件；返回缺失项（全部存在则空列表）。 */
    fun checkRequiredExecutables(homePath: Path): List<String>

    companion object {
        val EP_NAME = ExtensionPointName<CjSdkDetector>("org.cangnova.cangjie.toolchain.sdkDetector")

        /** 第一个注册的检测器；无则 null。 */
        @JvmStatic
        fun getInstance(): CjSdkDetector? = EP_NAME.extensionList.firstOrNull()

        /** 所有注册的检测器。 */
        @JvmStatic
        fun getAllDetectors(): List<CjSdkDetector> = EP_NAME.extensionList
    }
}
