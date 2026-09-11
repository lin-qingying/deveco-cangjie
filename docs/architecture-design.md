# deveco/ 目标架构设计

## 1. 愿景

将 `deveco/` 从"官方插件装载壳"重构为**独立、自包含的 DevEco Studio 仓颉插件**：

- **不装载、不依赖、不重注册**任何官方 DevEco Cangjie 插件 jar（`com.huawei.cangjie-support-plugin` 不参与）；
- 语义分析、补全、高亮、重构、类型信息、宏展开等**全部直接基于本仓库前端**（PSI / CFIR / Analysis API / code-insight / macro），由 `includeBuild("../")` + dependency substitution 提供源码级接入；
- 在 DevEco 宿主内对接 `com.huawei.*` 专属扩展点，提供仓颉鸿蒙开发的项目同步、SDK 管理、HAP 构建、设备部署与调试能力；
- 为 DevEco 提供独立插件 ID 与独立打包，避免与官方插件共存冲突。

## 2. 架构原则（对齐 intellij-ide host 模式）

1. **Host / Upstream 边界**：`deveco/` 只做 IDE 集成壳（插件装配、扩展接线、项目集成、运行/调试壳、UX）；PSI、Parser、CFIR、Analysis API、stubs、decompiled、light declarations、macro executor 等**能力全部来自主仓库**，禁止在本仓库重现实现。
2. **扩展点优先**：DevEco 宿主能力通过扩展点声明接入，不硬编码宿主内部 API；确需调用宿主内部 API 的实现收敛到 `deveco-bridge`。
3. **单一责任域的 XML 接线**：每个 `META-INF/*.xml` 只描述一个责任域，不新增 catch-all 文件（对齐 intellij-ide 的 [xml-wiring-layout](../../intellij-ide/docs/xml-wiring-layout.md) 规则）。
4. **零官方 jar 原则**：构建产物 runtime classpath 不含任何 `com.huawei.cangjie-*.jar`；`checkPluginRuntimeClasspath` 沿用并扩充。
5. **与 intellij-ide 共享前端接入方案**：保持同一套 `cangjie-frontend-*-for-ide` 坐标替换，避免两套维护。

## 3. 模块分层

```
deveco/
├── product/                     # 插件装配：plugin.xml、XML 聚合、打包
├── modules/
│   ├── foundation/              # 基础设施：消息、通知、图标、工具
│   ├── deveco-bridge/           # DevEco 宿主专属 API 桥接（受限收敛点）
│   ├── domain/
│   │   ├── toolchain/           # 仓颉/鸿蒙工具链：SDK 定位、hvigor、cjc、LSPServer/前端运行时管理
│   │   ├── project-model/       # 鸿蒙工程模型：build-profile.json5、module.json5、oh-package.json5、hvigorfile
│   │   └── package-manager/     # cjpm/ohpm 依赖解析与描述
│   ├── ide/
│   │   ├── base/                # 语言壳：parser/PSI 接线、editor、highlight、analysis 平台代理
│   │   ├── project/             # 项目同步（com.huawei.deveco.projectmodel.ohos）、向导、模板
│   │   ├── run/                 # 运行配置、HAP 构建集成（com.huawei.deveco.build 等）
│   │   ├── debugger/            # 调试器（com.huawei.ohos harmonyDebugger 接线）
│   │   ├── lsp/                 # 可选：宏/外部服务 LSP 客户端（基于 LSP4IJ，非语义主链路）
│   │   ├── macro/               # 宏展开 IDE 集成
│   │   └── ux/                  # 图标、通知、状态窗口
│   └── test-support/            # 测试支撑
```

关键取舍：

- `ide:lsp` 仅用于承载宏展开/外部工具进程（与 intellij-ide 一致），**不是**语义分析的通道；语义走 Analysis API + CFIR。
- `deveco-bridge` 承载真正依赖 DevEco 内置插件 API / 产品扩展点接口的薄适配层，业务逻辑不下沉；其余模块只依赖 IntelliJ Platform + 主仓库前端。

## 4. 与主仓库联动

沿用 `settings.gradle.kts` 的 `devecoUseSourceFrontend` 机制（现状已具备）：

```kotlin
if (useSourceFrontend) {
    includeBuild("../") {
        dependencySubstitution {
            // cangjie-frontend-common / -psi / -cfir / -analysis-api* / -code-insight* 等
        }
    }
}
```

- 源码模式：直接消费 `:prepare:ide-plugin-dependencies-module:*` 产物，主仓库 Kotlin 改动即时可调试；
- 非源码模式：从 `deveco/` 独立仓库构建发布（对外发布不强制携带主仓库构建）。

## 4.1 前端接入坐标明细（事实核对）

`settings.gradle.kts` 中 `devecoUseSourceFrontend=true` 时替换的坐标共 **11 条**（`deveco/settings.gradle.kts:27-48`）：

| 坐标 | 替换为 |
| --- | --- |
| `cangjie-frontend-common-for-ide` | `:prepare:ide-plugin-dependencies-module:cangjie-frontend-common-for-ide-module` |
| `cangjie-frontend-psi-for-ide` | `cangjie-frontend-psi-for-ide-module` |
| `cangjie-frontend-code-insight-for-ide` | `cangjie-frontend-code-insight-for-ide-module` |
| `cangjie-frontend-code-insight-formatting-for-ide` | `formatting-…-module` |
| `cangjie-frontend-code-insight-folding-for-ide` | `folding-…-module` |
| `cangjie-frontend-code-insight-highlighting-for-ide` | `highlighting-…-module` |
| `cangjie-frontend-code-insight-refactoring-for-ide` | `refactoring-…-module` |
| `cangjie-frontend-cfir-for-ide` | `cangjie-frontend-cfir-for-ide-module` |
| `cangjie-frontend-analysis-api-for-ide` | `cangjie-frontend-analysis-api-for-ide-module` |
| `cangjie-frontend-analysis-api-cfir-for-ide` | `cangjie-frontend-analysis-api-cfir-for-ide-module` |
| `cangjie-frontend-analysis-api-standalone-for-ide` | `cangjie-frontend-analysis-api-standalone-for-ide-module` |

与 intellij-ide/ 的替换规则保持一致；主仓库该组坐标新增/变更时同步两侧。

## 4.2 包命名约定（目标）

- 语言与 IDE 集成壳：`org.cangnova.cangjie.ide.*`
- DevEco 宿主桥接（仅 `deveco-bridge` 可用宿主内部 API）：`org.cangnova.cangjie.deveco.bridge.*`
- 鸿蒙工程模型：`org.cangnova.cangjie.project.*`
- 工具链 / SDK：`org.cangnova.cangjie.toolchain.*`
- 调试器：`org.cangnova.cangjie.debugger.*`
- 宏 IDE 集成：`org.cangnova.cangjie.macro.*`
- 消息 bundle：`<module>/src/main/resources/messages/`

## 5. DevEco 专属扩展点接入方案

目标插件 `plugin.xml` 依赖保持不变的必要宿主：

- `com.huawei.ohos`
- `com.huawei.deveco.hvigor`
- （按需）`com.huawei.deveco.projectmodel` 相关模块

接入的扩展点（由本仓库自实现替代官方类）：

| DevEco 扩展点 | 本仓库实现 |
| --- | --- |
| `com.huawei.deveco.projectmodel.ohos`：projectInit / preSync / syncModule / postSync / syncProject | `modules:ide:project` 自实现同步服务 |
| `com.huawei.deveco.hvigor`：filterFactory / extendEnvProvider | `modules:domain:toolchain` 自实现 |
| `com.huawei.ohos`：harmonyDebugger | `modules:ide:debugger` 自实现 |
| `com.huawei.deveco.build`：compileBuildListener | `modules:ide:run` 自实现 |
| `com.huawei.codelinter`：engineProvider（可选） | `modules:ide:base` 或独立 lint 模块自实现 |
| `JavaScript`：JsonSchema.ProviderFactory（build-profile.json5 schema） | `modules:domain:project-model` 自实现 |

## 6. 语义能力落点映射

| 能力 | 实现方式 |
| --- | --- |
| 高亮 / 诊断 / 语义着色 | 消费上游 `analysis-api` + `cfir:checkers`，经 `ide:base` 平台代理（对标 intellij-ide `CangJieDiagnosticHighlightVisitor` 模式） |
| 补全 / 跳转 / 查找引用 / 重命名 / 签名 / 引用高亮 | 消费上游 analysis/code-insight API，在 `ide:base` 与 `ide:project` 中接线 |
| 宏展开 | 复用 intellij-ide `modules:ide:macro` 模式，宏 executor 在上游 |
| 类型信息 / 结构视图 / 面包屑 | 上游 Analysis API 提供者；`ide:base` 提供 provider factory |
| 资源（Harmony 资源文件） | `modules:domain:project-model` 建立资源模型 + `ide:base` 接线 |

## 6.1 语义链路运行时设计（模式，对齐 intellij-ide 已验证实现）

参照 `intellij-ide` 同名链路的实际形态（`modules/ide/base` 的 `analysisApiPlatform/*`、`modules/ide/project` 的 `CangJieProjectSyncTask`、`ide/macro` 的 `MacroPsiExpansionService`），deveco 语义链路按以下生命周期设计：

1. **工程打开/同步**：`com.huawei.deveco.projectmodel.ohos` 同步完成后，`ide:project` 把鸿蒙模块（源集、依赖、SDK 路径）映射为上游 Analysis 平台所需的"文件集 + 库集"（对标 intellij-ide `CaIdeProjectStructureProvider` / `CangJieIdeProjectStructureProvider`）。
2. **平台注册**：`ide:base` 注册上游 `analysis-api-platform-interface` 的 provider factory（declaration / package / annotations resolver），UI 线程不直接触碰 IR。
3. **session 生命周期**：按模块/依赖图维护分析 session；文件变更通过 `psi.treeChangePreprocessor` + `daemon.changeLocalityDetector` 触发局部重算（对齐 `CangJieChangeLocalityDetector`），避免全量重建。
4. **诊断消费**：`highlightVisitor`（`CangJieDiagnosticHighlightVisitor` 模式）把上游 checkers 诊断投影为编辑器高亮；不被 LSP 阻断。
5. **dumb mode**：索引期间暂停语义查询，工具窗显示 indexing 状态（现状 `DevEcoRuntimeStatus.indexing` 沿用）。
6. **宏链路**：`macrocall` 文件经 `ide:macro` 解析为可执行源（`MacroPsiExpansionService` 模式），展开结果注入 PSI 替换；executor 始终在上游。

> 原则：deveco 的 `ide:base` 只是"平台代理"，协议/IR/增量规则全部来自上游 `cangjie-frontend-*-for-ide` 工件；若上游在 intellij-ide 侧已有该代理模式，deveco 直接复用同一坐标接入，不复制实现。

## 7. 与 intellij-ide 的关系

| 维度 | intellij-ide | deveco（目标） |
| --- | --- | --- |
| 宿主 | IntelliJ IDEA 系 | DevEco Studio |
| 工程模型 | 自有 cjpm/仓颉工程 | 鸿蒙工程（build-profile/module/oh-package/hvigor） |
| 构建部署 | 本地运行/调试为主 | HAP 构建、设备部署 |
| 调试器 | DAP/proto 自研适配 | 对接 `com.huawei.ohos` harmonyDebugger |
| 共有部分 | 语言壳、analysis 平台代理、宏、UX、前端接入 | 同左（尽量复用/共享模式与坐标） |

策略：**共享接入约定与设计模式，不共享源码仓库**（二者独立构建）；如未来要合并代数到共用 base-lib，以"独立构建、通过前置工件依赖"为最低成本方式，避免重复的 host 关注点分叉。

## 8. 非目标（明示不做）

- 不重新实现 PSI / Parser / CFIR / Analysis API / 类型推断（全部消费上游）；
- 不在 deveco/ 复制官方插件 jar 源码；
- 不维护与官方插件并列的两套 DevEco 扩展点注册（重构完成后仅保留自实现）。