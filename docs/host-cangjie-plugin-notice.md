# 宿主「检测到 Cangjie，请下载 Cangjie 插件」提示的分析与拦截

> 现象：IDE 里打开 `.cj` 文件（或打开仓颉工程）时，弹出提示
> 「**检测到 Cangjie** — 为了确保 Cangjie 工程的正常开发，请下载 Cangjie 插件。」+「前往下载」。

## 1. 提示来源：宿主自带的「仓颉插件管理」模块（不是官方仓颉插件）

宿主 jar：`.host/devEco-studio/plugins/harmony/lib/cangjie-mgmt-plugin-26.0.0.821.jar`
（包名 `com.huawei.cangjie.mgmt`）。

其 `META-INF/cangjie-mgmt-plugin.xml` 注册的监听与扩展：

```xml
<applicationListeners>
    <listener topic="com.intellij.openapi.fileEditor.FileEditorManagerListener"
              class="com.huawei.cangjie.mgmt.plugin.CjFileListener"/>
    <listener topic="com.intellij.openapi.startup.ProjectActivity"
              class="com.huawei.cangjie.mgmt.plugin.CjProjectListener"/>
</applicationListeners>
<extensions defaultExtensionNs="com.intellij">
    <notificationGroup displayType="STICKY_BALLOON" id="Cangjie.Mgmt.Notification" isLogByDefault="true"/>
    <postStartupActivity implementation="...plugin.PluginStateChangedActivity" order="first"/>
    ...
</extensions>
```

提示文案（`messages/CangjieMgmtBundle_zh.properties`）：

```
cangjie.detected=检测到 Cangjie
cangjie.install.tips=为了确保 Cangjie 工程的正常开发，请下载 Cangjie 插件。
cangjie.goto.install.button=前往下载
cangjie.enable.tips=为了确保 Cangjie 工程的正常开发，请激活 Cangjie 插件。
```

## 2. 触发与判定（反编译原文语义）

`CjFileListener.fileOpened` / `CjProjectListener.execute`：

```java
if (!PluginUtils.isProjectChinaCountryCode()) return;   // 只对中国区
if (!PluginUtils.isCangjieFile(file)) return;            // 扩展名为 cj
// 或 isCangjieProject(project)：工程根 build-profile.json5 的模块含 cangjieOptions
CjPluginHandler.notifyPluginInfo(project, MessageBundle.message("cangjie.detected"));
```

`CjPluginHandler.notifyPluginInfo`：

```java
if (!PluginUtils.isPluginExist()) {                      // ① 官方插件未安装
    NotificationUtil.clearNotifications();
    showInstallNotification(project, msg);               // ← 用户看到的提示
    return;
}
if (PluginUtils.getCurPluginStatus() == PluginStatus.DISABLE
        && !PluginUtils.isVersionIncompatible()) {       // ② 已安装但被禁用
    NotificationUtil.clearNotifications();
    showEnableNotification(project, msg);
}
```

**判定条件（`PluginUtils.isPluginExist`，字节码常量）**：

```java
PluginManagerCore.getPlugin(PluginId.getId("com.huawei.cangjie-support-plugin")) != null
```

`CjFileListener` 的 `isCangjieFile` = `"cj".equalsIgnoreCase(file.getExtension())`；
`isProjectChinaCountryCode` = `"CN".equals(CountryRegionSetting.getInstance().getUserCountryRegion())`。

## 3. 提示的发送链

`CjPluginHandler.showInstallNotification` →
`NotificationUtil.notifyInfo(title="cangjie.install.tips", content="检测到 Cangjie", project, INFORMATION, action="前往下载")` →
`NotificationGroupManager.getNotificationGroup("Cangjie.Mgmt.Notification").createNotification(...)` →
`NotificationRecordManager.notifyProject(notification, project)`（按「通知组 + 工程」去重后发出）。

即：**标准 IntelliJ `Notification`**，通知组 id 固定为 `Cangjie.Mgmt.Notification`。

## 4. 可拦截性结论

| 位置 | 能否干预 | 说明 |
|---|---|---|
| 让宿主判定「官方插件已安装」 | **不能** | 判定是 `getPlugin("com.huawei.cangjie-support-plugin")`；插件 id 由插件自身声明，本插件 id 为 `org.cangnova.cangjie.deveco`，无法伪造 |
| 监听器本身（`CjFileListener`） | 不能 | 由宿主插件注册，无法移除 |
| 通知组 `Cangjie.Mgmt.Notification` | 不能改显示类型 | `NotificationGroup.displayType` 是 final 字段 |
| **通知总线（`Notifications` 主题）** | **可以** | 订阅后在命中该通知组时 `hideBalloon()` + `expire()` |

## 5. 实现

新增 `org.cangnova.cangjie.deveco.ide.base.notification.DevecoHostCangjieNoticeSuppressor`
（`modules/ide/base`），订阅 `com.intellij.notification.Notifications`：

```xml
<applicationListeners>
    <listener class="....DevecoHostCangjieNoticeSuppressor"
              topic="com.intellij.notification.Notifications"/>
</applicationListeners>
```

行为：

- 命中条件：`notification.groupId` 以 `Cangjie.Mgmt.Notification` 开头（兼容宿主的
  `CANGJIE_MGMT_NOTIFICATION_EXPIRES_GROUP`），**且**官方插件
  `com.huawei.cangjie-support-plugin` 未安装；
- 命中后 `hideBalloon()` 收起气泡、`expire()` 从通知中心移除，并打一条 info 日志。

**干预边界（刻意保守）**：仅在官方插件确实未安装时撤销。用户自己安装了官方插件时
（那是他的选择），本类不介入——宿主的下载／启用／更新提示保持原样。

## 6. 验证方式

装包重启后打开任意 `.cj` 文件：

- 不再出现「检测到 Cangjie / 请下载 Cangjie 插件」；
- `idea.log` 出现 `Suppressed host Cangjie plugin-management notice: group=Cangjie.Mgmt.Notification, ...`。

若实测仍有瞬时闪现，说明撤销发生在平台创建气泡之后，可改为在
`ApplicationManager.getApplication().invokeLater { notification.expire() }` 前先
`setSuppressShowingPopup(true)`——但该 API 需在 `notify` 之前调用，届时按日志再调。
