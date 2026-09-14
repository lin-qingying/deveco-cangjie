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
 * ## 为什么必须在两条总线上都注册
 *
 * 反编译 `Notifications$Bus.doNotify`（`intellij.platform.ide.core.jar`）证实：
 * **带 project 的通知只 fire 到 project 消息总线**，仅当 project 为 null/default 时才 fire 到
 * application 总线。宿主的通知全部带 project —— 因此本类同时注册在
 * `<applicationListeners>` 与 `<projectListeners>`（本插件的 plugin.xml），缺一不可。
 *
 * ## 为什么撤销要做三步
 *
 * 气泡由平台的 `NotificationManagerImpl` 在同一主题上与本项目监听器一并接收，
 * 派发顺序没有契约，所以三个动作各自覆盖一种时序：
 * `setSuppressShowingPopup(true)`（本监听器先于 UI 收到 → 阻止弹出）、
 * `hideBalloon()`（UI 已弹出 → 收起）、`expire()`（从通知中心移除）。
 * 通知的 `expire` 本身幂等（内部 AtomicBoolean），双总线收到两次也无害。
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
        // 三步撤销，见类注释「为什么撤销要做三步」。
        notification.setSuppressShowingPopup(true)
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
