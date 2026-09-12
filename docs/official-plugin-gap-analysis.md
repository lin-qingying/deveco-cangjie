# 官方 DevEco 插件能力差距分析

> 对象：`external/cangjie_deveco_plugins`（project-mgmt / sdk-mgmt / build-support / dap-client /
> lsp-client / profiler / tools-extension / support）。方法：解析官方全部 `plugin.xml` 描述符的
> 扩展注册，与 `product/.../plugin.xml` 求差集（2026-09-12 快照）。

## 总览

| 官方模块 | 对应 deveco 现状 | 缺口 |
| --- | --- | --- |
| project-mgmt（工程同步） | **部分覆盖**：hostSync EP（projectInit/preSync/syncModule/postSync）+ compileBuildListener 自实现；Harmony 工程模型/扫描/依赖图；**模板渲染（templateProvider + renderInitTemplate ×6 + lib/templates）** | syncProject、工程树节点、配置更新器、envProvider |
| sdk-mgmt（SDK 管理） | **大部分覆盖**：projectInit/filterFactory/extendEnvProvider 自实现；CjSdkRegistry/项目 SDK 配置 | SDK 管理页组件、stacktrace 折叠 |
| build-support | **已覆盖**（并入 sdk-mgmt/project-mgmt 的 EP） | — |
| dap-client（鸿蒙调试） | **未实现** | `com.huawei.ohos.harmonyDebugger`（OpenHarmony / Dual 双调试器） |
| lsp-client（LSP 语言服务） | **部分覆盖**（路线不同）：核心语义走 Analysis API 本地实现 | 编辑辅助全家桶、资源/跨语言、live templates、重命名/安全删除、文档/调用/类型层次 |
| profiler | **未实现** | `com.huawei.deveco.insight` 三个 EP（Cangjie 性能分析联动） |
| tools-extension | **未实现** | 测试框架（运行标线/执行器）、cjlint 引擎、终端定制 |
| support（宿主壳） | 不适用（官方装载壳，deveco 本身即独立插件） | — |

## 分模块明细

### 1. dap-client（阶段 5，未实现）
- `com.huawei.ohos.harmonyDebugger`：`CangjieOpenHarmonyDebugger` / `CangjieDualOpenHarmonyDebugger`
  （阶段 5 完成标准「设备/模拟器断点调试」的主体）。
- `CangjieLldbLanguageFileType`（LLDB 命令文件类型；注意 ide:debugger-proto 里有自研版
  `CangJieDebugProtoLLDB`，两者并非同一来源）。

### 2. lsp-client（编辑辅助与资源语义，最大缺口）
- 编辑动作：enterHandlerDelegate ×2、backspaceHandlerDelegate ×2、extendWordSelectionHandler /
  basicWordSelectionFilter、surroundDescriptor、overrideMethod、typingActions（tools-extension）。
- 重构：renameHandler、renamePsiElementProcessor ×2、safeDeleteProcessor ×2、moveFileHandler、
  fileOrDirectoryRename/MoveChecker（宿主 ace.refactor EP）、refactoringSupport。
- 层次与文档：callHierarchyProvider、typeHierarchyProvider、documentationProvider ×2（含 Harmony 资源文档）。
- 资源与跨语言：psi.referenceContributor ×2（Harmony 资源引用）、gotoDeclarationHandler ×2
  （含**资源跳转**）、ace.crosslanguage（跨语言诊断 / gotoImplementation / rename）、AST factory。
- 高亮/标注：externalAnnotator ×2、semanticHighlighter、highlightingPassFactory、
  highlightErrorFilter、problemFileHighlightFilter、annotator（module import）、breadcrumbs。
- 模板：defaultLiveTemplates + liveTemplateContext ×5；copyright updater。
- 用途分组：fileStructureGroupRuleProvider ×2、usageTypeProvider、targetElementEvaluator。
- 设置：`com.huawei.cangjie.settingProvider`（CangjieLspConfigurable / OptimizationProfileConfigurable）。
- 文件类型：CangjieCodeFile / CangjieDeclarationFile / CangjieMacroCallFileType（官方 LSP 侧的
  只读视图文件类型，与本地语言壳不同源）。

> 说明：上述多数是对宿主 LSP（`com.huawei.ace.*`）的客户端接线；deveco 的对应核心能力
> （语法高亮 / 诊断 / goto / find usages / 格式化）已走 Analysis API 本地实现并注册。
> **已补（2026-09-12，本地路线）**：编辑辅助细节——typedHandler ×3（含 CDoc / raw string）、
> backspaceHandlerDelegate ×3、quoteHandler、multiline-string enterHandler（源自上游 ide:base
> `ide/editor` 包，注册见 plugin.xml「编辑器智能动作」块）。
> 已补（2026-09-12，本地路线）：live templates——模板数据 `liveTemplates/cangjie.xml`（42 条，
> ArkUI 组件 DSL 等）+ 5 个 TemplateContextType 适配到上游 PSI（`ide/template` 包），
> contextId 与官方一致（Cangjie / Cangjie_COMPONENT / Cangjie_DIALOG / Cangjie_CLASS / Cangjie_CLASS_FIELD）。
> 已补（同日第二批）：breadcrumbsInfoProvider、elementDescriptionProvider
> （`deveco/ide/breadcrumbs` 与 `deveco/ide/description` 包，适配上游 PSI）。
> 已补（同日第三批）：usageTypeProvider（`deveco/ide/usage` 包：导入处 → CLASS_IMPORT、
> 字符串模板 → LITERAL_USAGE，适配上游 PSI）。
> 已补（同日第四批）：快速文档——移植上游文档链路（`ide/documentation` DocumentationTarget 三入口 +
> `highlighter/CDocRenderer` 等渲染件 + `references/referenceUtil`），注册
> `platform.backend.documentation.psiTargetProvider/targetProvider/inlineDocumentationProvider`；
> 官方 documentationProvider ×2 中 Harmony 资源文档部分为宿主专属不实现。
> 仍缺（复核结论，按「intellij-ide 未实现则不做」原则收敛）：**安全删除/移动、
> 资源引用与跨语言（gotoDeclarationHandler 资源跳转）、层次视图（call/typeHierarchyProvider）、
> 文件结构分组（fileStructureGroupRuleProvider）、surroundDescriptor/overrideMethod/词选择扩展**。
> 复核：上游 intellij-ide 全模块无 SafeDeleteProcessor/MoveFileHandler/refactoringSupport
> （`ide/refactoring` 目录为空）、无 Hierarchy Provider、无用法分组规则、无 surround/override 实现；
> 官方这些 EP 均为对宿主 `com.huawei.ace.*`/LSP 的客户端接线，非上游能力，故不做。
> 已补（2026-09-12 晚，描述符覆盖审计发现）：**重命名支持其实存在于主仓库
> `code-insight/refactoring` jar**（此前"上游无实现"结论只查了 intellij-ide，漏了主仓库 jar）——
> 平铺 `cangjie-code-insight-refactoring.xml` 全部 8 条注册（namesValidator/refactoringSupport/
> renameInputValidator/renamePsiElementProcessor ×5，Rename 不可编辑校验、重构支持、
> 按元素类型的 Rename 处理器），重命名功能随包激活；安全删除/移动仍无实现不做。

### 3. project-mgmt（同步外围）
- `syncProject`（tools-extension 也有两份）——项目级同步入口，deveco 仅实现了 pre/post/syncModule。
- `projectNodeProvider`（CangjieNodeProvider，工程树节点）。
- `templateProvider` + `renderInitTemplate` ×6（CangjieInitProject/Module/Ability/Library/EnableHar
  等 **HarmonyOS 工程/模块/Ability 模板渲染**，阶段 6 的「页/Ability/HAR 向导自实现」主体）。
  > 已补（2026-09-12，hostSync 路线）：`DevecoCangjieTemplateProvider` + 6 个渲染器
  > （`deveco-bridge/src/hostSync/kotlin/.../template/`），注册宿主 `com.huawei.templateProvider` /
  > `renderInitTemplate` EP；官方模板资源（ability/library/page/other/common，621K）打包进插件
  > `lib/templates`；依赖清单对齐官方 project-mgmt 的 `devEcoJars`（sdk-core 提供 ApiVersion、
  > sdk-hos-idea 提供 SdkUtil 等）。官方的国内区门控（isProjectChinaCountryCode）与 TraceUtils 埋点不移植。
- `envProvider`、`updateProvider` ×6（Asan/Cfg/Integration/OptimizationProfile 等配置文件更新器）。
- `com.intellij.daemon.highlightInfoFilter`（Json 高亮过滤）。

### 4. sdk-mgmt / build-support
- `stacktrace.fold`（堆栈折叠规则）、`com.huawei.cangjie.sdkmanager.compontentProvider`
  （SDK 管理页 UI 组件）。
- projectInit / filterFactory / extendEnvProvider / compileBuildListener **已自实现**。

### 5. profiler（阶段 6，未实现）
- `com.huawei.deveco.insight`：`CangjieExtPoint` / `CangjieExtension` / `DispatchExtPoint`
  （性能分析器与仓颉联动）。

### 6. tools-extension（未实现）
- cangjie-test-framework：`runLineMarkerContributor`（测试运行标线）、
  `com.huawei.ohos.launchTasksExecutor`、`buildCangjieTestTaskProvider`（测试构建/执行）。
- cjlint：`com.huawei.codelinter.engineProvider`（静态检查引擎对接）。
- cjformat：`codeStyleSettingsProvider`（deveco 已有自己的配色/风格页，口径不同需对齐）。
- `org.jetbrains.plugins.terminal.localTerminalCustomizer`（终端环境定制）。

## 已被 deveco 自实现覆盖、不在缺口的官方 EP
preSync / postSync / syncModule / projectInit / compileBuildListener / filterFactory / extendEnvProvider /
gotoDeclarationHandler（本地导航策略等价实现）/ findUsages（referencesSearch 等）/ 外部标注（诊断高亮）/
格式化与配色 / SDK 注册与项目 SDK 配置。
