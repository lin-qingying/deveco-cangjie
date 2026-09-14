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
 * The use of this software is governed by the Apache License 2.0,
 * which allows users to freely use, modify, and distribute the code,
 * provided they adhere to the terms of the license.
 *
 * The software is provided "as-is", and the authors are not responsible for
 * any damages or issues arising from its use.
 *
 */

package org.cangnova.cangjie.deveco.ide.base.notification

import com.intellij.ide.plugins.PluginManagerCore
import com.intellij.notification.Notification
import com.intellij.notification.Notifications
import com.intellij.openapi.diagnostic.Logger
import com.intellij.openapi.extensions.PluginId

/**
 * 抑制 DevEco 宿主「请下载 Cangjie 插件」提示。
 *
 * ## 提示从哪来（宿主自带模块，不是官方仓颉插件）
 *
 * DevEco 宿主捆绑了一个**仓颉插件管理**模块（`plugins/harmony/lib/cangjie-mgmt-plugin-*.jar`，
 * 包名 `com.huawei.cangjie.mgmt`）。它在以下时机检查官方仓颉插件是否可用：
 * - 打开 `.cj` 文件 —— `CjFileListener`（`FileEditorManagerListener`）；
 * - 打开仓颉工程 —— `CjProjectListener`（`ProjectActivity`）；
 * - IDE 启动 —— `PluginStateChangedActivity`（`postStartupActivity`，`order=first`）。
 *
 * 判定与提示（反编译 `CjPluginHandler.notifyPluginInfo` 原文语义）：
 * ```
 * if (!PluginUtils.isPluginExist()) {              // 官方插件未安装
 *     NotificationUtil.clearNotifications();
 *     showInstallNotification(project, "检测到 Cangjie");   // ← 用户看到的提示
 *     return;
 * }
 * if (getCurPluginStatus() == DISABLE && !isVersionIncompatible()) {
 *     showEnableNotification(project, "检测到 Cangjie");    // 插件被禁用
 * }
 * ```
 * 其中 `isPluginExist()` = `PluginManagerCore.getPlugin(PluginId.getId("com.huawei.cangjie-support-plugin")) != null`，
 * 通知组固定为 `Cangjie.Mgmt.Notification`（`STICKY_BALLOON`）。
 *
 * ## 为什么只能在这一层拦
 *
 * 插件 id 由插件自身声明，**不可伪造**：本插件 id 为 `org.cangnova.cangjie.deveco`，
 * 无论怎么注册扩展点，`getPlugin("com.huawei.cangjie-support-plugin")` 都只会返回 null，
 * 宿主的判定分支无法改变。但通知是**标准 `Notification`**，可通过通知总线拦截——
 * 本类订阅 `Notifications` 主题，命中宿主该通知组时立即撤销。
 *
 * ## 干预边界（刻意保守）
 *
 * **仅当官方仓颉插件确实未安装时**才撤销：用户已自行安装官方插件时（那是他的选择），
 * 本类不介入，宿主的下载／启用／更新提示保持正常。因此在 DevEco 上使用本替代插件的
 * 用户不会看到「请下载官方插件」，而真正需要官方插件的用户不受影响。
 */
class DevecoHostCangjieNoticeSuppressor : Notifications {
    override fun notify(notification: Notification) {
        val groupId = notification.groupId
        if (!groupId.startsWith(HOST_MGMT_NOTIFICATION_GROUP)) return
        if (isVendorCangjiePluginInstalled()) return

        LOG.info(
            "Suppressed host Cangjie plugin-management notice: " +
                "group=$groupId, title=${notification.title ?: ""}"
        )
        // 先收起气泡，再从通知中心移除，避免残留。
        notification.hideBalloon()
        notification.expire()
    }

    /** 官方仓颉插件（宿主 `isPluginExist()` 的判定目标）是否已安装。 */
    private fun isVendorCangjiePluginInstalled(): Boolean =
        PluginManagerCore.getPlugin(PluginId.getId(VENDOR_CANGJIE_PLUGIN_ID)) != null

    private companion object {
        val LOG: Logger = Logger.getInstance(DevecoHostCangjieNoticeSuppressor::class.java)

        /** 宿主仓颉插件管理模块的通知组（`NotificationUtil.CANGJIE_MGMT_NOTIFICATION_GROUP`）。 */
        const val HOST_MGMT_NOTIFICATION_GROUP = "Cangjie.Mgmt.Notification"

        /** 官方仓颉插件 id（`CjPluginHandler.CANGJIE_SUPPORT_PLUGINID`）。 */
        const val VENDOR_CANGJIE_PLUGIN_ID = "com.huawei.cangjie-support-plugin"
    }
}
