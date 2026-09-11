# deveco/ 重构进度

> 记录 [migration-plan.md](migration-plan.md) 各阶段的落地情况。以代码事实为准，只记"已完成/在办/遗留"，不重复设计细节。

## 阶段状态

| 阶段 | 状态 | 已落地 | 遗留 |
| --- | --- | --- | --- |
| 0 准备 | 完成 | 官方插件只读镜像（`external/`，不入库）、构建基线（DevEco 6.1 / 243） | — |
| 1 去官方化脚手架 | 完成 | 移除 7 个官方 jar 依赖；插件 ID 改为 `org.cangnova.cangjie.deveco`；废弃官方运行时 `xi:include` 全量重注册；三道产物校验任务 | — |
| 2 语言壳与语义链路 | 完成 | 文件类型 / parser / 语法高亮 / 配色页 / 注释器 / 折叠 / 括号匹配；Analysis API provider 工厂、CFIR session、诊断高亮；格式化与代码风格设置页；导航策略；find usages / references；语言壳与折叠冒烟测试 | 类型层级、调用层级等按需补 |
| 3 鸿蒙工程模型与同步 | 进行中 | `domain:project-model`（build-profile / module / oh-package 解析，JSON5 归一 + 单测）；**整工程扫描 + 模块本地依赖图**；宿主同步 EP 接线（projectInit / preSync / syncModule / postSync，preSync 已落地扫描与缓存）；工程结构 provider 骨架；鸿蒙 JSON5 配置 JSON Schema 校验（自实现 Provider） | 同步流程到真实 DevEco 宿主的端到端验证；模块依赖 → Analysis session 映射深化 |
| 4 构建与运行 | 未开始 | — | SDK/hvigor toolchain、Run Configuration、HAP 构建 |
| 5 调试 | 未开始 | — | OpenHarmony debugger 接入 |
| 6 高级能力与差异化 | 未开始 | — | dts2cj、模板、profiler 等 |
| 7 清理与发布 | 未开始 | — | 文档、CI、发布 |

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
