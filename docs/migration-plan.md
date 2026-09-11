# deveco/ 重构迁移计划

> 目标：将 "官方插件装载壳" 重构为 "独立 DevEco 仓颉插件"。本计划按阶段推进，每阶段有可验证的完成标准。

## 阶段 0：基线锁定（当前态）

- 内容：
  - 冻结现状：记录当前 `plugin.xml`、`deveco-cangjie-official-runtime.xml`、`product/build.gradle.kts` 的完整差异基线（git tag / commit）；
  - 记录官方 jar 清单（版本 `5.0.13.200`）与前端 42 模块清单，供迁移核对；
- 完成标准：当前工程能在 `-PdevecoUseSourceFrontend=true` 下 `buildPlugin`（作为回归基线）。

## 阶段 1：去官方化脚手架

- 内容：
  - 变更插件 ID 为独立值（计划 `org.cangnova.cangjie.deveco`）并同步 Name/描述；
  - `product/build.gradle.kts`：移除 7 个官方 jar 的 `runtimeOnly`、移除 `checkOfficialCangjieRuntime` 及其输入；保留 `checkCangjieFrontendRuntime` 与 `checkPluginRuntimeClasspath`（并扩充禁止列表覆盖官方类名）；
  - 删除 `deveco-cangjie-official-runtime.xml`，建立 `deveco-all.xml` 骨架聚合；
  - `modules/core` 泛化：将 `DevEcoRuntimeStatus` 语义从"官方 jar 健康度"调整为"本插件语义引擎/运行时状态"（或保留原名但去掉官方类验证逻辑）；
- 文件级改动清单（起点，逐项核对后执行）：
  - `product/src/main/resources/META-INF/plugin.xml`：改 ID/Name/描述；移除 `com.huawei.codelinter`（按需）、保留 `com.huawei.ohos` 与 `com.huawei.deveco.hvigor`；将 `xi:include` 指向新聚合 XML；
  - `product/src/main/resources/META-INF/deveco-cangjie-official-runtime.xml`：删除（其内容在后续阶段按责任域重建）；
  - `product/build.gradle.kts`：删除 `officialCangjieRuntimeDir/Jars/ResourceIncludes/requiredOfficialCangjieJars/Dirs` 等变量与 `checkOfficialCangjieRuntime`；`dependencies` 删除 `runtimeOnly(officialCangjieRuntimeJars)`；`buildPlugin` 删除官方资源进入 `lib` 的分支；保留前端 42 模块清单（后续改为按需聚合）；
  - `modules/core`：`DevEcoRuntimeStatus.kt` 去掉 `DevEcoRuntimeCapability.descriptorPath` 指向官方 XML 的校验（或改为校验本插件自注册 XML）；工具窗文案语义调整为"引擎状态"；
  - `gradle.properties`：删除 `devecoBundledCangjiePluginId` 相关注释项（不再装载捆绑官方插件）；
  - 新增 `product/src/main/resources/META-INF/deveco-all.xml`（骨架，逐阶段填充子域）。
- 完成标准：
  - `buildPlugin` 产出物不再包含任何官方 jar，classpath 校验通过；
  - 在 DevEco 宿主可卸载官方插件而仅装本插件启动（无 `ClassNotFoundException`），`CangjieDevEco` 工具窗正常显示自检状态；
  - 无官方类名残留（`rg "com.huawei" product modules` 仅剩宿主扩展点接口依赖声明）。

## 阶段 2：语言壳与语义链路（核心）

- 内容：
  - 按 [architecture-design.md](architecture-design.md#6-语义能力落点映射) 在 `modules:ide:base` 建立语言壳：parser/PSI 接线、syntax highlighter、编辑辅助；
  - 建立 `analysisApiPlatform`：消费上游 `analysis-api-platform-interface` 实现 provider factory（对标 intellij-ide `CaIde*`），接入 `deveco-analysis-entry.xml`；
  - 接入诊断/高亮：`CangJieDiagnosticHighlightVisitor` 模式接线 `cfir:checkers` 输出；
  - 基础导航：goto declaration、find usages、structure view（优先最小集）。
- 完成标准：
  - 打开 `*.cj` 文件可见语法高亮 + 上游诊断（红/黄波浪线）；
  - 跳转声明与查找引用可用；
  - 与 intellij-ide 同基线测试样例（提炼最小冒烟集）通过。

## 阶段 3：鸿蒙工程模型与同步

- 内容：
  - `modules:domain:project-model`：解析 `build-profile.json5`、`module.json5`、`oh-package.json5`、`hvigorfile.ts`；
  - `modules:ide:project`：接入 `com.huawei.deveco.projectmodel.ohos` 的 projectInit / preSync / syncModule / postSync / syncProject；
  - 建立 cjpm 工程到语义分析 session 的映射（依赖/源集 → Analysis）。

- 完成标准：
  - DevEco 中新建/打开鸿蒙工程触发自实现的同步流程，语义分析能解析工程内模块依赖；
  - build-profile.json5 有 JSON Schema 校验（自实现 Provider）。

## 阶段 4：运行与构建

- 内容：
  - `modules:ide:run`：运行配置（本地运行、HAP 构建、部署），对接 `com.huawei.deveco.build` compileBuildListener；
  - `modules:domain:toolchain`：SDK/hvigor 定位、构建环境注入（`com.huawei.deveco.hvigor` filterFactory/extendEnvProvider）；
- 完成标准：在 DevEco 中可从 IDE 触发 HAP 构建并看到构建事件/输出。

## 阶段 5：调试器

- 内容：
  - `modules:ide:debugger`：实现 `com.huawei.ohos` harmonyDebugger（OpenHarmony / Dual），支持断点与变量查看；
  - LLDB 控制台语言注册。
- 完成标准：DevEco 设备/模拟器断点调试可用。

## 阶段 6：补齐高级能力

- 内容：
  - 宏展开 IDE 集成（`modules:ide:macro`，复用 intellij-ide 模式，executor 在上游）；
  - 补全、签名帮助、类型层次、重命名、文档悬浮等全量语言能力接线；
  - 模板/向导与官方体验对齐或超越（页/Ability/HAR 生成向导自实现）；
  - Harmony 资源语义（资源引用跳转/诊断）。
- 完成标准：功能清单对照 [responsibility-matrix.md](responsibility-matrix.md) 全绿；与官方 LSP 版做能力对比表，维护差异记录。

## 阶段 7：清理与发布

- 内容：
  - 移除过期兼容（如仅用于官方装载的校验任务、迁移期废弃类）；
  - 独立发布通道：产出 `cangjie-deveco` 插件 zip + 安装文档；
  - 补 `PROJECT_STRUCTURE.md` / `AGENTS.md`（deveco 专用）沉淀维护约定。
- 完成标准：从全新环境按发布文档可完成安装与开发闭环。

## 风险与对策

| 风险 | 对策 |
| --- | --- |
| DevEco 宿主扩展点 API 不公开/闭源 | 仅依赖稳定扩展点声明；确需内部 API 时收敛到 `deveco-bridge` 并记录版本兼容性 |
| 官方插件与之一同安装导致冲突 | 独立插件 ID + 不声明对官方插件的依赖；提供共存/替换指引 |
| 上游 analysis 平台层在 DevEco 平台差异 | 复用 intellij-ide 已验证的 host 模式；差异集中在 `deveco-bridge` 适配 |
| 鸿蒙工程同步行为依赖宿主私有约定 | 分阶段用最小可验证工程验证同步契约，先做文档快照再写实现 |

## 验收方式

- 每阶段：`buildPlugin` 通过 + 对应冒烟功能在 DevEco 手工验证；
- 全量：独立安装包在全新 DevEco 环境跑通"建工程 → 编码（高亮/补全/诊断）→ 构建 HAP → 设备调试"闭环。

## 回退策略与切换约定

1. **可回退点**：每个阶段完成时打 tag（`migr-<stage>-<n>`）。任何阶段若验证不通过，回退到上一 tag 而不丢失文档与已提交代码。
2. **官方插件并存期**：阶段 1 完成前的构建仍必须能装载官方 jar（作为回归基线）；切换插件 ID 后，**官方插件与本插件在宿主内可并存**（不同 ID、不互相依赖），用户可随时卸载其一。
3. **双通道兜底**：若语义链路（阶段 2）在某个 DevEco 版本上受阻，保留"官方 LSP 插件 + 本插件仅作为辅助"的兼容安装路径，直至语义链路打通；该路径不作为长期目标。
4. **git 纪律**：按 intellij-ide/AGENTS.md 约定，禁止 `git reset/checkout --/restore` 等回滚命令；回退通过提交新阶段 tag 方式完成，避免丢弃用户手工改动。
5. **回退审批**：阶段推进需在完成标准全绿后进行；若需跨阶段跳序（如先做阶段 5 调试），必须在文档记录原因与依赖偏差。