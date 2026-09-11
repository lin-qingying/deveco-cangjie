# deveco/ 现状分析与重构差距

> 本文件基于当前代码事实盘点，非目标设计。目标是让读者明确"我们从哪里出发"。

## 1. 现状总览

`deveco/` 是一个独立的 IntelliJ Platform Gradle Plugin 2.x 构建（`settings.gradle.kts`，根项目 `deveco-cangjie`），插件元数据见 [product/src/main/resources/META-INF/plugin.xml](../product/src/main/resources/META-INF/plugin.xml)。

当前角色：**DevEco Studio 官方 Cangjie 插件的"装载壳 + 可观测层"**。它不自己实现语言能力，而是：

1. 构建时把官方 jar（`lib/plugin/cangjie/lib/*.jar`，版本 `5.0.13.200`）以 `runtimeOnly` 打进产物（[product/build.gradle.kts](../product/build.gradle.kts)）；
2. 通过 [deveco-cangjie-official-runtime.xml](../product/src/main/resources/META-INF/deveco-cangjie-official-runtime.xml) 重新注册官方 jar 内的扩展点（`com.huawei.cangjie.*` / `com.huawei.idea.*` / `com.huawei.capabilities.*` / `com.huawei.deveco.cjfmt.*` / `com.huawei.deveco.cjlint.*` / `com.huawei.cangjie.debugger.*` / `com.huawei.cangjie.projectmgmt.*` / `com.huawei.cangjie.sdkmanager.*`）；
3. 插件 ID 与官方**完全相同**（`com.huawei.cangjie-support-plugin`）。

## 2. 现状模块清单（事实）

| 模块 | 内容 | 说明 |
| --- | --- | --- |
| `:product` | [plugin.xml](../product/src/main/resources/META-INF/plugin.xml)、[deveco-cangjie-official-runtime.xml](../product/src/main/resources/META-INF/deveco-cangjie-official-runtime.xml)、[build.gradle.kts](../product/build.gradle.kts) | 唯一插件入口，打包官方 jar + 前端 jar |
| `:modules:core` | `CangjieDevEcoToolWindowFactory`、`DevEcoRuntimeStatus`、`DevEcoMessageBundle`（+`messages/DevEcoMessageBundle.properties`） | 运行时状态自检工具窗（Kotlin 源码仅 3 个文件） |
| `:modules:deveco-bridge` | `DevEcoBridgeMarker` | 占位标记，无实际桥接实现 |
| `:modules:test-support` | 无源码 | 仅 build.gradle.kts |

## 3. 关键事实（构建侧）

- 产物同时装载两份运行时：
  - 官方 jar：`Cangjie-Support-Plugin-5.0.13.200.jar`、`Cangjie-deveco-plugins-5.0.13.200.jar`、`Cangjie-project-mgmt-5.0.13.200.jar`、`Cangjie-SDK-Manager-5.0.13.200.jar`、`Cangjie-dap-client-5.0.13.200.jar`、`cjformat-5.0.13.200.jar`、`cjlint-5.0.13.200.jar`（[product/build.gradle.kts:24-32](../product/build.gradle.kts)）；
  - 本仓库前端 jar：**42 个主仓库模块产物**（[product/build.gradle.kts:36-79](../product/build.gradle.kts)）。
- 三道校验任务：`checkOfficialCangjieRuntime`（官方 jar 必须齐全）、`checkCangjieFrontendRuntime`（前端 jar 必须齐全）、`checkPluginRuntimeClasspath`（禁止打入 IntelliJ Platform 自带 jar）。
- `runIde` / searchable options 依赖 `DEVECO_HOME` 或 `-PdevEcoHome=`；无 DevEco 时退化为 IDEA 基线（`devecoSyncPlatformVersion=2025.3.1`）仅供 Gradle 同步。

## 4. 关键事实（插件描述侧）

`plugin.xml` 关键点：

- ID：`com.huawei.cangjie-support-plugin`（与官方一致 → 宿主内存在冲突风险）；
- Name：`Cangjie DevEco`；Vendor：`Lin_Qing_Ying`；
- `dependencies`：
  - 官方宿主系：`com.huawei.ohos`、`com.huawei.deveco.hvigor`、`com.huawei.codelinter`；
  - IntelliJ 系：`com.intellij.modules.platform`、`lang`、`xml`、`vcs`、`xdebugger`、`json`、`com.intellij.copyright`、`org.jetbrains.plugins.terminal`；
- 扩展：仅一个自有工具窗 `CangjieDevEco`（`CangjieDevEcoToolWindowFactory`）+ `xi:include` 官方运行时 XML。

`deveco-cangjie-official-runtime.xml` 重新注册的官方能力类别（事实）：

- 语言服务：parser definition、syntax highlighter、completion、semantic highlights、signature help、type hierarchy、rename、find usages、call hierarchy、documentation、goto declaration、external annotator、folding、brace matcher、commenter、live template 上下文等；
- DevEco 专属扩展点：`com.huawei.deveco.projectmodel.ohos`（projectInit / preSync / syncModule / postSync / syncProject）、`com.huawei.deveco.hvigor`（filterFactory）、`com.huawei`（templateProvider / renderInitTemplate / projectNodeProvider）、`com.huawei.cangjie`（updateProvider：`CangjieBuildUpdateImpl`）、`com.huawei.ohos`（harmonyDebugger：`CangjieOpenHarmonyDebugger`/`CangjieDualOpenHarmonyDebugger`）、`com.huawei.codelinter`（`CjlintEngine`）、`JavaScript`（`CjBuildProfileSchemaProviderFactory`）；
- Action：GotoImplementation、New Cangjie File、Extract/Introduce 重构、数据断点、ReformatCode 等。

## 5. 与目标形态的差距（结论）

目标：**独立插件，不装载官方 jar，基于本仓库前端做语义分析**。

| 维度 | 现状 | 目标 | 差距性质 |
| --- | --- | --- | --- |
| 官方 jar 依赖 | 7 个官方 jar `runtimeOnly` | 零依赖 | 必须移除 |
| 插件 ID | 与官方相同，宿主冲突 | 独立 ID（如 `org.cangnova.cangjie.deveco`） | 必须变更 |
| 官方扩展点 | 搬运官方类全量重注册 | 不复用官方类；自行实现各 DevEco 扩展点 | 必须重写 |
| 语义引擎 | 官方 jar 内 LSP 客户端 | 本仓库 Analysis API / CFIR（`intellij-ide` 同款方式） | 必须新建 |
| 自有代码量 | 3 个 Kotlin 文件 | 全覆盖语言 + 工程 + 运行 + 调试 | 必须新建 |
| DevEco 特有集成 | 间接通过官方 jar | 直接对接 `com.huawei.*` 扩展点 | 必须新建 |
| 前端接入 | 前端 jar 与官方 jar 混装 | `includeBuild("../")` + dependency substitution 直连源码 | 对齐 intellij-ide 模式 |

## 6. 保留资产

以下现状资产在重构后仍可复用或作为参考：

- `DevEcoRuntimeStatus` 的自检思路（能力/资源/项目标记快照）——重构初期可保留为"装载健康度"窗口，后续演进为"语义引擎状态"窗口；
- `checkPluginRuntimeClasspath` 校验逻辑——继续防止误打平台 jar；
- 插件 ID 冲突本身是一个明确的信号：重构期间必须同步处理官方插件共存或替换策略；
- 前端模块清单与 `devecoUseSourceFrontend`/`includeBuild("../")` 替换机制（与 `intellij-ide/settings.gradle.kts` 的一致性需要统一）。