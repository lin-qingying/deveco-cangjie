# deveco/ 文档索引

本文档集合描述 `deveco/` 从"装载官方 jar 的可观测壳"重构为"独立 DevEco Studio 仓颉插件"的规划与设计。

## 背景一句话

当前 `deveco/` 通过 `xi:include` 重新注册官方 DevEco Cangjie 插件（`external/cangjie_deveco_plugins`）jar 内的扩展点，官方使用 LSP 做语义分析。目标是将 `deveco/` 重构为**不装载任何官方 jar** 的独立插件：语义分析、补全、高亮、重构等能力直接基于本仓库前端源码（PSI / CFIR / Analysis API / code-insight），在 DevEco Studio 宿主中提供完整的仓颉鸿蒙开发体验，功能对齐并超出官方 LSP 版本。

## 文档

| 文档 | 内容 |
| --- | --- |
| [architecture-design.md](architecture-design.md) | 目标架构：分层、模块划分、上游接入方式、DevEco 专属扩展点 |
| [current-state-analysis.md](current-state-analysis.md) | 现状盘点与差距分析（基于当前代码事实） |
| [capability-map.md](capability-map.md) | 官方能力 → 目标实现对照映射与差异化优势、优先级 |
| [deveco-host-extension-point-analysis.md](deveco-host-extension-point-analysis.md) | DevEco 宿主扩展点归属：可直接接入 / 官方 jar 专属 / 需实测三类清单 |
| [responsibility-matrix.md](responsibility-matrix.md) | deveco / 主仓库 / intellij-ide 三方职责矩阵 |
| [build-and-engineering.md](build-and-engineering.md) | 构建工程化：Gradle 布局、version catalog、依赖规则、测试、发布、CI |
| [xml-wiring-layout.md](xml-wiring-layout.md) | plugin.xml 聚合与各责任域 XML 接线布局 |
| [migration-plan.md](migration-plan.md) | 分阶段迁移计划、验证标准与回退策略 |
| [refactor-progress.md](refactor-progress.md) | 各阶段落地进度与迭代记录（以代码事实为准） |

## 阅读顺序

1. 先读 [current-state-analysis.md](current-state-analysis.md) 了解起点。
2. 再读 [architecture-design.md](architecture-design.md) 了解目标形态。
3. 读 [deveco-host-extension-point-analysis.md](deveco-host-extension-point-analysis.md) 明确"哪些宿主扩展点能接、哪些要自建"（重构可行性的关键）。
4. 对照 [responsibility-matrix.md](responsibility-matrix.md)、[capability-map.md](capability-map.md) 与 [xml-wiring-layout.md](xml-wiring-layout.md) 明确边界与能力落点。
5. 工程化细节见 [build-and-engineering.md](build-and-engineering.md)。
6. 最后按 [migration-plan.md](migration-plan.md) 执行。