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

import com.intellij.openapi.project.Project
import com.intellij.util.messages.Topic

/**
 * 项目 SDK 配置变更事件。
 *
 * SDK 决定 stdlib project library 的真实来源，因此 SDK id 变化必须触发项目模型重新同步。
 */
data class CjProjectSdkConfigChangedEvent(
    val oldSdkId: String?,
    val newSdkId: String?,
)

/** 项目 SDK 配置监听器。 */
interface CjProjectSdkConfigListener {
    fun projectSdkChanged(event: CjProjectSdkConfigChangedEvent)
}

val CANGJIE_PROJECT_SDK_CONFIG_TOPIC: Topic<CjProjectSdkConfigListener> = Topic.create(
    "cangjie project sdk config changes",
    CjProjectSdkConfigListener::class.java,
    Topic.BroadcastDirection.TO_PARENT,
)

/**
 * 项目 SDK 配置接口
 *
 * 移植自 intellij-ide `modules/domain/toolchain/api/CjProjectSdkConfig.kt`：
 * 管理项目级别的仓颉 SDK 配置。
 */
interface CjProjectSdkConfig {
    /** 项目关联的 SDK ID；未配置返回 null。 */
    fun getProjectSdkId(): String?

    /** 设置项目关联的 SDK ID（null 表示清除）。 */
    fun setProjectSdkId(sdkId: String?)

    /** 项目关联的 SDK 实例；未配置或 SDK 不存在返回 null。 */
    fun getProjectSdk(): CjSdk?

    /** 项目是否已配置 SDK。 */
    fun hasProjectSdk(): Boolean

    companion object {
        @JvmStatic
        fun getInstance(project: Project): CjProjectSdkConfig = project.getService(CjProjectSdkConfig::class.java)
    }
}
