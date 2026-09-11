# deveco/ XML 接线布局设计

## 1. 原则（对齐 intellij-ide [xml-wiring-layout](../../intellij-ide/docs/xml-wiring-layout.md)）

- 主入口 `plugin.xml` 只做 `<xi:include>` 聚合，不直接堆注册；
- 每个 XML 只描述一个责任域；禁止新增 catch-all 集中注册文件（对齐 intellij-ide [xml-wiring-layout](../../intellij-ide/docs/xml-wiring-layout.md)）；
- 上游能力（PSI、Parser、Analysis）的**扩展点接线允许**，但实现必须来自上游/本仓库自实现，不得指向官方 jar 类；
- 所有 `com.huawei.*` 官方类引用在本设计中被替换。

## 2. 聚合结构（目标）

```
product/src/main/resources/META-INF/
├── plugin.xml                      # 唯一入口：id / depends / xi:include
├── deveco-all.xml                  # 聚合所有责任域（或 plugin.xml 直接逐个 include）
├── deveco-product.xml              # startup、configurables、host 服务、产品布局
├── deveco-language-shell.xml       # 语言/文件类型、parser definition（接线上游）
├── deveco-editor.xml               # editor handlers、editor shell
├── deveco-ide-features.xml         # 高亮、诊断、语义着色、查找/跳转/重构接线
├── deveco-analysis-entry.xml       # 仅 include 上游 analysis 接线（不重实现）
├── deveco-project.xml              # 鸿蒙工程模型、同步服务、向导、模板
├── deveco-toolchain.xml            # 工具链/SDK 管理、hvigor 过滤
├── deveco-run.xml                  # 运行配置、构建、部署
├── deveco-debugger.xml             # 调试器接线（harmonyDebugger）
├── deveco-macro.xml                # 宏展开 IDE 集成
└── deveco-extensionPoints.xml      # host 自定义扩展点
```

## 3. 各责任域内容草案

### deveco-product.xml
- `postStartupActivity`、`projectService`/`applicationService` 自实现；
- 自有 UI：状态/语义引擎窗口（承载从 `DevEcoRuntimeStatus` 演进的状态展示）。

### deveco-language-shell.xml
- `lang.parserDefinition`（language=Cangjie）：接线上游 parser 定义的薄代理；
- `fileType`：`*.cj`、`*.cj.d`、`*.macrocall`、`*.html.ftl`（按需）；
- `lang.syntaxHighlighterFactory`：自实现或接线上游 code-insight。

### deveco-editor.xml
- `typedHandler` / `backspaceHandlerDelegate` / `enterHandlerDelegate`：自实现编辑辅助；
- `lang.braceMatcher`、`lang.commenter`、folding、selection；
- 不迁移官方类（`com.huawei.idea.*` 全部替换为 `org.cangnova.*` 自实现）。

### deveco-ide-features.xml
- `semanticHighlighter`、`externalAnnotator`、`highlightVisitor`、`daemon.changeLocalityDetector`：消费上游诊断；
- 跳转/查找/重命名/签名/文档/调用层级：接线上游 analysis/code-insight API；
- `lang.findUsagesProvider`、`gotoDeclarationHandler` 等均自实现。

### deveco-analysis-entry.xml
- 仅为上游 analysis 能力做扩展点接线（对标 intellij-ide `cangjie-analysis-entry.xml`：`highlightVisitor`、`psi.treeChangePreprocessor`、`daemon.changeLocalityDetector`、`highlightRangeExtension`、project 级 provider factory）；
- 注释必须声明：宿主只负责编排，analysis 实现来自上游。

### deveco-project.xml
- `com.huawei.deveco.projectmodel.ohos`：projectInit / preSync / syncModule / postSync / syncProject 自实现；
- 向导与模板（`com.huawei.templateProvider` / `renderInitTemplate`）自实现；
- build-profile.json5 的 JsonSchema Provider 自实现。

### deveco-toolchain.xml
- `com.huawei.deveco.hvigor` filterFactory / extendEnvProvider；
- SDK 检测与前端运行时定位（服务层在 `modules:domain:toolchain`）。

### deveco-run.xml
- 运行配置类型 + producer（本地运行、HAP 构建、部署）；
- `com.huawei.deveco.build` compileBuildListener 接线。

### deveco-debugger.xml
- `com.huawei.ohos` harmonyDebugger 实现；
- 断点类型、调试控制台（LLDB 语言注册）。

### deveco-macro.xml
- 宏展开 line marker、tool window、action；
- 宏 executor 在上游，此处仅 IDE 侧集成。

### deveco-extensionPoints.xml
- 本插件对外暴露的扩展点（如 cangjie 资源 provider、同步 provider），供未来三方扩展。

## 4. 迁移对照表（现状 XML → 目标拆分）

| 现状 | 去向 |
| --- | --- |
| `deveco-cangjie-official-runtime.xml`（全量官方重注册） | 删除；语言/工程/调试各域按上述 XML 以自实现重建 |
| `plugin.xml` 内官方 depends | 仅保留必要 DevEco 宿主依赖（`com.huawei.ohos`、`com.huawei.deveco.hvigor` 等），去掉 codelinter/copyright 等按需决定 |
| toolWindow `CangjieDevEco` | 迁入 `deveco-product.xml`，语义演进为引擎状态窗口 |

## 5. 规则

- 禁止在 XML 中出现 `com.huawei.cangjie.*`、`com.huawei.idea.*`、`com.huawei.capabilities.*`、`com.huawei.deveco.cjfmt.*`、`com.huawei.deveco.cjlint.*` 等官方 jar 类；
- 新增模块的接线 XML 放置到对应模块 `src/main/resources/META-INF/` 并由 product 聚合，避免单文件膨胀。