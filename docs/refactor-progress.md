# deveco/ 重构进度

> 记录 [migration-plan.md](migration-plan.md) 各阶段的落地情况。以代码事实为准，只记"已完成/在办/遗留"，不重复设计细节。

## 阶段状态（2026-09-12 与 migration-plan.md 对账）

| 阶段 | 状态 | 已落地 | 遗留（完成标准差距） |
| --- | --- | --- | --- |
| 0 准备 | 完成 | 官方插件只读镜像、构建基线 | — |
| 1 去官方化脚手架 | 完成 | 移除 7 个官方 jar；插件 ID `org.cangnova.cangjie.deveco`；三道产物校验；实机装载零官方类残留 | — |
| 2 语言壳与语义链路 | 大部分完成 | 文件类型 / parser / 高亮 / 配色 / 折叠 / 括号匹配；Analysis API provider 工厂、CFIR session、诊断高亮；导航策略 / find usages / references；格式化 | 类型层级、调用层级、文档悬浮未做；"与 intellij-ide 同基线测试样例"未提炼 |
| 3 鸿蒙工程模型与同步 | 大部分完成 | build-profile/module/oh-package 解析 + 整工程扫描 + 依赖图；宿主同步 EP（projectInit/preSync/syncModule/postSync）；鸿蒙 JSON5 Schema 校验；cjpm 侧已随 package-manager/intellij-ide 移植 | **端到端验证缺失**（未在 DevEco 打开真实鸿蒙工程验证同步）；模块依赖 → Analysis session 映射深化 |
| 4 构建与运行 | 大部分完成 | `domain:toolchain`（SDK 模型 + Registry + hvigor 环境注入）；`com.huawei.deveco.build` compileBuildListener；`ide:run`（cjpm 运行配置 / 构建事件 / OutputParser）| **HAP 构建链路未实测**（从 IDE 触发 HAP 构建 + 构建事件可视化的完成标准未验证） |
| 5 调试 | 部分完成（注意范围差异） | 已移植 intellij-ide 的 debugger-api / dap / proto（cjpm·CLI 侧自研 DAP 调试器、行/地址断点、内存视图、LLDB 控制台）| **`com.huawei.ohos` harmonyDebugger（鸿蒙设备/模拟器调试）未实现**——阶段完成标准"设备断点调试可用"未达成 |
| 6 高级能力与差异化 | 部分完成 | 宏展开 IDE 集成（ide:macro 全量）；LSP4IJ 客户端壳 | 重命名 / 类型层次 / 调用层次 / 文档悬浮；HarmonyOS 页·Ability·HAR 生成向导；Harmony 资源语义；dts2cj / profiler |
| 7 清理与发布 | 未开始 | 发布 zip 产出与描述符校验工具已具备 | `migr-*` 阶段 tag 一个未打；安装文档 / PROJECT_STRUCTURE.md / AGENTS.md；CI |
| 全量验收 | 未达成 | — | "全新环境：建工程 → 编码 → 构建 HAP → 设备调试"闭环未跑通 |

**冒烟发现的缺陷（本轮待修）**：Disposer 泄漏 ×2（`CangJieProjectSettingsPanel` / `CjNewProjectPanel`，peer 未 dispose）；261 下 `ide:base:test` 平台测试收尾悬挂。

## 迭代记录

### 2026-09-11 · 阶段 3：鸿蒙 JSON5 配置的 JSON Schema 校验

**目标**：落地 [migration-plan.md](migration-plan.md) 阶段 3 完成标准之一"`build-profile.json5` 有 JSON Schema 校验（自实现 Provider）"，对齐 [capability-map.md](capability-map.md) #16。

**改动**：

- 新增 `modules/ide/base/.../deveco/schema/`：
  - `HarmonySchemaKind`：配置文件 → schema 映射；工程根与模块目录下同名的 `build-profile.json5` 用纯路径判定 `accepts(fileName, parentPath, projectBasePath)` 区分；`matches(project, file)` 为 IDE 适配。
  - `HarmonyJsonSchemaFileProvider`：平台 `JsonSchemaFileProvider` 实现，schema 经 classpath 资源解析并缓存。
  - `DevEcoHarmonyJsonSchemaProviderFactory`：平台 `JsonSchemaProviderFactory` 实现，逐 `HarmonySchemaKind` 产出 provider。
- 内置四份 schema（`modules/ide/base/src/main/resources/schema/`）：工程 `build-profile.json5`、模块 `build-profile.json5`、`module.json5`、`oh-package.json5`。
- `product/.../plugin.xml` 注册 `JavaScript.JsonSchema.ProviderFactory`（`defaultExtensionNs="JavaScript"`）。
- `modules/ide/base/build.gradle.kts` 增加 `bundledPlugin("com.intellij.modules.json")`（宿主提供，不随插件打包）与测试期 Jackson。
- 冒烟测试 `DevecoHarmonyJsonSchemaProviderTest`：文件识别规则 + schema 的 JSON 结构。

**与设计文档的偏差**：架构文档将 JSON Schema Provider 划归 `domain:project-model`，但该扩展点是 IDE 扩展点（依赖 `com.jetbrains.jsonSchema.*`），故落在 `ide:base`，`domain:project-model` 维持"纯 Kotlin、不依赖宿主"的定位。

**验证**：`./gradlew :modules:ide:base:test`（离线、`-Pkotlin.compiler.execution.strategy=in-process`）。

### 2026-09-11 · 阶段 3：整工程扫描与模块依赖图

**目标**：把工程模型从"单文件解析"推进到"整工程扫描"，为阶段 3 完成标准中的"语义分析能解析工程内模块依赖"提供数据基础。

**改动**：

- `modules/domain/project-model`（纯 Kotlin，可独立单测）：
  - `HarmonyProjectSnapshot.kt`：`HarmonyModuleBuildProfile` / `HarmonyLocalDependency` / `HarmonyScannedModule` / `HarmonyProjectSnapshot`（含 `localDependencyEdges`）。
  - `HarmonyProjectScanner`：按 `build-profile.json5 → modules[].srcPath → 各模块 module.json5 / oh-package.json5` 扫描；把 `file:` 依赖解析为工程内模块依赖；缺目录/无法匹配的依赖记入 `issues`。
  - `HarmonyProjectModelParser`：新增 `parseModuleBuildProfile`；显式关闭 `FAIL_ON_UNKNOWN_PROPERTIES`（真实工程文件含大量未建模字段，原配置会静默回退默认值）。
- `modules/deveco-bridge`：
  - `DevEcoProjectModelCache`（main sourceSet，无宿主依赖）：缓存工程快照。
  - `DevecoCangjiePreSync`（hostSync）：preSync 阶段执行扫描并写入缓存，日志输出模块数与依赖边数。

**验证**：`./gradlew :modules:domain:project-model:test :modules:ide:base:test :product:buildPlugin`（离线、`-Pkotlin.compiler.execution.strategy=in-process`）。

### 2026-09-11 · 阶段 4：工具链（SDK/hvigor 定位与环境注入）

**目标**：落地 `modules:domain:toolchain` 与宿主 `com.huawei.deveco.hvigor` 扩展点自实现（capability #17）。

**依据**：宿主 `hvigor-support` 插件声明的 EP（`filterFactory`/`extendEnvProvider`，接口 `com.huawei.hvigor.api.*`）与本机 DevEco 6.1 实测安装布局；官方对应实现为 `CangjieBuildEnvImpl` / `CangjieBuildFilterFactory`（`external/.../sdk-mgmt`），本实现只对齐语义、不复用其类。

**改动**：

- 新增 `modules/domain/toolchain`（纯 Kotlin，仅 stdlib + 文件系统，可独立单测）：
  - `DevEcoInstallLayout`：探测 DevEco 安装目录（`sdk/default/{openharmony,hms}`、`tools/{node,hvigor,ohpm}`、`jbr`），缺失项记入 `issues`。
  - `HarmonyProjectToolchainConfig`：读 `local.properties`（`sdk.dir`/`hwsdk.dir`/`nodejs.dir`）与 `hvigor/hvigor-config.json5` 的 `hvigorVersion`；**不用 `java.util.Properties`**（会把 Windows 路径反斜杠当转义符），改为按行解析。
  - `HvigorEnvironmentResolver`：组合安装布局 + 工程配置，产出 `DEVECO_SDK_HOME` / `NODE_HOME` / `OHPM_HOME` / `HVIGOR_HOME` / `JAVA_HOME` 与前置 `PATH`（不覆盖原 PATH）。
  - `CangjieSdkLocator`：`DEVECO_CANGJIE_SDK_PATH` → `CANGJIE_HOME` → 安装目录候选。
- `modules/deveco-bridge`（hostSync，对真实宿主编译）：
  - `DevEcoCangjieBuildEnvProvider`（`HvigorExtendEnvProvider`）：注入 `DEVECO_CANGJIE_CONFIG_PATH` / `DEVECO_CANGJIE_PLUGIN_ENABLED` / `DEVECO_HVIGOR_CANGJIE_PLUGIN`（存在时）/ `DEVECO_CANGJIE_SDK_PATH`（可解析时）。
  - `DevEcoCangjieBuildFilterFactory` + `DevEcoCangjieBuildOutputFilter`（`HvigorFilterFactory`）：把 hvigor 控制台 `==> <path>:<line>:<col>` 诊断行解析为文件跳转。
    - 不使用 `AbstractFileHyperlinkFilter`——它位于 IDE 产品 jar（`app.jar`），不在平台 API 编译类路径上。
- `settings.gradle.kts` 注册新模块；`modules/deveco-bridge/build.gradle.kts` 增加 toolchain 依赖与宿主 `plugins/hvigor-support/lib/hvigor-support-*.jar` 编译依赖；`product/.../plugin.xml` 注册两个 hvigor 扩展点。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:domain:project-model:test` | 9 测试 0 失败 |
| `:modules:domain:toolchain:test` | 10 测试 0 失败 |
| `:modules:ide:base:test` | 11 测试 0 失败 |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |
| `:modules:deveco-bridge:compileKotlin -PdevEcoHome=…`（联网） | BUILD SUCCESSFUL（hostSync 对真实 DevEco 6.1） |

### 2026-09-11 · 阶段 4：移植 intellij-ide 的仓颉 SDK 模型

**目标**：按"不盲创、先移植"的约定，把 `intellij-ide/modules/domain/toolchain` 的仓颉 SDK 模型移植进本仓库，替换先前自创的 `CangjieSdkLocator`。

**来源**：`../intellij-ide/modules/domain/toolchain/src/main/kotlin/org/cangnova/cangjie/toolchain/**`（Apache-2.0，保留原始许可头）。

**改动**：

- 新增（移植）：
  - `CangJieSdkVersion`、`utils/SdkVersionParser`（解析 `cjc --version` 输出、生成 SDK id/name）
  - `env/CangJieEnv`（按 OS 拼 `CANGJIE_HOME` / `PATH` / `LD_LIBRARY_PATH` / `DYLD_LIBRARY_PATH`）+ `getArchName()`
  - `api/CjSdk`（`binPath` / `stdlibPath` / `getExecutable` / `macroLibExtension` / `getEnvironment`）
  - `api/CjSdkDetector` + `impl/CjSdkDetectorImpl`（`requiredExecutables = [cjc]`、版本探测）
  - `api/CjSdkDiscoverer` + `impl/CjSdkDiscovererImpl`（环境变量 / 常见安装位置 / 用户主目录）
- 删除自创的 `CangjieSdkLocator` 及其测试；`DevEcoCangjieBuildEnvProvider` 改为经
  `CjSdkDetector` / `CjSdkDiscoverer` 解析仓颉 SDK。
- `modules/domain/toolchain/build.gradle.kts` 改为平台感知模块（与 intellij-ide 一致：domain 模块依赖平台）。
- `product/.../plugin.xml` 新增两个扩展点（`org.cangnova.cangjie.toolchain.sdkDetector` /
  `sdkDiscoverer`）与默认实现注册。

**待办（下一功能）**：`api/CjSdkRegistry` + `impl/CjSdkRegistryImpl`（持久化 `cangjie-sdks.xml`）、
`api/CjProjectSdkConfig` + `impl/CjProjectSdkConfigImpl`（项目 SDK 配置 + 变更 topic）。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:domain:toolchain:test` | 12 测试 0 失败（DevEcoToolchainTest 7 + CangJieSdkModelTest 5） |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |
| `:modules:deveco-bridge:compileKotlin -PdevEcoHome=…`（联网） | BUILD SUCCESSFUL |

### 2026-09-11 · 阶段 4：移植 SDK 注册中心与项目 SDK 配置服务

**来源**：`../intellij-ide/modules/domain/toolchain/{api,impl}`。

**改动**：

- 新增（移植）：`api/CjSdkRegistry` + `impl/CjSdkRegistryImpl`（应用级服务，`@State` 持久化到
  `cangjie-sdks.xml`，缓存 + 路径归一化查询 + 刷新）、`api/CjProjectSdkConfig`（含
  `CANGJIE_PROJECT_SDK_CONFIG_TOPIC` 变更广播）+ `impl/CjProjectSdkConfigImpl`（项目级服务，
  `cangjie-project-sdk.xml`）。
- `product/.../plugin.xml` 注册 `applicationService` / `projectService`。
- 新增工具链测试 descriptor `modules/domain/toolchain/src/test/resources/META-INF/plugin.xml`
  （注册扩展点与两个服务），新增 `CjSdkRegistryTest`（注册/注销 SDK 路径、项目 SDK 配置读写与解析）。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:domain:toolchain:test` | 14 测试 0 失败（+ CjSdkRegistryTest 2） |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |
| `:modules:deveco-bridge:compileKotlin -PdevEcoHome=…`（联网） | BUILD SUCCESSFUL |

### 2026-09-11 · 阶段 4：宿主编译构建生命周期监听（compileBuildListener）

**依据**：宿主扩展点 `com.huawei.deveco.build`（接口
`com.huawei.deveco.build.ohos.api.CompileBuildListener`，位于
`plugins/openharmony/lib/build-system-*.jar`），方法 `buildStart(Project)` / `buildEnd(Project, boolean)`
/ 默认 `buildEndForClean(Project, boolean)`；官方实现为 `CangjieRunBuildListener`（`external/.../project-mgmt`），
本实现只对齐生命周期语义、不复用其类。

**改动**：

- 新增 `modules/deveco-bridge`（hostSync）`bridge/buildsystem/DevEcoCangjieCompileBuildListener`：
  记录构建开始/结束/clean；构建结束与 clean 后使工程模型缓存失效
  （构建可能改写 build-profile / hvigor 配置，下次读取重新扫描）。
- `DevEcoProjectModelCache` 新增 `invalidate(projectPath)`。
- `product/.../plugin.xml` 注册 `com.huawei.deveco.build` 的 `compileBuildListener`；
  `deveco-bridge/build.gradle.kts` 增加宿主 `plugins/openharmony/lib/build-system-*.jar` 编译依赖。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:deveco-bridge:compileKotlin -PdevEcoHome=…`（联网） | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 基础设施：建立 `modules/foundation`（移植核心子集）

**依据**：`../intellij-ide/modules/foundation`（Apache-2.0，保留原始许可头）。`ide:run` / `package-manager` 等
后续移植模块均依赖它，故先行建立。

**改动**：

- 新建 `modules/foundation`（平台感知模块；`compileOnly` 上游 `psi` jar 以取得 `AbstractCangJieBundle`）。
- 移植（第一批，均为无第三方依赖者）：`CjConstants`、`result/CjResult`、
  `messages/CangJieBundle`（+ `CangJieBundle.properties` / `_zh_CN.properties`）、
  `utils/{Strings,fileUtils,pathUtil,addToStdlib}`。
- `settings.gradle.kts` 注册模块；`product/build.gradle.kts` 纳入 `implementation`。
- 新增 `FoundationUtilsTest`（`collapseSpaces` / `join` / `substringWithContext` / bundle 资源打包）。

**后续**：按需继续移植 `task/*`、`process/*`、`facet/*`、`projectStructure/*`、`namedpipe/*`
（facet/JPS 属 cjpm 场景，DevEco 侧按需取舍）。

**第二批（同批次提交）**：`utils/` 其余文件全部纳入 —— `AsyncValue`、`Collections`、`GenericPsiUtils`、
`Graph`、`ImmutableMap`（引入 vavr）、`ReflectionUtil`、`RegitsryUtil`、`SmartSet`、`applicationUtils`、
`concurrent`、`pluginVersionUtil`、`psiUtil`、`utils`、`jsonSchema/SimpleJsonSchemaFileProvider`
（引入 `bundledPlugin("com.intellij.modules.json")`）。

**第三批（同批次提交）**：`task/`、`process/`、`project/`、`projectStructure/`、`config/`、`configurable/`、
`facet/`、`ide/base/facet/` 全部纳入；补齐上游 `psi` / `common` / `analysis:analysis-api` /
`analysis:analysis-api-platform-interface` 编译依赖；补 `CangJieIdeBundle` / `CangJieStyleBundle` /
`CangJieUiBundle` 消息资源与 JPS ServiceLoader 文件。
未纳入：`namedpipe/*`（依赖 okio + kotlin-logging + jna，待 debugger 阶段再引入依赖后移植）。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:foundation:test` | 4 测试 0 失败 |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · UX：建立 `modules/ide/ux`（移植图标与通知）

**依据**：`../intellij-ide/modules/ide/ux`（仅依赖 foundation，667 行 + 图标资源）。

**改动**：整体移植 `icon/*`（`CangJieIcons` / `CjpmIcons` / `CangJieBaseResourcesIcons`）、
`notifications/*`（`CjNotifications` / `CjNotificationProvider` / `CompileDriverNotifications` /
`CangJieCompilerBundle`）与 `icons/` 资源；`compileOnly` 上游 `psi` jar（`AbstractCangJieBundle`）；
`settings.gradle.kts` 注册模块并纳入 `product` 依赖。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:ide:ux:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 调试器：建立 `modules/ide/debugger-api`

**依据**：`../intellij-ide/modules/ide/debugger-api`（8 文件 / 1116 行）。`ide:run` 的依赖之一。

**改动**：整体移植 `debugger/{DebuggerProvider,RunParameters,configurable/DebuggerConfigurable,
toolchain/{CjDebuggerToolchainService,DebuggerIndexFetcher},util/File}` 与
`ide/debugger/CodeFragmentContextTuner`（含 impl）；资源 `messages/DebuggerBundle*.properties`。
依赖 foundation / domain:toolchain / domain:project-model / ide:base，`compileOnly` 上游 psi+common。
`product/.../plugin.xml` 注册 `projectConfigurable`（暂挂 `groupId="language"`，原 `parentId="language.cangjie"`
待 `ide:project` 移植后恢复）与 `CodeFragmentContextTuner` applicationService。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:ide:debugger-api:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 调试器：建立 `modules/ide/debugger-dap`

**依据**：`../intellij-ide/modules/ide/debugger-dap`（43 文件 / 8306 行，依赖 `libs.lsp4j.debug`）。

**改动**：整体移植 DAP 会话（`debugger/dap/**`：session、client、ui、breakpoint 等）与消息资源；
依赖 foundation / domain:toolchain / domain:project-model / debugger-api / ide:base；
`product/.../plugin.xml` 注册 `xdebugger.breakpointType`（`CangJieLineBreakpointType`）与
`DebugSessionCoordinator` projectService。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:ide:debugger-dap:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 阶段 4：建立 `modules/ide/run`（运行/构建）

**依据**：`../intellij-ide/modules/ide/run`（33 文件 / 5038 行）。依赖链
`foundation → domain:{toolchain,project-model} → ide:{ux,base}`，其中 `domain:project-model` 已先行移植。

**改动**：

- 新建 `modules/ide/run`，整体移植（暂未纳入 `debugger/runconfig/CjDebugRunner*` —— 依赖尚未移植的
  `ide:debugger-proto`，待其落地后补）：
  - 运行配置：`CangJie{Command,Program}RunConfiguration{,Type,Producer}`、`CangJieRunConfigurationBase`
  - 构建：`CangJieBuild{Adapter,EventsConverter,Manager,OutputParser,SessionsQueueManager,TaskRunner}`、
    `build/CjBuildTaskProvider`、`service/CjBuildTaskManager`
  - 执行：`CangJieCommandRunner` / `CangJieProgramRunState` / `target/{CjLanguageRuntimeType,...}`
- `product/.../plugin.xml` 注册 4 个 `org.cangnova.cangjie.run.*` 扩展点与
  configurationType / producer / programRunner / stepsBeforeRunProvider /
  executionTargetLanguageRuntimeType / projectTaskRunner / notificationGroup / projectService。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:ide:run:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 工程集成：建立 `modules/ide/project`

**依据**：`../intellij-ide/modules/ide/project`（58 文件 / 8167 行），依赖链
`foundation → domain:{toolchain,project-model} → ide:{ux,run,base}`（均已移植）。

**改动**：

- 新建 `modules/ide/project`，整体移植：工程发现/同步（`project/{listener,service,wizard}`）、
  工具窗与动作（`project/ui/*`）、SDK 下载（`ide/project/structure/download/*`）、
  `CangJieConfigurable`（设置页组 `language.cangjie`）、宏文件 treeStructureProvider。
- 补 `ide:base`：`task/AbstractForegroundTask`、`ide/base/analysis/builtins/BuiltinsDecompiledDocumentRefresher`
  （`compileOnly` 增加上游 `:analysis:decompiled:decompiler-to-psi`）。
- `product/.../plugin.xml` 注册 7 个扩展点、com.intellij 扩展（含 `language.cangjie` 设置组、
  `CangJie Projects` 工具窗、registryKey、`CjProjectsService`）、`sdkDownload`、
  `CjProjectConfigurationListener` 监听与 `CangJie.CjProject` 动作组；
  恢复 DebuggerConfigurable 的 `parentId="language.cangjie"`。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:ide:base:compileKotlin` / `:modules:ide:project:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 遥测：建立 `modules/domain/telemetry`

**依据**：`../intellij-ide/modules/domain/telemetry`（19 文件 / 1918 行，仅依赖 foundation），为
`ide:debugger-proto` 的前置依赖。

**改动**：整体移植（api / data / error / impl / performance / sender / ui / startupActivity）+ 消息资源；
`product/.../plugin.xml` 注册两个 notificationGroup、`applicationConfigurable`（tools 下）、
postStartupActivity、4 个 applicationService 与 2 个 action。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:domain:telemetry:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 调试器：建立 `modules/ide/debugger-proto`（proto 调试器）

**依据**：`../intellij-ide/modules/ide/debugger-proto`（136 文件 / 28258 行 + 4 个 `.proto`）。
其构建约定 `cangjie.intellij-module-protobuf` 实质为 `cangjie.intellij-module` + `com.google.protobuf`（0.9.4），
本仓库直接在模块 build 中声明 protobuf 代码生成（protoc 3.24.4 / grpc 插件 1.58.0）。

**改动**：

- 新建 `modules/ide/debugger-proto`：DAP/protobuf 会话、断点（行/地址）、内存视图（vfs/editor/语言高亮）、
  LLDB 控制台（文件类型/parser/补全）、设置页；依赖 foundation / domain:{telemetry,toolchain,project-model} /
  debugger-api / ide:base，引入 `libs.bundles.protobuf` 与 pty4j 0.13.11。
- `product/.../plugin.xml` 内联 `protodebugger.xml` 的扩展与动作（两种 breakpointType、内存视图
  editor/vfs/fileType/parser、typedHandler、LLDB 语言、`language.cangjie.debugger.protobuf` 设置页、内存视图动作）。
- 补齐 `ide:run` 的 `debugger/runconfig/{CjDebugRunner,CjDebugRunnerUtils}` 并注册 `CjDebugRunner`
  programRunner（`ide:run` 增加 debugger-api/dap/proto 依赖）。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:ide:debugger-proto:compileKotlin` | BUILD SUCCESSFUL |
| `:modules:ide:run:compileKotlin`（含 CjDebugRunner） | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 包管理：建立 `modules/domain/package-manager`

**依据**：`../intellij-ide/modules/domain/package-manager`（48 文件 / 7401 行）。

**改动**：

- 整体移植 cjpm：`config/toml|lock`（parser/differ/merger/validator）、`dependency`（resolver /
  packageManager / repositoryProvider）、`build`、`run`、`project`、`toml`（fileType/completion/inspection/
  jsonSchema）、`wizard`、`actions`；消息资源 CJPMConfigInspectionBundle / CjpmBundle。
- `product/.../plugin.xml`：新增 `<depends>org.toml.lang</depends>`；注册 projectProvider /
  moduleBuilderProvider / buildSystemId / commandProvider、TOML `cjpm.lock` fileType、
  TOML completion/inspection、cjpm toml JSON Schema、dependency 三扩展点实现、run 三扩展点实现。
- 补 `domain:toolchain`：移植 `command/commandLine.kt`（ToolchainCommandLine / toGeneralCommandLine /
  runProcess 等，依赖 foundation 的 CjResult），并为其增加 `:modules:foundation` 依赖。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:domain:toolchain:compileKotlin` / `:modules:domain:package-manager:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 宏：建立 `modules/ide/macro`

**依据**：`../intellij-ide/modules/ide/macro`（39 文件 / 7002 行）。

**改动**：

- 整体移植：`macro/{server,server/protocol,compiler,service,pipeline,cache,psi,configurable,ui}`；
  消息资源 CangJieMacroBundle(.properties/_zh_CN)。
- 引入 FlatBuffers 生成类 `MacroMsgFormat`（17 个 Kotlin 生成文件，源为上游 `flatbuffers-gen` 的
  `bin/main/MacroMsgFormat`，schema 无命名空间 → 默认包）；依赖 `com.google.flatbuffers:flatbuffers-java:25.2.10`。
- 剔除 `CjMacroExpansionLineMarkerProvider`：上游引用了 psi 制品中尚不存在的
  `CangJieMacroDeclarationShortNameIndex`（上游 WIP），对应注册一并跳过。
- `product/.../plugin.xml`：注册 2 个扩展点（macroExpansionProviderFactory / macroDeclarationLocator）、
  宏设置页、6 个 projectService、registryKeys、两个提供者工厂 + 声明定位器、宏管线两个 projectListener。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:ide:macro:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · LSP：建立 `modules/ide/lsp`（可选 LSP4IJ 客户端壳）

**依据**：`../intellij-ide/modules/ide/lsp`（14 文件 / 2749 行，基于 LSP4IJ 0.19.2）。
架构定位：仅承载外部服务对接，非语义主链路（语义走 Analysis API + CFIR）。

**改动**：

- 整体移植：`lsp4ij/*`（semanticTokens colors、sync 监听、run/debug 命令动作）与
  `configurable/{CangJieLanguageServer,CangJieLsp,CangJieAstAnalyzer}Configurable`。
- 补 `ide:base`：`highlighter/CangJieHighlightingColors` typealias 桥（历史包名 →
  上游 `codeinsight.highlighting` 制品的新包名，与上游 ide:base 一致）。
- `product/.../plugin.xml`：注册 3 个 LSP 设置页、psiStructureViewFactory / parameterInfo、
  LSP4IJ 的 semanticTokensColorsProvider + languageMapping、同步监听与 2 个动作。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:ide:lsp:compileKotlin` | BUILD SUCCESSFUL |
| `:product:buildPlugin`（离线） | BUILD SUCCESSFUL |

### 2026-09-12 · 构建：统一平台基线，解除 DevEco 宿主构建阻塞

**问题**：`intellijPlatform { local(DevEco) }` 在 IDE 描述符缓存冷启动时必然失败 ——
DevEco 6.1 的 `product-info.json` 缺少 `bundledPlugins` 字段，plugin-structure 解析抛
`NullPointerException: parameter bundledPlugins is null`（此前能编通只是缓存仍热，干净环境不可复现）。

**方案（不触碰 DevEco 安装目录，只改 deveco/）**：

- 所有模块的平台统一使用 fallback 基线 `intellijIdea(devecoSyncPlatformVersion)`，
  不再用 `devEcoHome` 切换 `local(DevEco)`；
- 宿主专属能力仍以 **file 依赖**接入：`deveco-bridge` 的 hostSync 源集继续按 `devEcoHome`
  注入 `plugins/openharmony/lib/{ohos-project-model,build-system}-*.jar`、
  `plugins/hvigor-support/lib/hvigor-support-*.jar`；
- `searchableOptions` 任务恒关（其依赖真实宿主 IDE）；`runIde` 恒开（跑在 fallback 沙箱，
  可验证语言壳/宏/运行配置，宿主 EP 不可用）。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:product:buildPlugin`（离线，fallback 基线） | BUILD SUCCESSFUL |
| `:modules:deveco-bridge:compileKotlin -PdevEcoHome=…`（hostSync 对宿主 jar） | BUILD SUCCESSFUL |
| `:product:buildPlugin -PdevEcoHome=…`（宿主模式全量打包） | **BUILD SUCCESSFUL**（此前必失败） |

### 2026-09-12 · 校验：新增插件描述符完整性检查，修复两处产物缺陷

**新增** `tools/check-plugin-descriptor.py`：解包 buildPlugin 产物，校验 plugin.xml 可解析、
所有类引用（implementation/serviceImplementation/instance/class/factoryClass/serviceInterface/
interface）均能在打包 jar 中找到、自定义扩展点均已声明；平台/宿主/LSP4IJ 等外部前缀按白名单跳过。

**据其发现并修复两处会导致插件无法加载的缺陷**：

1. `product/.../plugin.xml`：CJPM 运行扩展块 `<extensions>` 未闭合，导致其后全部
   com.intellij 扩展被并进 `org.cangnova.cangjie.run` 命名空间（XML 仍 well-formed，
   但 IDE 加载时报未知扩展点）。已补闭合并复核 11 个扩展块归属。
2. `deveco-bridge` 的宿主内置插件 jar（ohos-project-model / hvigor-support / build-system）
   误用 `implementation` 被打进插件 lib，与 DevEco 宿主自身副本冲突（重复类 / 重复扩展点声明）。
   已改 `compileOnly`（运行时由宿主提供）。

**验证记录**

| 产物 | 检查结果 |
| --- | --- |
| 宿主模式 `-PdevEcoHome` zip | 231 个类引用 228 本地全命中、扩展点全部已声明、无宿主 jar 混入 |
| fallback zip | 仅 7 个 hostSync 类缺失（该模式不编译 hostSync，属预期） |

### 2026-09-12 · 基线对齐：平台切到 2026.1.1（build 261），与 DevEco 6.1 宿主一致

用户指出 DevEco 6.1 基于 IntelliJ Platform 2026.1（build 261，`build.txt` = DS-261.23567…），
而原 fallback 基线 2025.3.1（253）存在 API 保真缺口。已将 `devecoSyncPlatformVersion` 升到 2026.1.1、
`pluginSinceBuild` 243→261；Gradle 缓存经 `GRADLE_USER_HOME=.gradle-home`（gitignore）落在 D 盘，绕开 C 盘满的问题。

**261 适配（两处）**：

- `ide:run` 的 `run/compat/BuildEventsCompat.kt`：261 起 `BuildEvents` 工厂改为
  `start(id, message)` / `finish(id, message, result)` / `fileMessage(message, kind, filePosition)` /
  `output(message)`（必填参数入构造，`withId`/`withMessage`/`withStartId`/`withKind` 移除），
  兼容层按新签名重写；OutputBuildEvent 的 stdout/stderr 改用 `ProcessOutputType` 表达。
- `ide:project` 的 `sdkdownloaddialog.kt`：261 起 `myAccessor.getText()` 返回 `@Nullable`，两处改安全调用。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:product:buildPlugin`（261 基线） | BUILD SUCCESSFUL |
| 四模块测试（261 基线） | 38 测试 0 失败（按 test-results XML） |
| `:modules:ide:base:test` 任务收尾 | ⚠️ 平台测试任务在 261 上收尾悬挂（>20min 无输出，已终止）；测试结果 XML 已全部产出，需后续排查 |

### 2026-09-12 · 方案 B：DevEco 宿主副本落地，runIde 可直接打开 DevEco Studio

- 复制 DevEco 安装（排除 sdk/ 6.9G、tools/ 967M，约 3.9G）到 `deveco/.host/devEco-studio/`（gitignore），
  仅给**副本**的 `product-info.json` 顶层补 `"bundledPlugins": []`，原安装目录零改动。
- `gradle.properties` 设 `devEcoHome=D:/code/intellij/cangjie/deveco/.host/devEco-studio`（默认宿主模式）。
- 全部模块恢复条件式 `local(devEcoHome)`；`bundledPlugin(...)`（json/toml）在宿主模式改为
  `compileOnly(fileTree(plugins/{json,toml}/lib, include("*.jar","modules/*.jar")))`
  （DevEco 的插件类拆在 `lib/modules/*.jar`，直接 fileTree 只含 `*.jar` 会漏）。
- **遗留坑**：被杀掉的历史运行遗留的 JVM 会把模块 jar 以内存映射方式占用，
  `composedJar` 报 "请求的操作无法在使用用户映射区域打开的文件上执行" —— 清掉遗留 JVM 后重跑即可。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:product:buildPlugin`（DevEco 副本平台，261） | BUILD SUCCESSFUL（7m04s） |
| `tools/check-plugin-descriptor.py` | 231 类引用 228 本地全命中、扩展点全声明 |

### 2026-09-12 · 修复 IDE Gradle 同步失败（testFramework "List is empty."）

用户报告 IDE 同步失败：`:product:testCompileClasspath` 解析报 `List is empty.`。
根因：**DevEco 安装不含 `lib/testFramework.jar`**（JetBrains 新发行版同样不带），而
`testFramework(TestFrameworkType.Platform)` 对 `local(DevEco)` 就是解析该 jar → 空列表。
CLI 构建/编译不解析 test 配置，所以之前没暴露；IDE 同步会解析全部配置而失败。

**修复**：所有模块的 `testFramework(...)` 门控为 `if (!devEcoHome.isPresent)`——
fallback（IDEA 基线）保留测试框架；宿主模式下 test 配置不再解析该构件，同步可通过。
代价：宿主模式下 `domain:toolchain` / `ide:base` 的平台 fixture 测试（BasePlatformTestCase）
无法编译执行——这两类测试需在 fallback 模式跑（注释 devEcoHome 后执行），后续可改为
显式引入 maven 版 `com.jetbrains.intellij.platform:test-framework`。

**验证**：默认环境（~/.gradle，C 盘）`./gradlew :product:buildPlugin` BUILD SUCCESSFUL——
即 IDE 同步的解析条件已满足。

### 2026-09-12 · 编辑器智能动作（差距分析第 2 项部分补齐）

对照 `docs/official-plugin-gap-analysis.md`（官方 lsp-client 缺口），补齐**本地路线可覆盖**的编辑辅助：
移植上游 ide:base `ide/editor` 包——`CangJieTypedHandler` / `CDocTypedHandler` / `CangJieRawStringTypedHandler`、
`CangJieBackspaceHandlerDelegate` / `CangJieRawStringBackspaceHandler` / `CangJieStringTemplateBackspaceHandler`、
`CangJieQuoteHandler`（fileType CangJie）、`CangJieMultilineStringEnterHandler`（order before EnterBetweenBraces）。
plugin.xml 新增「编辑器智能动作」扩展块；`ide:base` 补 `:modules:foundation` 依赖（safeAs）。

**暂缓**：文档悬浮（platform.backend.documentation.*）——依赖上游 CDoc 渲染子系统、
`-Xcontext-parameters` 实验特性与 psi `mainReference` 扩展，需单独立项。

**验证记录**：`:product:buildPlugin`（DevEco 副本平台）BUILD SUCCESSFUL。

### 2026-09-12 · Live Templates（差距分析 lsp-client 模板缺口补齐）

- 移植官方模板数据 `liveTemplates/cangjie.xml`（42 条：ArkUI 组件 DSL、Dialog 等）至 `ide:base` 资源；
- `ide/template` 包：`CangJieTemplateContextType` 基类 + 5 个上下文（Generic/Class/Class field/
  Component/Dialog），把官方对宿主 `TemplateContextUtils` 与 LSP PSI 的依赖适配为上游 PSI
  （`CjFile` / `CjImportList` / `CjStringTemplateExpression`）；contextId 与官方一致。
- plugin.xml 注册 `defaultLiveTemplates` + `liveTemplateContext` ×5。

**验证**：`:product:buildPlugin` 成功；模板文件已进入 `deveco-cangjie.base.jar!/liveTemplates/cangjie.xml`；
描述符校验通过（243 类引用 240 本地全命中）。

### 2026-09-12 · 冒烟：runIde 实机运行 DevEco Studio（首轮通过，附两项发现）

`./gradlew :product:runIde`（GRADLE_USER_HOME=.gradle-home）在沙箱里启动了真 DevEco Studio
（`idea-sandbox/DS-26.0.0.821/`，宿主为 .host 副本），并正常退出（BUILD SUCCESSFUL 8m48s）。

**插件装载**：`Loaded custom plugins: Cangjie DevEco (1.0.0-SNAPSHOT)`；required plugin id
`org.cangnova.cangjie.deveco`；全程无 "Problems found loading plugins"、无
ClassNotFoundException / PluginException。

**发现（后续修正项）**：

1. IDE 退出时报告两个 Disposer 泄漏：`CangJieProjectSettingsPanel`、`CjNewProjectPanel`
   （注册到 ROOT_DISPOSABLE 未被 dispose）。后者源于 `CjProjectGeneratorPeer` 从不 dispose
   `CjNewProjectPanel`（`GeneratorPeerImpl` 无 dispose 钩子）；上游 intellij-ide 同样存在。
   待修：peer 侧补 dispose 或面板改挂父 Disposable。
2. 261 基线下 `ide:base:test` 平台测试任务收尾悬挂（测试全过、XML 已产出），疑似 fixture 卸载问题。


### 2026-09-12 · 快速文档（文档悬浮，差距分析 lsp-client 文档缺口补齐）

- 移植上游 for-ide `ide:base` 文档链路 8 文件（保持上游包名）：
  - `ide/documentation/CangJieDocumentationTarget.kt`（DocumentationTarget：签名渲染 + CDoc 正文 +
    容器/文件信息，走 `analyze` + `CaRenderer.render` + `CaDeclarationSymbol.findCDoc`）；
  - `ide/documentation/CangJieDocumentationTargetProviders.kt`（PsiDocumentationTargetProvider /
    DocumentationTargetProvider / InlineDocumentationProvider 三入口）；
  - `highlighter/CDocRenderer.kt`（CDoc markdown→HTML 渲染、@param/@return/@throws 分节、
    链接语义高亮，依赖 org.intellij.markdown——261 平台 lib 自带 `intellij.libraries.markdown.jar`）；
  - `highlighter/cDocUtil.kt`（PSI 侧 CDoc 查找：owned/container @property/@param）；
  - `highlighter/CangJieIdeDeclarationRenderer.kt` + `CangJieIdeDescriptorRendererHighlightingManager.kt`
    （签名高亮渲染）；
  - `highlighter/CangJieHighlighterAttributeUtils.kt`（textAttributesKeyForCjElement 薄包装）；
  - `references/referenceUtil.kt`（`CjElement.mainReference` 统一引用入口）。
- 构建：ide/base `cangjieForIdeJars` 增补 `:util`（`toLowerCaseAsciiOnly`）；Kotlin 2.2 的
  context parameters 需显式 `-Xcontext-parameters`（上游文档代码用 `context(_: CaSession)` 写法）。
- plugin.xml 注册 `platform.backend.documentation.psiTargetProvider` /
  `targetProvider` / `inlineDocumentationProvider`（与上游 cangjie-editor.xml 一致）。
- 不移植：`ide/toolwindow/doc`（远程文档浏览工具窗，官方 DevEco 插件无此功能）。

**验证记录**：`:modules:ide:base:compileKotlin` + `:product:buildPlugin` BUILD SUCCESSFUL；
描述符校验通过（83 jar，类引用 249：外部 3、本地 246 全命中）。

**新发现（验证口径）**：host 模式（devEcoHome=.host 副本）下所有模块的 `test` 任务均无法运行——
`intellijPlatformTestRuntimeFixClasspath` 对 local(DevEco) 解析报 `IDE in path ... is invalid`；
临时切 fallback（注释 devEcoHome）又因离线缺 `com.jetbrains.intellij.platform:test-framework:261.23567.138`
maven 缓存失败（需联网一次预热）。故 host 模式验证口径 = compileKotlin + buildPlugin + 描述符校验，
test 留待联网 fallback 或 CI。

### 2026-09-12 · 新建项目仓颉模板（对标官方 project-mgmt templateProvider + renderInitTemplate ×6）

用户实测 DevEco 6.1 新建项目向导没有仓颉模板（官方靠 cangjie-mgmt-plugin 在线下载官方仓颉插件，
未装即无模板）→ deveco 直接注册宿主向导 EP，替代官方插件提供仓颉模板。

**实现**（全部在 deveco 内新建，不改上游）：

- 模板资源 `product/templates/`（621K，自官方 project-mgmt `src/main/resources/templates` 复制：
  ability/Cangjie Empty Ability、Hybrid Cangjie Ability、library/Cangjie Static Library、other、
  page/Component、common，含 templateCompatible.json / templateNoCompatible.json 元数据）。
- `deveco-bridge/src/hostSync/kotlin/.../bridge/hostsync/template/` 6 文件：
  - `DevecoCangjieTemplateProvider`（宿主 `com.huawei.templateProvider` EP：providerId=ohos、
    templatePath="lib/templates"、getMetaFileName 按 `cangjie.compatible.sdk.location` 切换
    compatible/noCompatible；官方的国内区门控 isProjectChinaCountryCode 不移植）；
  - `DevecoCangjieInitTemplates`（6 渲染器：InitProject/Library/Share/Ability/Module + EnableHar，
    `shouldRenderByKey` 过滤模板名含 cangjie，`applyCommonParams` 注入
    enableCangjieAction/cjPackageName/SDK 兼容与 cjc 版本；官方 TraceUtils 埋点不移植）；
  - `DevecoCangjieTemplateParams`（官方 SdkUtils.isConfigCompatibleSdk 瘦身：反射宿主
    TemplateConstant.LATEST_API_VERSION + system property；cjc 版本回退默认 "1.1.0"）；
  - `DevecoCangjieConfigPathHandler`（官方原样：读 `<config>/options/<os>/cangjie_settings.xml`
    替换 cjPackageName，禁用 XML 外部实体）、`DevecoCangjieRenderUtil`（setViewName）、
    `DevecoCangjieTemplateConstants`。
- plugin.xml 新增 `defaultExtensionNs="com.huawei"` 块：`templateProvider` + `renderInitTemplate` ×6
  （order="first"）。
- 打包：product `prepareSandbox` 把 `product/templates` 落位到沙箱/zip 内
  `cangjie-deveco/lib/templates/`（宿主按 `getTemplatePath()="lib/templates"` 相对插件安装目录读取）。

**依赖组织对齐官方（本轮关键修正）**：

- 官方 project-mgmt 以 `devEcoJars` 模式列表从 DevEco 依赖束取 jar 编译（OBS 下载的
  deveco-dependencies zip 即 DevEco 安装骨架）；deveco-bridge 照此挂本地 DevEco 安装目录：
  `lib/hwlib.jar`、`plugins/harmony/lib/cangjie-mgmt-plugin-*.jar`、`plugins/hvigor-support/lib/*`、
  `plugins/openharmony/lib/` 下 build-system / hos-hvigor-model / ohos-debugger / ohos-hdclib /
  ohos-project-model / ohos-resource / project-mgmt / **sdk-core（ApiVersion）** /
  sdk-hos-core / **sdk-hos-idea（SdkUtil）** 全部 compileOnly。
- 排查结论：`com.huawei.deveco.sdkmanager.*` 不在 project-mgmt/hos-project-mgmt jar，
  分散在 openharmony 的 sdk-core / sdk-hos-idea（此前全插件扫描脚本方式不可靠，逐 jar
  `unzip -l | grep` 定位）。

**打包链路修正（IPG 2.16 机制）**：`buildPlugin`(Zip) 打的是 `prepareSandbox.pluginDirectory`
（= 沙箱 `plugins/<projectName>/`），而 projectName 默认取模块名 `product` → 自定义 into 路径与
打包根错位，模板进不了 zip。修正：`intellijPlatform { projectName = "cangjie-deveco" }` 统一
插件目录名与 zip 根名；模板 spec 用 `into(pluginName.map { "$it/lib/templates" })` 跟随 pluginName。

**验证记录**（host 口径 = compileKotlin + buildPlugin + 描述符校验 + zip 内容核对）：
`:modules:deveco-bridge:compileKotlin` + `:product:buildPlugin` BUILD SUCCESSFUL；
zip 内 `cangjie-deveco/lib/templates/` 302 条目 ✓；bridge jar 含 6 模板类 ✓；
plugin.xml 含 templateProvider + renderInitTemplate ×6 ✓；描述符校验通过（83 jar、
16659 类、引用 256：外部 3、本地 253）✓。实机向导效果待安装到 DevEco 验证。

### 2026-09-13 · 仓颉工程同步失败排查（环境链，非插件缺陷）

用户实测「工程仍然同步失败」，逐层定位（全部以实机证据为准）：

1. **tools 缺失**：`.host/devEco-studio` 精简副本无 `tools/`（node/hvigor/ohpm）→ 宿主
   `HvigorConfig.getConfiguredNodePath` 报 "No executable node.js file is found"。
   补齐：robocopy 完整拷贝真实安装 `tools/`（28197 文件与源一致，node v24.14.1 可用）。
2. **sdk 缺失**：`DEVECO_SDK_HOME` 指向 `<IDE>/sdk`，副本无该目录 → hvigor 报
   "Invalid value of 'DEVECO_SDK_HOME'"。补齐：junction 到真实安装 `sdk/`（6.9G，零拷贝）。
3. **cangjie hvigor 插件缺失**：hvigor-ohos-plugin 的 `cangjie-register.js` 动态
   `require("@ohos/cangjie-build-support")` 注册 `cangjieOptions` schema，缺包时静默失败 →
   build-profile.json5 校验报 "property name must be valid"。
   该包未发布在华为 npm 源（404），已**从上游镜像 build-support 源码构建 5.1.3** 并安装到
   `<IDE>/tools/hvigor/hvigor-ohos-plugin/node_modules/@ohos/`；构建产物留存于
   `.host/cangjie-build-support-5.1.3/`。详见 `docs/build-cangjie-build-support.md`。
4. **SDK 组件版本不匹配（未解决，环境侧）**：hvigor 按工程 compileSdkVersion 申请
   `cangjie:26`，要求 SDK 目录存在带 `oh-uni-package.json` 的 cangjie 组件；本机仅有
   `~/.cangjie-sdk/5.0/cangjie`（apiVersion 15，DevEco 5.0 时代）→ 报
   "Unable to find the following components: cangjie:26"。需经 DevEco SDK Manager / 官方
   插件安装匹配版本的仓颉 SDK 组件。
   - 附带发现：cangjie SDK 定位优先级（HarmonyOS 分支）
     `CANGJIE_COMPATIBLE_SDK_PATH` → `CANGJIE_HARMONY_SDK_PATH` → `DEVECO_CANGJIE_PATH`
     → `DEVECO_CANGJIE_HOME` → `DEVECO_CANGJIE_SDK_PATH`（自定义）→
     `%USERPROFILE%/.cangjie-sdk/<IDE 版本>/cangjie`；且 hvigor daemon 会缓存环境，
     改环境变量后必须 `--stop-daemon`。

**产出**：`tools/setup-host-cangjie-sync-env.ps1`（一键补齐 tools/sdk/cangjie-build-support）、
`docs/build-cangjie-build-support.md`（构建与验证说明）。
**插件侧待办**：随插件分发/安装 `@ohos/cangjie-build-support`；实现 hvigor 环境注入
（DEVECO_CANGJIE_HOME 等，对应官方 `CangjieBuildEnvImpl`）与 SDK 组件管理对接。

### 2026-09-13 · 第 ③ 层收口：hvigor 仓颉构建支撑分发 + 机制定论

上一轮定位「`@ohos/cangjie-build-support` 缺失 → `cangjieOptions` schema 未注册」，
本轮完成**插件侧修复**并**实测定论启用机制**（提交 `0027850`）：

- **包分发（已完成）**：从上游镜像 `build-support` 源码 tsc 构建 5.1.3，纳入
  `product/hvigor/cangjie-build-support`，经 `prepareSandbox` 打包到
  `<plugin>/lib/hvigor/cangjie-build-support`（对标官方 sdk-mgmt 同路径）。
  验证：zip 内该目录 354 条目、模板 302 条目、描述符校验 297 引用全命中。
- **环境注入（已完成）**：`DevEcoCangjieBuildEnvProvider`
  （`com.huawei.deveco.hvigor` / `extendEnvProvider`，对标官方 `CangjieBuildEnvImpl`）
  注入 `DEVECO_CANGJIE_CONFIG_PATH` / `DEVECO_CANGJIE_PLUGIN_ENABLED=true` /
  `DEVECO_HVIGOR_CANGJIE_PLUGIN` / `DEVECO_CANGJIE_SDK_PATH`；本轮补齐
  `CANGJIE_{COMPATIBLE,HARMONY,OPEN_HARMONY}_SDK_PATH`（IDE system property 透传）。
- **机制定论（7 组对照实测）**：hvigor 侧有两条独立通路——
  **A** 包落在 `cangjie-register.js` 的 require 解析链上
  （`<IDE>/tools/hvigor/hvigor-ohos-plugin/node_modules/@ohos/`）；
  **B** 注入 `DEVECO_CANGJIE_PLUGIN_ENABLED=true`（**无需包**）。
  **注入 B 即可让 `cangjieOptions` 校验通过**；此前失败的两大主因是**漏注入该变量**与
  使用 `--no-daemon`。`hvigorw.js` 的 `A()`（消费 `DEVECO_HVIGOR_CANGJIE_PLUGIN` 等）
  只把包 link 到**工程** `node_modules/@ohos/`，实测**不改变** IDE 直调 hvigorw.js 时的
  require 起点，故不可单独依赖。
- **硬约束**：IDE 安装目录（`C:\Program Files\...\tools`、`plugins`）对普通用户**只读**
  → 插件无法把包投放进 IDE 的 hvigor 目录 → **环境变量路径 B 是插件唯一可用正解**。
- **剩余（环境侧，非插件）**：`Unable to find the following components: cangjie:26` ——
  本机仅 `~/.cangjie-sdk/5.0/cangjie`（apiVersion 15，DevEco 5.0 时代），工程
  `compileSdkVersion` 为 26，需经 DevEco SDK Manager / 官方插件安装匹配版本组件。
- 文档：`docs/build-cangjie-build-support.md` 重写（含启用路径表 + 实测矩阵 + 判读表）。

### 2026-09-13 · 模块建模落地 + CJPM 工具窗口移除

**模块建模（提交 `128e4ff`）**：DevEco 工程正确建模 = 宿主模型为唯一事实来源 +
EP `com.huawei.projectNodeProvider` 挂 4 个最小替换节点（DevecoCangjieNodeProvider/
ProjectNode/ModuleNode/SourceNode，全部继承宿主节点）。详见 `docs/deveco-module-modeling.md`。

**CJPM「CangJie Projects」工具窗口移除注册（本轮）**：
- 窗口数据源为 CJPM 模型（工程根 `cjpm.toml`），DevEco 工程恒无 → 窗口恒空，
  曾误导排查方向；DevEco 模块树已由宿主 Project 视图承载（上述 projectNodeProvider）。
- **只摘 toolWindow 注册**，`plugin.xml` 原位留注释说明；CJPM 模型服务
  （CjProjectsService/CjProjectProvider 等）与 `CangJie.CjProject` 动作组**全部保留**
  （`CangJieProjectSyncTask` 程序化调用 `CjProject.RefreshProject`，动作用户依赖）。
- `tools/audit-descriptor-coverage.py`：impl 提取补 `factoryClass` 属性，
  豁免表登记 `CjProjectToolWindowFactory`（上游 `cangjie-project.xml` 内嵌该注册）。
- 验证：buildPlugin 成功；描述符校验 299 引用全命中；覆盖审计 0 缺失；
  zip 主描述符仅剩自有 `CangjieDevEco` 窗口。

### 2026-09-13 · 同步阶段：对标官方 CangjieModuleSyncImpl 落地模块语言/项目类型（提交 `cf85b61`）

**依据**：官方 `external/cangjie_deveco_plugins/project-mgmt/.../CangjieModuleSyncImpl.java`
（SyncModule EP）与 `FileUtils.java`（isCangjieModule:127 / getBuildOption:147）；
实测参照工程 `C:/Users/lin17/DevEcoStudioProjects/MyApplication8`（ets+cangjie 混合）。

**改动**（`modules/deveco-bridge` hostSync）：

- `DevecoCangjieSyncModule` 骨架 → 完整对标：
  - `syncModule`：`moduleModel as? OhosModuleModel`，`isCangjieModule`（读**模块级**
    `build-profile.json5` 的 `buildOption.cangjieOptions`，对标官方 FileUtils）不通过即返回；
  - `initModuleOption`：有 `src/main/ets` → 混合模块，语言保持宿主默认（ArkTS），
    仅设 `CangjieProjectType=ArkTsCangjie`；无 ets → 纯仓颉模块
    `setLanguage("Cangjie")` + `CangjieProjectType=Cangjie`，并把 `cangjieOptions`
    JSON 文本存入 `extraBuildOption`（官方按 `getLanguage()` 决定 Project Structure
    语言列与 UI 语法路径）。
- `deveco-bridge/build.gradle.kts`：hostSync 补
  `compileOnly(fileTree(<devEcoHome>/plugins/json/lib) { include("json.jar") })` ——
  宿主 `PsiJsonFileUtil` 签名含 `com.intellij.json.psi.JsonObject`（bundled json 插件，
  不在 local() 默认平台类路径）。

**技术要点**：`moduleModel.projectModel` 返回宿主 `ProjectModel`，取 IntelliJ Project
需再 `.project`（直接当 `Project` 用编译不过）。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:deveco-bridge:compileKotlin`（hostSync，联网） | BUILD SUCCESSFUL（1m19s） |
| `:product:buildPlugin`（离线 + --no-configuration-cache） | BUILD SUCCESSFUL（7m24s） |
| `tools/check-plugin-descriptor.py <zip>` | 83 jar、299 类引用全命中 |
| `tools/audit-descriptor-coverage.py <zip>` | 缺失条目 0 |

**排查插曲（记录在案）**：上一轮 `buildPlugin` 报 exit 1 疑似失败——实为 PowerShell 工具
默认 2 分钟超时中途杀进程，日志截断在任务列表中段（无 BUILD FAILED/错误输出）；
判别法 = 日志结尾有无 `BUILD SUCCESSFUL/FAILED`，长构建须显式给 ≥10 分钟超时。

### 2026-09-13 · 纯仓颉模块语言列覆盖缺陷：第二层根因与补写修复（c49032f）

**背景**：1b0736c 补注册 CangJieProjectStructureProviderService 后，MyApplication11/12 语言列
仍显示 ArkTS——第一层修复只解决工作区模型缺失，本层定位到「写入后又被覆盖」。

**根因证据链（反编译宿主 ohos-project-model jar 实锤）**：

1. **读取端**：`ProjectStructureDialog.getProjectStructureInfo()` → `getModuleInfo()` 遍历
   `projectModel.getModuleModelList()` → `OhosModuleModel.getLanguage()` → UI 语法显示名。
   **dialog 不重新建模，直接读 ProjectModelManager 缓存实例**。
2. **写入端**：deveco `DevecoCangjieSyncModule`（syncModule EP）在 SyncModuleStep 已正确
   `setLanguage("Cangjie")`（MyApplication11/12 日志实证执行过）。
3. **覆盖者**：宿主 `ModuleJson5Parser.parserModulesInfo` **无条件 `setLanguage(UISyntax.ETS)`**
   （字节码连续无分支）；`parserModuleConfig` 有 `src/main/module.json5` 即走
   parseModuleJson5（=ETS），仅 FA config.json 老路径才用 `getModuleUiSyntax`。
4. **覆盖时机**：hvigor 同步完成后 `ProjectFileListener` → `ProjectModelLoader.loadModuleModel`
   **裸重建**（不经任何 sync EP、不广播 syncSucceed）→ language 被重置 ETS。
   `loadModuleModel` 开头命中 ModuleModelManager 缓存复用同一实例，但 parseModuleJson5
   仍无条件覆盖 language 字段。日志佐证：syncModule（16:45:54）后无第二轮 EP 执行，
   dialog（16:47:11）读回 ArkTS。
5. **官方对齐**：官方 project-mgmt 全源码唯一 language 写入点 = `CangjieModuleSyncImpl:47`
   （syncModule EP）；CangjieStartupActivity（仅埋点）/CangjieRunBuildListener（仅 build
   标志重置）均无模型写入 → **官方在此宿主版本上同样被裸重建覆盖（宿主管线缺陷）**。
   宿主 syncSucceed 监听（OhosSyncDataListener）只在 doSync 链尾广播，裸重建不广播，
   不适合做补写钩子。

**修复（c49032f，main/hostSync 双源集条件化）**：

- **main 源集** `DevecoCangjieLanguageRestorer`（bulkFileListener EP，纯平台 API，
  fallback 可加载）：监听 build-profile.json5 / projectOutput.json 变更 → 防抖
  （新事件取消上轮未执行批次）→ **三轮延迟补写 800/2500/5500ms（幂等）**，覆盖
  「宿主裸重建先于/后于补写」两种赛跑时序；`Class.forName` 探测 hostSync 实现，
  fallback 下 ClassNotFoundException 静默跳过。
- **hostSync 源集** `DevecoCangjieLanguageWritebackImpl`：读 ProjectModelManager 缓存模型
  逐模块调 `DevecoCangjieModuleOptions.apply`（与 dialog 读取端同源，写回即生效）。
- **抽取** `DevecoCangjieModuleOptions`（幂等写入 object）：isCangjieModule 判定 +
  有 `src/main/ets` → 混合 / 无 ets → setLanguage(Cangjie)+CangjieProjectType+cangjieOptions；
  syncModule EP 与补写监听器共用，`DevecoCangjieSyncModule` 瘦身为调度壳。

**架构要点**：bulkFileListener 是 com.intellij 标准 EP——**指向 hostSync 源集类时 fallback
构建（不含 hostSync）会在插件初始化时 ClassNotFound 崩溃** → 标准 EP 注册一律指向 main
源集调度类 + hostSync 实现 + Class.forName 探测。

**验证记录**

| 命令 | 结果 |
| --- | --- |
| `:modules:deveco-bridge:compileKotlin`（双源集，devEcoHome） | BUILD SUCCESSFUL（2m16s） |
| `:product:buildPlugin` | BUILD SUCCESSFUL（3m36s，143 tasks） |
| `tools/check-plugin-descriptor.py <zip>` | 83 jar、304 类引用全命中（0 缺失） |

**实机验证指引（待用户）**：安装新插件 → 新建纯仓颉工程 → 等 hvigor sync 完成 →
Project Structure 语言列应显示 Cangjie；idea.log 应有
`DevecoCangjie set module language to Cangjie` 补写记录（syncModule 阶段 1 条 + 补写若干条）。

### 2026-09-13 · 实机复验两问题：补写时机偏早 + 工具链每工程重选（2330cbf）

**用户实机反馈**（新插件已装，DS-26.0.0.821 沙箱 idea.log 实证）：①语言列仍 ArkTS；
②每次新建项目都要重新选择仓颉工具链。

**问题①——补写已执行但时机不对（第三层根因）**：

- 日志证明新插件生效：17:56:23 / 18:28:11（MyApplication12）syncModule +
  `set module language to Cangjie` 均执行；18:29:29 打开 Project Structure 仍 ArkTS。
- 反编译宿主 `ProjectFileListener`（ohos-project-model jar）实锤触发链：
  它是**工程级 service**，`subscribe()` 挂 **PsiTreeChangeListener**，
  `needSkip` 只放行 **.json/.json5**（排除 package-lock.json/oh-package-lock.json5、
  build/oh_modules/node_modules/.test/.cxx/.preview 目录），再经
  `ProjectModelHandler.shouldListenFileChange` EP 判定 → 触发裸重建。
  **裸重建的触发文件是同步尾段的 oh-package.json5 等任意 json5 写入**，而上一版
  补写监听只看 build-profile.json5/projectOutput.json → 错过重置事件，
  三轮补写（800/2500/5500ms）在裸重建前就已全部跑完。
- 修复：触发范围**镜像宿主 needSkip**（任何 .json/.json5，排除同款目录与 lock 文件）；
  轮次延长为 **1s/3s/6s/12s/25s**。事件源与裸重建相同，多轮幂等覆盖赛跑。
- 另验等价性：`CommonProjectUtil.getProjectModel` 字节码 = 直通
  `ProjectModelManager.getTargetProjectModel`，与补写实例同源 ✓。

**问题②——工具链每工程重选的根因与修复**：

- 定性：宿主 HarmonyOS 向导（openharmony/harmony jar 全量字符串扫描）**没有**
  仓颉工具链字段；`CangjieSettings`（cangjie_settings.xml）只是包名配置（WARN 无害）。
  实际流程 = 建完工程 → deveco `MissingToolchainNotificationProvider` 通知 →
  用户点 Configure → `CangJieConfigurable`。工程级 `CjProjectSdkConfig`
  （.idea/cangjie-project-sdk.xml）**每个新工程天然从空开始** → 每次重选。
  上游模板注释里的 `guessAndSetupCangJieProject` 从未实现。
- 修复（幂等，仅 sdkId 为空时生效）：`DevecoCangjieProjectInit.projectInit` 阶段
  自动分配——全局 `CjSdkRegistry`（cangjie-sdks.xml，用户配置过一次即有）已有有效
  SDK 则复用第一个；否则走 `CjSdkDiscoverer.discoverAllSdkPaths()` 注册。
  用户显式配置过的工程不覆盖。
- 附带：`CjSdkDiscovererImpl` 用户主目录搜索补 **`~/.cangjie-sdk`**（DevEco
  SDK Manager 管理目录 `<版本>/cangjie` 布局，原版缺失 → DevEco 下自动发现落空，
  与 MEMORY 中「CjSdkDiscovererImpl 不搜 .cangjie-sdk」的 hvigor 侧结论同源）。

**验证**：`:modules:domain:toolchain:compileKotlin :modules:deveco-bridge:compileKotlin`
BUILD SUCCESSFUL（2m17s）；`:product:buildPlugin` BUILD SUCCESSFUL（6m32s）；
描述符校验 304 类引用全命中。实机验证指引见下。



### 实机复验第四轮：语言列仍 ArkTS —— 第五层根因（显示映射缺失，55cb74c）

**实机日志（19:17-19:19，MyApplication13/14）关键证据**：

- 19:17:40 OPEN_PROJECT 同步链 syncModule 补写 `set module language to Cangjie` 成功；
  19:17:40,314 `Sync project finished` 后 **91 秒窗口内无任何同步/重建/模型加载活动**
  （全量 dump 49490-50555 行核实）——19:19:11 dialog 打开仍显示 ArkTS 系文案
  ⇒ **与写入链无关**。
- 19:19:41 CREATE_PROJECT（MyApplication14）：`auto-assign toolchain` 生效且
  `.idea/cangjie-project-sdk.xml` 落盘 `sdkId=CangJie-1.0.5-cjnative` ⇒ **工具链每工程
  重选问题实机确认已修复**。日志里的 `PsiManager#dropPsiCaches must be called in EDT`
  SEVERE 是上游 CjProjectsServiceImpl 监听器线程噪音（经消息总线触发），不影响 sdkId
  设置与持久化。
- 新建工程向导使用 `[Cangjie] Empty Ability` 模板渲染正常；三处经过
  DevecoCangjieInitProjectTemplate 栈帧的堆栈是 CodeGenie 插件 ClassNotFoundException
  （宿主自身噪音，非 deveco 异常）。

**第五层根因（ohos-project-model jar 反编译实锤）**：

- dialog 读取链：`ProjectStructureDialog.getModuleInfo` →
  `HvigorProjectModelV2.getModuleModelList`（纯 getter）→ `OhosModuleModel.getLanguage`
  （纯 getter）→ `UISyntax.getUISyntaxDisplayName(language)` 填 uiSyntax。
- `UISyntax` 内置 `UI_SYNTAX_FACTOR_MAP` 只有 **ets/js/hml/java** 四键（ARKTS 枚举都不在
  map）；查不到依次查 `EXTRA_UI_SYNTAX_FACTOR_MAP`（由 EP
  `com.huawei.deveco.projectmodel.ohos.commonUISyntax` 的实现 `getUISyntaxMap()`
  合入，见 UISyntax$1 匿名类），仍查不到 **fallback 返回 ETS.displayName（"eTS"）**。
- 官方 CangjieModuleSyncImpl:47 写的就是 "Cangjie"；官方插件（external 镜像 +
  .host 全 jar 扫描）**同样不注册 commonUISyntax EP** ⇒ 官方环境下仓颉模块语言列也显示
  "eTS"（ArkTS 旧称）。用户看到的"仍然是 ArkTS"即此，纯显示问题。
- `getLanguage/setLanguage` 为纯字段读写、`getModuleModelList/setModuleModelList` 同为
  纯读写（注入方 = ProjectOutputJsonParser / ProjectBuildProfileJson5ParserV2 /
  OhosProjectModelLoaderV2），无隐藏转换层。

**修复（55cb74c）**：

1. 新增 `DevecoCangjieCommonUiSyntax`：注册宿主 commonUISyntax EP，映射
   `"cangjie" → "Cangjie"`（displayName）+ srcPath "cangjie"（顺带修正
   getUISyntaxSrcPath 的 src/main/cangjie 推导）。注意收集方只调 `getUISyntaxMap()`
   （default 返回空 Map，不 override 等于白注册）；表键必须小写。
2. `DevecoCangjiePostSync` 兜底：postSync 阶段（模型列表已注入）对
   `ProjectModel.getModuleModelList()` 内仓颉模块幂等重跑
   `DevecoCangjieModuleOptions.apply`，覆盖 syncModule 写入实例与最终注入列表实例
   分离的假想情形（同源时 no-op）。
3. plugin.xml 在 `com.huawei.deveco.projectmodel.ohos` 命名空间追加注册。

**验证**：deveco-bridge compileKotlin（hostSync，devEcoHome 模式）BUILD SUCCESSFUL
58s；buildPlugin BUILD SUCCESSFUL 1m15s；zip 内 deveco-bridge.jar 含新类；描述符校验
305 类引用全命中。实机验证判据：语言列应显示 **"Cangjie"**（若仍显示 "eTS"
⇒ EP 收集时机问题或实例不同源，转查 UISyntax 类加载时序）。


### IDE 依赖/标准库解析断链修复：DevEco 工程接入上游 CJPM 工作区同步链（bb9ccdb）

用户确认语言列显示正常后提出新问题：`import std.*` 与第三方依赖在 IDE 中无解析
（"标准库甚至都没引入"）。用户明确要求**最正确方案**（完整接入上游链，不平行造轮子）。

**根因（源码追踪实证，deveco 已收编上游模块、均为本项目代码）**：

上游语义链：`CjProjectsService.discoverProject`（`CjProjectProvider` EP，原实现固定取
第一个 provider，要求工程根有 cjpm.toml）→ `CjProject`（workspace/module 两形态）→
`CjWorkspaceModelSync.syncProject`（增量）：stdlib 项目库（`stdlibLibraryName(sdk)` +
`addPackageRoots` 收集 .cjo/.a/.so 作 COMPILED root）+ 主模块/子模块实体
（`${project.name}.${module.name}`，cangjie-source 根 + 排除 target）+ 依赖
（`CjDependencyService.resolveGraph` → LibraryDependency，含 `createStdlibLibraryDependency`）
→ `CaIdeProjectStructureState` 建 analysis session。DevEco 工程根无 cjpm.toml →
`CjpmProjectProvider.canHandle` 恒 false → CjProject 恒空（noProjectMarker）→ 链断。
第二断点：`CjSdk.stdlibPath` 按 `_llvm` 推导，cjnative SDK 实际
`modules/windows_x86_64_cjnative/std.cjo`。

**修复（bb9ccdb，5 files +320/-7）**：

1. `DevEcoCjpmProjectProvider`（projectProvider EP，注册在 CjpmProjectProvider 之前）：
   canHandle = 工程根有 build-profile.json5；watchedPatterns = /build-profile.json5 +
   /cjpm.toml（hvigor 首次生成 cjpm.toml 的创建事件触发刷新）。
2. `DevEcoCjpmProjectImpl`（workspace 形态）：build-profile.json5 正则提取
   modules[].srcPath → 过滤有 cjpm.toml 的成员 → 上游 `CjpmWorkspaceImpl` 加载
   （模块名/src-dir 源码集/依赖全复用 CJPM 语义）；refresh 重置缓存并**同步回调
   onComplete**（CangJieProjectSyncTask 以回调驱动 workspace 同步）；不跑 cjpm update。
3. `CjProjectsServiceImpl.discoverProject`：provider 选择 = buildSystemId 匹配优先 →
   按 canHandle 遍历（纯 CJPM 工程行为不变）。
4. `CjSdk.stdlibPath`：探测顺序 cjnative → llvm → modules。

**验证**：buildPlugin 4m56s 全绿；描述符校验 307 引用全命中；新类在
deveco-cangjie.package-manager.jar。**实机判据**：idea.log 应有
`Found project provider: DevEco` → `DevEco CangJie workspace members: [entry]` →
`Workspace Model sync completed`；External Libraries 出现 `stdlib:<ver>@stdlib`；
`src/main/cangjie` 下 `import std.core.*` 与 cjpm.toml [dependencies] 的第三方包可解析。

**遗留观察点（实机验证时关注）**：①hvigor 首次生成 cjpm.toml 晚于工程打开 → 依赖
watcher 创建事件触发 refresh 补齐；②`syncOrCreateMainModule` 与宿主已有模块实体的
交互（主模块名 = intellijProject.name）；③analysis 对单文件 std.cjo 的解析能力
（上游测试链路支持，但 DevEco 下未实测）。


### stdlib 注册回滚修复：复用宿主同名主模块（9ff3ce2）

实机验证 bb9ccdb：链路已通（`Found project provider: DevEco` → `DevEco CangJie
workspace members: [./entry]` → `Registered stdlib project library stdlib:1.0.5@stdlib`
），但 **workspace update 回滚**：宿主管线已创建同名主模块（ModuleEntity name=工程名，
entitySource=.idea/modules，非仓颉 source），上游 `syncOrCreateMainModule` 只识别仓颉
source 的同名实体，找不到即 createMainModule 新建同名 → `SymbolicIdAlreadyExistsException:
ModuleId(name=MyApplication) already exists` → 整次 update 失败，stdlib 库 entity 一并
丢失 → External Libraries 看不到标准库。另一个噪音：`CjProjectSyncListener` 引用
lsp4ij（宿主未捆绑）每次同步 SEVERE——`NoClassDefFoundError` 是 Error，原
catch(Exception) 捕不住。

修复（9ff3ce2）：
1. `syncOrCreateMainModule` 三段式：仓颉 source 同名 → 删除重建（原逻辑）；宿主同名
   外部实体 → **复用**（主模块仅作子模块命名前缀，语义等价、不与宿主管线抢实体）；
   都没有 → 新建（上游纯 cjpm 场景不变）。子模块名 `${project.name}.${module.name}`
   与宿主模块名（=工程名）不冲突。
2. `CjProjectSyncListener` catch Throwable，NoClassDefFoundError 降级 info。

验证：buildPlugin 50s 全绿 + 描述符 307 引用全命中。实机判据：日志出现
`Reusing existing host-provided module as CangJie workspace main module`、无
SymbolicIdAlreadyExistsException；External Libraries 出现 `stdlib:1.0.5@stdlib`。


### std.core 解析失效修复：工作区实体被宿主覆盖 → 多轮补挂（667ae09）

用户实机 9ff3ce2：External Libraries 出现 stdlib（视图对 .cjo root 不展开树属展示层
局限），但 `import std.core.*` 仍报错。取证链：9ff3ce2 后日志全绿（Reusing host
module / stdlib Registered / std.*.cjo 进 filetypes 索引 / 依赖图 2 packages），但两次
syncProject 均为 "New module detected, creating" —— **第一次创建的仓颉模块实体
（MyApplication.ohos_app_cangjie_entry）在宿主随后（OPEN_PROJECT/hvigor 尾段）的
workspace 更新中被移除**，实体丢失 → .cj 文件脱离带 stdlib 依赖的仓颉模块 →
CaSession 无 stdlib → 解析失败。与语言列问题同构的实体竞争。

修复（667ae09）：DevecoCangjieLanguageRestorer 五轮调度在语言补写后顺带
`CjProjectsService.refreshProject()`（幂等增量 ~80ms；fallback 不进入）。宿主每覆盖
一次最迟 1s 补回。SDK 数据完备性已核实（modules/windows_x86_64_cjnative/std/*.cjo
共 46 个，含 std/std.core.cjo，与上游测试布局一致）。cjo 反编译链描述符完整
（cjoFileDecompiler/filetype.decompiler/fileViewProviderFactory/CjoModuleDataProvider/
CaDecompiledBinaryIndex），描述符审计 0 缺失。

验证：buildPlugin 2m42s + 描述符 307 引用全绿。实机判据：多轮
"Refreshing DevEco CangJie project" 后最后一次 syncProject 命中已有实体
（"Module content unchanged, skipping"）；import std.core.* 可解析。


### 子模块识别改用名称前缀匹配（e4a8015，2026-09-14 凌晨）

667ae09 实机复验：workspace 持久化缓存（project-model-cache/cache.data，mtime=
第二次 sync 后）**实体完好**——MyApplication.ohos_app_cangjie_entry（cangjie-source
root）+ stdlib:1.0.5@stdlib + 全部 std.*.cjo roots 都在。但两次 syncProject 仍均为
"New module detected, creating"——**existingModules 的 isCangJieEntitySource 过滤
在 DevEco 运行时落空**（从持久化恢复的 JpsImportedEntitySource 的
externalSystemId=="org.cangnova.cangjie.workspace" 匹配不可靠）→ 已有实体对增量
逻辑"不可见" → 每轮删除重建 → 分析会话不稳定 → std.core 仍解析失败。

修复（e4a8015）：existingModules 过滤改为 `name.startsWith("${project.name}.")`
（前缀由本类创建、宿主模块无此形态，特异性等价）；detectProjectTypeChange 与
cleanupAllProjectModules（full rebuild 路径）维持原样——当前场景 allCangjieModules
恒空 → 恒走增量路径，无回归。

验证：buildPlugin 6m49s（gradle daemon 锁先 --stop）+ 描述符 307 引用全绿。
实机判据：连续两次 syncProject，第二次应 "Module content unchanged, skipping"；
import std.core.* 可解析。


### std.core 解析最终根因：声明 provider 未接入 cjo 反编译声明（10573ab）

e4a8015 实机：实体稳定（00:12:35 第二次 sync 无 New module 日志），但 std.core 仍
unresolved。深挖 deveco 自建声明 provider 工厂：`DevecoCaScopeCangJieFileCollector
.collect` 的 **includeCompiledFiles 参数被完全忽略**（注释自认"compiled/decompiled
收集待后续接入 CaDecompiledBinaryIndex 后补充"）——库符号从未进入 provider。
Source 侧本地符号可解析、库引用全部 unresolved，与此完全吻合。

反编译核实 cjo 反编译链完整存在：decompiler-to-psi jar 含
CjoBinaryFileDecompiler/CangJieBuiltInDecompiler/CangJieDecompiledFileViewProviderFactory
（CjoFileDecompilers Full/Light 双引擎）；CangJieDecompiledFileViewProvider →
**CjDecompiledFile extends CjFile**（含 getCustomStubBuilder，stub 支持）；
CaDecompiledBinaryIndex（analysis-api 接口 + DecompiledBinaryIndexImpl 实现，均已在
plugin.xml 注册）提供 getBinaryFiles(CaLibraryModule/CaBuiltinsModule)。

修复（10573ab）：collectCompiledFiles 接入——遍历 allModules，对库/内建模块经
CaDecompiledBinaryIndex 取 .cjo，scope 过滤后 psiManager.findFile 惰性反编译为
CjDecompiledFile 并入 provider。STUBS 模式（DevecoCaPlatformSettings）原样生效。

验证：buildPlugin 6m3s + 描述符 307 引用全绿。实机判据：import std.core.* resolved。
注：External Libraries 视图对 .cjo root 不展开内容树属展示层局限。


### 结构性根因：分析平台 EP 注册被自研简化版顶替（f1027e7）

用户连续多轮反馈 import std.core 失败。本轮停止推测，做**EP 注册对照核验**
（deveco plugin.xml vs 上游 cangjie-analysis-entry.xml / cangjie-project-structure.xml）
——锁定结构性根因：deveco 当年用自研简化版顶替上游实现，且上游关键实现从未注册。

| EP | 上游实现 | deveco 原注册 | 后果 |
|---|---|---|---|
| CaModuleProvider | CaIdeModuleProvider（包装 CaIdeProjectStructureState，模块族含 library/builtins） | DevecoCaModuleProvider（**只构造 source 模块**） | **allModules 无库/builtins 模块** |
| CangJieDeclarationProviderFactory | CaIdeDeclarationProviderFactory | DevecoCaDeclarationProviderFactory | 用简化 collector |
| CangJieProjectStructureProvider | CaIdeProjectStructureProvider | DevecoCaProjectStructureProvider | libraryId↔CaModule 解析缺失 |

**后果链**：声明 provider 的文件收集遍历 `CaModuleProvider.allModules` 找
CaLibraryModule/CaBuiltinsModule → 简化版永不返回 → stdlib 等库的 .cjo 反编译声明
永不进入 provider → 源码本地符号可解析、**全部库引用 unresolved**。
（此前五轮的工作区同步/stdlib 库/实体稳定性/compiled 收集逻辑均为必要前置，
但这一段断裂使它们无法呈现效果——`DevecoCaScopeCangJieFileCollector` 的
includeCompiledFiles 即便实现了也没有模块可遍历。）

**修复（f1027e7，注册全部切回上游实现）**：DeclarationProviderFactory/Merger、
PackageProviderFactory/Merger、AnnotationsResolverFactory、ProjectStructureProvider、
CaModuleProvider → CaIde* 版；CaPlatformSettings 保留 Deveco 版（与上游
CaIdePlatformSettings 语义等价，均 STUBS）。已核验齐备：scopes（ContentScopeRefiner +
3×GlobalSearchScopeMergeStrategy）、CaIdeProjectStructureState/ProviderCache、
CangJieModuleDependentsProvider、CaModificationTracker、CaSessionInvalidationService。
1b0736c 注册的 CangJieProjectStructureProviderService 本就指向上游，两链现已一致。
Deveco* 自研类文件保留（不再被注册引用）。

**运行时可行性已核验**：cjo 反编译链完整（decompiler-to-psi jar：CjoBinaryFileDecompiler
经 PsiManager.findFile(file).text 走 viewProvider 反编译，无 native 依赖；CjDecompiledFile
extends CjFile 含 CustomStubBuilder；CjoBinaryFileReader/DecompiledCjoModuleDataProvider 在
decompiled jar）。CaIdeProjectStructureState 的库模块按需创建并缓存（依赖推导触达库文件
→ getLibraryBinaryModule → cache），随后进入 allModules 供声明 provider 收集。

验证：buildPlugin 1m28s；描述符校验 307 引用全命中；5 个新注册类在包内。

**教训（写入 MEMORY）**：deveco 的"自研简化版顶替上游实现"是最大隐患模式——
分析链问题必须**先做 EP 注册对照**（plugin.xml vs 上游 xml 逐条），
自建组件"看起来在工作"不代表功能完整；`DevecoCaModuleProvider` 这类简化实现
必须与上游语义逐项核对后才能采用。


### ★ 最终根因：打包漏打 flatbuffers-gen —— stdlib/库符号永不解析（2026-09-14 收口）

**表象**：`import std.core` 长期不解析；idea.log 只有
`库 `stdlib:1.0.5@stdlib` 没有可用的二进制根，无法构建 IDE 库模块`，无其它错误。

**证据链（全部为离线可复现实验，非推测）**

1. 平台侧：`AbstractFileViewProvider.shouldCreatePsi()` 对「本地文件系统内、父目录取不到
   PsiDirectory、且未被 FileIndexFacade 认作库根」的文件返回 false，此时
   `SingleRootFileViewProvider.createFile()` 静默返回 null；但本例真正的 null 来源更内层：
   provider 的 factory lambda（`CangJieMetadataDecompiler.createFileViewProvider$lambda$0`）
   写成 `hasStub(file) ? createFile(provider) : null`。
2. `hasStub = isSupported(file) && readSafely { hasMetadata(file) } == true`；
   `hasMetadata = CjoBinaryFileReader.readPackageFqName(file) != null`；
   `readPackageFqName = if (!isCjoBinaryFile(f)) null else
   runCatching { PackageFormat.Package.getRootAsPackage(ByteBuffer.wrap(f.contentsToByteArray())) }
   .getOrNull()?.fullPkgName?.takeIf { it.isNotBlank() }?.let(::FqName)`。
3. **插件包 lib/ 缺少 flatbuffers-gen-1.1.1.jar**（`PackageFormat/*`、`CachedASTFormat/*`、
   `CHIRFormat/*`、`BCHIRFormat/*` 等生成类全在其中）⇒ 运行期抛
   `NoClassDefFoundError: PackageFormat/Package` ⇒ 被第 2 步的 `runCatching` **静默吞成 null**，
   **不产生任何日志** ⇒ hasStub=false ⇒ factory 走 `: null` 支 ⇒ 反编译 PSI 永不创建 ⇒
   `binaryRoots` 为空 ⇒ 快照构建失败 ⇒ `import std.core` 不解析。
4. 复现与验证（`.probe/FbProbe.java`，纯离线）：
   - `java -cp "out;<旧 lib>/*" FbProbe` → `NoClassDefFoundError: PackageFormat/Package`
   - `java -cp "out;<旧 lib>/*;flatbuffers-gen-1.1.1.jar"` → `fullPkgName = std.core / version = 1.0.5`
   - `java -cp "out;<新 zip 解出的 lib>/*"` → `fullPkgName = std.core`（修复后）
5. 闭包扫描：插件包 16836→17593 个类，仓颉侧引用中整族缺失仅 `PackageFormat/*`
   （38+ 类）与 `org/cangnova/cangjie/metadata/model/Attribute`，**同出 flatbuffers-gen**。

**修复**：`product/build.gradle.kts` 的 `cangjieFrontendRuntimeProjectPaths` 补入
`":flatbuffers-gen"`（该清单决定 `runtimeOnly(cangjieFrontendRuntimeJars)` 打进 lib/ 的上游工件）。
zip 内 lib jar 82 → 84。

**防复发**：新增 `tools/check-runtime-closure.py`——扫描包内所有 class 的常量池引用，
报告无法在包内解析的类（硬前缀 = FlatBuffers 生成包，缺失即退出码 1）。
`check-plugin-descriptor.py` 只查 plugin.xml 引用，**查不出「jar 漏打」**，两者必须都跑。

**同时澄清（避免后续误判）**：本问题与 SDK 版本/格式无关。离线按本地 schema 解码：
通用 SDK `.cjo`（魔数 `CJOF`，version `1.0.5`，`modules/<os>_<arch>_cjnative/`）读出
`fullPkgName=std.core` 正常；HarmonyOS SDK `.cjo`（魔数 `Char`，version `0.53.20`，
`compiler/modules/<target>_llvm/`）读出的是 JSON 串，格式更老。
`CjoConstants.FILE_IDENTIFIER = "CJOF"` 在生产代码中是死代码，
`Package.PackageBufferHasIdentifier` 仅测试引用 ⇒ 插件全程不校验头部标识。

**验证**：`:product:buildPlugin` BUILD SUCCESSFUL（2m18s）；
`check-runtime-closure.py` 硬/软前缀均无缺失；`check-plugin-descriptor.py` 307 引用全命中。
