# deveco 能力对照映射（官方插件 → 目标实现）

> 目的：把"比官方更强"落到可核对的功能清单。官方能力域取自 [external/cangjie_deveco_plugins](../../external/cangjie_deveco_plugins)（只读镜像，版本 `5.0.13.200`）；目标实现列对应 [architecture-design.md](architecture-design.md) 的模块；阶段列对应 [migration-plan.md](migration-plan.md)。
>
> 扩展点归属判定（哪些能直接接入、哪些需自建）见 [deveco-host-extension-point-analysis.md](deveco-host-extension-point-analysis.md)；工程化实现细节见 [build-and-engineering.md](build-and-engineering.md)。

## 对照总表

| # | 能力域（官方） | 官方实现方式 | 目标 deveco 实现 | 阶段 |
| --- | --- | --- | --- | --- |
| 1 | 语法高亮 / 编辑辅助（folding、brace、commenter、typed/backspace handler） | LSP 客户端 + 轻量词法 | 上游 code-insight + `ide:base` 编辑器壳接线 | 2 |
| 2 | 语义高亮 / 诊断 / external annotator | LSP publishDiagnostics/semanticTokens | 上游 `cfir:checkers` + Analysis API 平台代理（进程内，直连 IR） | 2 |
| 3 | 补全 / 签名帮助 / 参数信息 | LSP completion/signatureHelp | 上游 analysis/code-insight API 直接查询 | 2/6 |
| 4 | 跳转声明 / 跳转实现 | LSP gotoDefinition/implementation | 上游关系解析（含跨文件/跨模块 session） | 2/6 |
| 5 | 查找引用 / 调用层次 / 类型层次 | LSP references/callHierarchy/typeHierarchy | 上游 analysis + code-insight | 6 |
| 6 | 重命名 / 安全删除 / 移动文件 | LSP rename（客户端处理涟漪） | 上游 refactoring 契约（code-insight-refactoring 坐标已接入） | 6 |
| 7 | 文档悬浮 / 结构视图 / 面包屑 | LSP hover + 客户端聚合 | 上游 documentation/provider API | 6 |
| 8 | Live Templates / 代码生成（override、new file） | 插件本地 | 插件本地（自有模板集） | 6 |
| 9 | 重构动作（Extract/Introduce/Inline） | LSP capability（能力有限） | 上游 code-insight-refactoring（进程内语义，覆盖率更高） | 6 |
| 10 | 资源系统（ArkTS/仓颉资源引用、跳转、诊断） | 插件本地 | `domain:project-model` 资源模型 + `ide:base` 接线 | 6 |
| 11 | 宏展开 | LSP macro server（外部进程） | 复用 intellij-ide macro 模式（`ide:macro`，executor 在上游） | 6 |
| 12 | 工程模板（Project/Library/Share/Ability/Page/HAR） | 官方 renderInitTemplate | `ide:project` 自实现模板集 | 3/6 |
| 13 | 工程同步（preSync/syncModule/postSync/syncProject） | 官方 CangjieProjectSyncImpl 等 | `ide:project` 自实现（对标 contract 一致） | 3 |
| 14 | 升级链（updateProvider ×6 / 构建更新） | 官方 updateProvider 链 | `ide:project` 自实现升级服务 | 3 |
| 15 | dts2cj（ArkTS → 仓颉绑定生成） | 官方 Dts2cjViewManager + CopySync | 视进度：`ide:project`（可延后） | 6 |
| 16 | JSON Schema（build-profile.json5） | 官方 CjBuildProfileSchemaProviderFactory | `domain:project-model` 自实现 | 3 |
| 17 | SDK 管理（projectInit、SdkSync、hvigor filterFactory/env） | 官方 sdk-mgmt | `domain:toolchain` 自实现 | 3/4 |
| 18 | HAP 构建 / 构建事件（compileBuildListener） | 官方编码 + hvigor | `ide:run` + `domain:toolchain` | 4 |
| 19 | 调试（断点 / harmonyDebugger / LLDB 控制台 / 数据断点） | 官方 dap-client | `ide:debugger` 自实现 | 5 |
| 20 | 格式化与代码样式设置 | 官方 cjformat | 按需：上游 formatting 坐标已接入，`ide:base` 接线 | 6 |
| 21 | Lint（cjlint 引擎 + 规则库） | 官方 cjlint（依赖 `com.huawei.codelinter`） | 可选：接入上游 diagnostics 作为主诊断；codelinter 独立引擎按需 | 6 |
| 22 | 测试框架（本地/OHos 测试运行、HAP 部署、结果解析） | 官方 cangjie-test-framework | `ide:run` 自实现（本地运行优先，OHos 部署按需） | 4/6 |
| 23 | Profiler 接入（insight 扩展点） | 官方 profiler | 视需求：`deveco-bridge` 预留扩展点 | 7 |

## 与官方差异化优势（目标）

1. **进程内语义引擎**：官方语义依赖 LSP 外部进程 + 协议序列化；目标实现直接消费上游 CFIR / Analysis API，类型、重载、泛型推断信息零损耗，可实现更高精度诊断与重构。
2. **诊断同一性**：IDE 高亮直接复用 `cfir:checkers` 诊断，与主仓库编译器测试（analysis-tests）同源，减少"IDE 与编译器行为不一致"。
3. **宏体验优化**：进程内/受控的宏展开服务（对齐 intellij-ide），避免官方 LSP macro server 的进程边界成本。
4. **可插拔能力**：`deveco-extensionPoints.xml` 对外暴露扩展点，允许三方在不改插件前提下扩展同步/资源/诊断提供者。
5. **不依赖官方插件 ID**：独立 ID 与独立发布渠道，规避与官方插件共存冲突。

## 能力优先级（建议首轮）

- P0（阶段 2，阻塞语义体验）：1、2、3、4
- P1（阶段 3–4，阻塞工程闭环）：13、16、17、18
- P2（阶段 5–6）：5、6、7、9、11、12、19、22
- P3（可选）：8、10、14、15、20、21、23