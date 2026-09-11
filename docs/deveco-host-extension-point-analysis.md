# DevEco 宿主扩展点归属分析

> 本文回答一个决定重构可行性的问题：**"零官方 jar"目标下，哪些 DevEco 专属扩展点（EP）可以直接接入，哪些不行、需要自建等价物？** 判定依据是 `external/cangjie_deveco_plugins`（官方只读镜像）中各 XML 的 `<extensionPoint>` 声明位置。

## 1. 结论先行

- **A 类（宿主平台级 EP）**：接口由 DevEco Studio 宿主 / 平台级插件（`com.huawei.deveco.*`、`com.huawei.ohos`、`com.huawei`、`JavaScript`、`com.intellij.*`、`org.jetbrains.plugins.terminal` 等）提供，ArkTS 等其他语言同样消费。**不依赖官方仓颉 jar，可直接接入。**
- **B 类（官方仓颉插件自声明 EP）**：接口在官方仓颉插件 jar 内（全部 `com.huawei.cangjie.*` ns）。**脱离官方 jar 后接口类不存在，必须自建等价 EP（改名为 `org.cangnova.cangjie.*`）或改为直接注册 `com.intellij` 扩展点。**
- **C 类（`com.huawei.ace.*`）**：ArkUI/ACE 宿主提供的跨语言 EP（ArkTS↔Cangjie 互通）。接口很可能在宿主，但与官方 LSP 客户端耦合较深，**接入可行性需在真实 DevEco 宿主验证**，重构初期可先不接。

## 2. 判定规则

官方插件的 XML 中：

```xml
<extensionPoint qualifiedName="com.huawei.cangjie.xxx" interface="com.huawei.cangjie.yyy.Zzz"/>
```

出现 `<extensionPoint>` 即该 EP 由官方仓颉插件**自己声明**，interface 类被打进官方 jar。反之，`<extensions defaultExtensionNs="com.huawei.deveco.projectmodel.ohos">` 这类是**消费**宿主已声明的 EP，接口类在宿主 jar。

## 3. A 类：宿主平台级 EP（deveco 可直接接入）

| EP | 官方使用方（external 事实） | 接口类归属 | deveco 目标接线 | 对应阶段 |
| --- | --- | --- | --- | --- |
| `com.huawei.deveco.projectmodel.ohos`：projectInit / preSync / syncModule / postSync / syncProject | project-mgmt、sdk-mgmt、lsp-client(extended)、cjformat、cangjie-test-framework | 宿主（ArkTS 工程同步同款） | `modules:ide:project` 自实现同步 | 3 |
| `com.huawei.deveco.hvigor`：filterFactory / extendEnvProvider | sdk-mgmt | 宿主 | `modules:domain:toolchain` 自实现 | 3/4 |
| `com.huawei.deveco.build`：compileBuildListener | project-mgmt、lsp-client | 宿主 | `modules:ide:run` 自实现 | 4 |
| `com.huawei.ohos`：harmonyDebugger / launchTasksExecutor | dap-client、cangjie-test-framework | 宿主 | `modules:ide:debugger` / `modules:ide:run` | 5 |
| `com.huawei`：templateProvider / renderInitTemplate / projectNodeProvider | project-mgmt | 宿主（工程向导体系） | `modules:ide:project` 自实现模板集 | 3/6 |
| `com.huawei.deveco.insight`：CangjieExtPoint / DispatchExtPoint / CangjieExtension | profiler | 宿主 | 视需求 `deveco-bridge` 预留 | 7 |
| `com.huawei.codelinter`：engineProvider | cjlint | 宿主（codelinter 平台） | 可选 lint；主诊断走上游 diagnostics | 6 |
| `JavaScript`：JsonSchema.ProviderFactory | project-mgmt | 宿主（IntelliJ json 模块） | `modules:domain:project-model` 自实现 | 3 |
| `org.jetbrains.plugins.terminal`：localTerminalCustomizer | cjformat | 平台插件 | `deveco-bridge` 或按需 | 6 |
| `com.intellij.copyright`：updater | lsp-client(cj-copyright) | 平台 | `com.intellij.copyright.updater` 自实现（或依赖可选） | 6 |
| `com.intellij.*`（lang.*、xdebugger.*、fileType、projectService 等） | 全部模块 | 平台 | 常规接入 | 全部 |

## 4. B 类：官方仓颉插件自声明 EP（重建边界）

官方 `external/` 全部 `<extensionPoint>` 声明（5 个）：

| 官方 EP（ns） | 官方接口（在官方 jar） | 当前 deveco 的引用 | 脱离官方 jar 后的处理 |
| --- | --- | --- | --- |
| `com.huawei.cangjie.updateProvider` | `projectmgmt.sync.upgrade.provider.CangjieUpdateProvider` | deveco-cangjie-official-runtime.xml 自声明 + `CangjieBuildUpdateImpl` 消费 | 自建 `org.cangnova.cangjie.project.updateProvider`（如确需扩展点解耦），否则由 `ide:project` 内部实现升级逻辑 |
| `com.huawei.cangjie.envProvider` | `projectmgmt.env.CangjieEnvProvider` | 官方 project-mgmt 消费 | 由 `domain:toolchain` 内部实现，不对外暴露 EP |
| `com.huawei.cangjie.template.paramProvider` | `projectmgmt.template.CangjieTemplateParamProvider` | 官方 project-mgmt 消费 | 由 `ide:project` 模板模块内部控制 |
| `com.huawei.cangjie.sdkmanager.compontentProvider` | `sdkmanager.component.CangjieComponentProvider` | 官方 sdk-mgmt 声明 | 由 `domain:toolchain` 内部组件注册表替代 |
| `com.huawei.cangjie.ohos.buildCangjieTestTaskProvider` | `testframework.testbuild.BuildCangjieTestProviderRepo` | 官方 cangjie-test-framework 声明 | 由 `ide:run` 测试任务内部实现替代 |

补充：deveco-cangjie-official-runtime.xml 中 `com.huawei.cangjie` ns 下的 `settingProvider`（如 `CangjieLspConfigurable`）接口亦在官方 jar，脱离后由 `com.intellij` 的标准 configurables 体系替代（intellij-ide 也走 `CangJieLspConfigurable`/`CangJieConfigurable` 自实现模式）。

## 5. C 类：com.huawei.ace.* 跨语言 EP（需实测）

| EP | 官方使用方 | 风险与处理 |
| --- | --- | --- |
| `com.huawei.ace.refactor`：fileOrDirectoryMoveChecker | lsp-client | 与 ACE/ArkTS 重构链耦合，接口位置需在 DevEco 宿主实测；初期可不接 |
| `com.huawei.ace.refactor.rename`：fileOrDirectoryRenameChecker | lsp-client | 同上 |
| `com.huawei.ace.lsp.extensions.client`：CrossLanguageGotoImplementationProvider / CrossLanguageRenameProvider | lsp-client | 官方 LSP 语义通道伴生；离开官方 LSP 后价值有限，初期不接 |
| `com.huawei.ace.crosslanguage`：crossLanguageDiagnosticProvider | lsp-client | 同上 |

## 6. deveco 自建扩展点建议（org.cangnova.cangjie.*）

对齐 intellij-ide [cangjie-extensionPoints.xml](../../intellij-ide/modules/ide/base/src/main/resources/META-INF/cangjie-extensionPoints.xml) 的做法：

- `org.cangnova.cangjie.deveco.projectSyncContributor`：允许三方扩展鸿蒙工程同步步骤（替代官方 updateProvider 链的一部分）；
- `org.cangnova.cangjie.deveco.resourceProvider`：Harmony 资源模型 provider（供资源引用/跳转/诊断扩展）；
- `org.cangnova.cangjie.deveco.buildTaskProvider`：HAP 构建任务自定义入口；
- 命名遵守 `org.cangnova.cangjie.deveco.*`，避免与官方/宿主 ns 冲突。

## 7. 风险与验证

1. **接口归属不确定性**：A/C 类 EP 的接口坐标以"宿主安装目录实际 jar"为准。实施阶段 3/4/5 前，需在 DevEco 宿主执行一次"接口定位扫描"（列出 api jar 中 `com.huawei.deveco.*/com.huawei.ohos.*/com.huawei.ace.*` 类），以文档附录固化结果。
2. **宿主版本差异**：DevEco Studio 版本升级可能导致 EP 名/接口变动；`deveco-bridge` 收敛所有宿主耦合点，便于做版本兼容层。
3. **验证手段**：不加官方插件、仅装本插件启动 → 检查 IDE `plugin.xml` 依赖解析与 `extensionError` 日志；对每个 A 类 EP 用最小注册样例冒烟（阶段 3/4/5 完成标准内）。

## 8. 与既有文档的衔接

- A 类 EP 的"目标接线"列与 [architecture-design.md](architecture-design.md#5-deveco-专属扩展点接入方案) §5、[capability-map.md](capability-map.md) 阶段列一致；
- B 类自建 EP 落点与 [xml-wiring-layout.md](xml-wiring-layout.md) 的 `deveco-extensionPoints.xml` 合并；
- 本表在实施时应作为 `migration-plan.md` 阶段 3–5 的输入核对清单。