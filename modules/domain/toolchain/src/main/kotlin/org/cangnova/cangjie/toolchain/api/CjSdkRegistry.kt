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

import com.intellij.openapi.application.ApplicationManager
import java.nio.file.Path

/**
 * 仓颉 SDK 注册中心
 *
 * 移植自 intellij-ide `modules/domain/toolchain/api/CjSdkRegistry.kt`：
 * 管理所有已注册的仓颉 SDK（注册、查询、删除、刷新）。
 */
interface CjSdkRegistry {
    /** 所有已注册的 SDK。 */
    fun getAllSdks(): List<CjSdk>

    /** 按 ID 查询。 */
    fun getSdk(id: String): CjSdk?

    /** 按路径查询。 */
    fun getSdkByPath(homePath: Path): CjSdk?

    /** 注册 SDK；ID 已存在返回 false。 */
    fun registerSdk(sdk: CjSdk): Boolean

    /** 注册 SDK 路径（自动检测并创建 SDK 实例）。 */
    fun registerSdkPath(homePath: Path, customName: String? = null): CjSdk?

    /** 取消注册。 */
    fun unregisterSdk(id: String): Boolean

    /** 是否已注册指定 ID。 */
    fun isSdkRegistered(id: String): Boolean

    /** 指定路径是否已注册。 */
    fun isSdkPathRegistered(homePath: Path): Boolean

    /** 重新检测全部 SDK（版本与有效性）。 */
    fun refreshAllSdks()

    /** 重新检测指定 SDK。 */
    fun refreshSdk(id: String): CjSdk?

    companion object {
        /** 应用级 SDK 注册中心实例。 */
        @JvmStatic
        fun getInstance(): CjSdkRegistry = ApplicationManager.getApplication().getService(CjSdkRegistry::class.java)
    }
}
