# deveco / 主仓库 / intellij-ide 职责矩阵

## 1. 三方关系

```
主仓库 (../)                    # 编译器前端：PSI / CFIR / Analysis API / code-insight / macro
  ├── intellij-ide/             # IntelliJ IDEA host 插件（独立构建）
  └── deveco/                   # DevEco Studio host 插件（独立构建）—— 本文档主体
```

`deveco/` 与 `intellij-ide/` 是**两个独立构建的宿主插件**，共享同一套上游前端接入坐标与接入模式，但面向不同宿主与工程模型，彼此不共享源码。

## 2. deveco / 主仓库 职责矩阵

| 领域 | deveco/（DevEco host） | 主仓库（upstream） |
| --- | --- | --- |
| 插件元数据、XML 接线、打包、发布 | 拥有 | 仅提供依赖工件 |
| DevEco 宿主交互（tool window、通知、向导、项目视图） | 拥有 | 无宿主 UI 实现 |
| 鸿蒙工程模型（build-profile.json5 / module.json5 / oh-package.json5 / hvigorfile）解析 | 拥有 | 不提供 |
| 工具链与 SDK（hvigor、cjc、前端运行时定位） | 拥有 | 不提供 |
| 运行配置、HAP 构建、设备部署 | 拥有 | 不提供 |
| 调试器适配（`com.huawei.ohos` harmonyDebugger） | 拥有 | 可能提供协议/服务契约 |
| 语言注册与编辑器集成 | 拥有 IntelliJ 集成壳 | 拥有 PSI、code-insight、Analysis 实现 |
| Lexer、Parser、PSI | 消费 | 拥有 `:psi` 及其依赖 |
| CFIR、类型推断、语义解析 | 消费 | 拥有 `:cfir:*`、`:resolution.common` |
| 诊断、checkers、Analysis API | 消费 | 拥有 `:common:diagnostics`、`:cfir:checkers`、`:analysis:*` |
| stubs、decompiled、light declarations | 消费 | 拥有对应 `:analysis:*` 模块 |
| 宏协议、宏执行、源码构造 | 提供 IDE 侧集成 | 拥有 `:macro:*` 与前端构造边界 |
| 资源文件（Harmony 资源）语义 | 拥有 IDE/模型侧集成 | 不提供 |

> 规则（对齐 intellij-ide）：当 DevEco 功能需要新的语言行为时，先扩展上游契约再在 deveco/ 消费；禁止把上游实现复制进 deveco/ 满足某个扩展点。

## 3. deveco / intellij-ide 职责矩阵

| 维度 | intellij-ide | deveco（目标） |
| --- | --- | --- |
| 宿主平台 | IntelliJ IDEA（242–253 基线） | DevEco Studio（243 基线起，随宿主版本） |
| 插件 ID | `org.cangnova.cangjie` | `org.cangnova.cangjie.deveco`（计划） |
| 工程类型 | 独立仓颉工程（cjpm 驱动） | 鸿蒙工程（hvigor 驱动，ArkTS/仓颉混合） |
| 构建部署 | cjc 命令行构建本地可执行 | hvigor 构建 HAP/APP，设备部署 |
| 调试目标 | 本地进程调试 | HarmonyOS 设备/模拟器调试 |
| 语义引擎 | 上游 Analysis API + CFIR | 与 intellij-ide 相同（上游 Analysis API + CFIR） |
| 宏 IDE 集成 | 有（modules:ide:macro） | 计划同样引入 |
| 语言壳 / analysis 平台代理 | 有（modules:ide:base） | 计划同样引入 |
| 前端接入方式 | `includeBuild("../")` + 坐标替换 | 与 intellij-ide 保持一致 |

## 4. 共享与复用策略

1. **接入约定共享**：两侧统一 `cangjie-frontend-*-for-ide` 坐标、统一 dependency substitution 匹配规则；
2. **模式沉淀共享**：deveco 在实现与 intellij-ide 相同的 host 关注点（语言壳、analysis 平台代理、宏）时，优先对齐其接口形状与命名（`analysisApiPlatform`、`CangJieDiagnosticHighlightVisitor`、macro `MacroExpansionService` 等），使未来抽象可抽到公共 base-lib；
3. **不共享源码仓**：避免把一个独立的 DevEco 产品绑定到 IntelliJ host 的发布节奏；
4. **契约优先于复制**：差异能力（鸿蒙工程/构建/调试）两者各自保有实现，仅在需要跨宿主复用的通用语言能力处抽取契约。