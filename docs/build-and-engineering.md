# deveco 构建与工程化设计

> 覆盖：Gradle 结构与仓库策略、version catalog、模块依赖规则、测试策略、版本/发布、CI、调试约定。全部基于当前 deveco/ 与 intellij-ide/ 的实际配置推导，目标状态标注【目标】。

## 1. 现状事实基线

- 根项目 `deveco-cangjie`；模块：`:product`、`:modules:core`、`:modules:deveco-bridge`、`:modules:test-support`（[settings.gradle.kts](../settings.gradle.kts)）。
- 根 [build.gradle.kts](../build.gradle.kts) 只声明插件版本（apply false）+ `group/version` 透传。
- version catalog：[gradle/libs.versions.toml](../gradle/libs.versions.toml) 已有 jackson/lsp4j/protobuf/vavr/jansi/toml4j/okio 与 intellij-platform/kotlin 插件坐标；**当前不含 11 个 `cangjie-frontend-*-for-ide` 坐标**。
- `cangjieIdeVersion=1.1.1`（[gradle.properties](../gradle.properties)）与 intellij-ide 的 `libs.versions.toml[versions].cangjie` 一致。
- 仓库策略（[settings.gradle.kts:55-72](../settings.gradle.kts)）：`../build/repo`、mavenLocal、mavenCentral、intellijPlatform 系列。**未含** intellij-ide 的 huaweicloud excludeGroup 防污染逻辑、jitpack、GitHub Packages。
- 平台基线：`pluginSinceBuild=243`；同步回退 `devecoSyncPlatformVersion=2025.3.1`；无 DevEco 时 `runIde`/searchable options 禁用。
- 前端产物：当前以 `runtimeOnly` 装载 42 个主仓库模块 jar（[product/build.gradle.kts:36-79](../product/build.gradle.kts)）——【目标】改为依赖 11 个 for-ide 坐标（compileOnly/testImplementation 语义），由 `includeBuild("../")` 替换为源码模块。

## 2. 目标：Gradle 布局

```text
deveco/
├── settings.gradle.kts          # includeBuild("../") 替换 11 坐标；仓库策略对齐 intellij-ide
├── build.gradle.kts             # 根：插件版本占位 + group/version
├── gradle/
│   ├── libs.versions.toml       # 新增 cangjie*ForIde += 11 条；保留运行时库
│   └── (可选) build-logic/      # convention plugins（对齐 intellij-ide build-logic）
├── build-logic/                 # 可选：cangjie.deveco-module / cangjie.deveco-product 约定
├── product/                     # :product（唯一插件）
└── modules/
    ├── foundation/  deveco-bridge/  test-support/
    └── domain/{toolchain,project-model,package-manager}/
    └── ide/{base,project,run,debugger,lsp,macro,ux}/
```

要点：

- **必做**：version catalog 增加：

```toml
[versions]
cangjie = "1.1.1"          # 与主仓库 prepare 发布版本同步（gradle.properties cangjieIdeVersion）

[libraries]
cangjieCommonForIde = { module = "org.cangnova.cangjie:cangjie-frontend-common-for-ide", version.ref = "cangjie" }
cangjiePsiForIde = { module = "org.cangnova.cangjie:cangjie-frontend-psi-for-ide", version.ref = "cangjie" }
cangjieCodeInsightForIde = { module = "org.cangnova.cangjie:cangjie-frontend-code-insight-for-ide", version.ref = "cangjie" }
cangjieCodeInsightFormattingForIde = { module = "…-formatting-…" }
cangjieCodeInsightFoldingForIde = { module = "…-folding-…" }
cangjieCodeInsightHighlightingForIde = { module = "…-highlighting-…" }
cangjieCodeInsightRefactoringForIde = { module = "…-refactoring-…" }
cangjieCfirForIde = { module = "org.cangnova.cangjie:cangjie-frontend-cfir-for-ide", version.ref = "cangjie" }
cangjieAnalysisApiForIde = { module = "org.cangnova.cangjie:cangjie-frontend-analysis-api-for-ide", version.ref = "cangjie" }
cangjieAnalysisApiCfirForIde = { module = "…-analysis-api-cfir-…" }
cangjieAnalysisApiStandaloneForIde = { module = "…-analysis-api-standalone-…" }
# 测试（按需，intellij-ide 同款可用）
cangjieFrontendAnalysisTestFramework = { module = "org.cangnova.cangjie:cangjie-frontend-analysis-test-framework", version.ref = "cangjie" }
cangjieFrontendTestInfrastructure = { module = "org.cangnova.cangjie:cangjie-frontend-test-infrastructure", version.ref = "cangjie" }
```

- **仓库策略**（复制 intellij-ide 已验证细节，见其 [settings.gradle.kts](../../intellij-ide/settings.gradle.kts) 注释）：
  - `../build/repo` 优先、mavenLocal、mavenCentral；
  - huaweicloud 镜像必须 `excludeGroup("com.jetbrains.intellij.platform")` 等，防止 JetBrains 平台工件被镜像污染缓存；
  - （可选）jitpack、GitHub Packages（需凭据，deveco 当前无此要求）——**若接入 GitHub Packages 需在文档记录 `GITHUB_PACKAGES_USERNAME/TOKEN` 前置**；
  - `intellijPlatform { defaultRepositories(); intellijDependencies(); localPlatformArtifacts(); marketplace() }`。

- **模块构建约定**：建议引入 `build-logic` convention（对齐 intellij-ide `cangjie.intellij-module`）统一：jvmToolchain 17、`-Xjvm-default=all`、source set 布局（主仓库 sourceSets.kt 约定）、intellijPlatform.module 插件、IDE SDK 选择（DEVECO_HOME 或 IDEA 基线）。

## 3. 目标：模块依赖规则

| 规则 | 说明 |
| --- | --- |
| 上游 = compileOnly | 业务模块对 `cangjie*ForIde` 一律 `compileOnly`（对齐 ide/base）；仅测试用 `testImplementation`。运行期由 product 统一 `runtimeOnly`（非源码模式）或 includeBuild（源码模式）提供 |
| 宿主 = implementation | `com.intellij.*`、DevEco 宿主 API 依赖可用 `implementation`，但宿主专属调用仅允许出现在 `deveco-bridge` |
| 本地模块 = implementation(project) | `modules:ide:base` → foundation/ux/domain:*，层层向上，禁止 domain 依赖 ide |
| 禁止反向依赖 | `domain:*` 不得依赖 `ide:*`；`deveco-bridge` 不得依赖业务模块；`product` 只做装配 |
| 无官方 jar | 任何模块不得声明对 `com.huawei.cangjie-support-plugin` 各 jar 的依赖；`checkPluginRuntimeClasspath` 禁止列表扩充 |
| 第 3 方运行时库 | jackson/toml4j/jansi/vavr/protobuf/okio 只加在需要的模块，product 统一 runtimeOnly 带入 |

## 4. 测试策略（分层）

1. **单元测试（不依赖 IDE/宿主）**：domain（project-model 解析、toolchain 命令构造）、deveco-bridge 纯逻辑。用 `testFixtures(test-support)` 提供公共 Mock。
2. **组件测试（IntelliJ 平台头）**：`TestFrameworkType.Platform`；针对同步、运行配置、XML 接线做轻量断言。可复用 intellij-ide test-support 思路（headless）。
3. **语义冒烟集（上游驱动）**：挑选主仓库 analysis-tests 最小样例，经 deveco 语义链路跑高亮/诊断断言——保证"IDE 与编译器同源"。
4. **宿主冒烟（手工/CI 可选）**：DevEco 沙箱 `runIde`；验收清单见 migration-plan 各阶段完成标准（新建工程→编码→构建→调试闭环）。

约束：测试运行使用 `-PshowStandardStreams=true` 观察输出；CI 无头模式 `java.awt.headless=true`（对齐 intellij-ide 文档）。

## 5. 版本与发布

| 项 | 约定 |
| --- | --- |
| 插件版本 | `pluginVersion`（gradle.properties）；发布跟随语义化版本 |
| 前端版本 | `cangjieIdeVersion` 与主仓库 `prepare` 发布版本一致；升级主仓库后先发布 for-ide 工件再升版本号 |
| 产物 | `:product:buildPlugin` → `cangjie-deveco-<version>.zip`（当前 archiveBaseName=`cangjie-deveco`） |
| 支持基线 | `pluginSinceBuild=243`；DevEco Studio 6.x 基线；宿主升级需回归 A/C 类 EP（见 [deveco-host-extension-point-analysis.md](deveco-host-extension-point-analysis.md#7-风险与验证) |
| 校验 | `checkPluginRuntimeClasspath` 防平台 jar；`verifyPlugin` 做兼容/结构校验 |
| 发布渠道 | 独立 zip + DevEco 插件安装（File→Plugins→Install from Disk）；CI 产物归档 |

## 6. CI 与本地命令约定

```powershell
# 所有 Gradle 命令经 gradlew-queue.bat（仓库级全局串行约定，见主仓库 AGENTS.md §4.1）
.\gradlew-queue.bat --timeout-minutes 30 :product:buildPlugin -PdevecoUseSourceFrontend=true
.\gradlew-queue.bat :modules:domain:project-model:test --tests "*TomlParserTest*"
.\gradlew-queue.bat :product:runIde              # 需 DEVECO_HOME / -PdevEcoHome
```

CI 建议流水线：

1. `:product:buildPlugin -PdevecoUseSourceFrontend=true`（源码联调构建，验证与主仓库一致性）；
2. 模块单元/组件测试（headless）；
3. `verifyPlugin`；
4. （可选）DevEco 沙箱冒烟脚本（GUI）。

## 7. 调试与日志

- 断点调试：`runIde`（DevEco 沙箱）；主仓库前端改动经 includeBuild 即时生效，先 `:cfir:cfir-tree:compileKotlin` 定向编译再同步。
- 日志：`Help → Diagnostic Tools → Debug Log Settings` 添加 `#org.cangnova.cangjie`；日志路径 `%APPDATA%\JetBrains\<DevEco>\log\idea.log`。
- 宿主扩展点排查：开启 `#com.intellij.ide.plugins` / extension warning 日志，观察 EP 缺失/签名不匹配。

## 8. 开放项（需要在实施中裁定）

1. 是否引入 `build-logic`（推荐，控制多模块配置漂移）；
2. 是否接入 GitHub Packages 作为 for-ide 工件的拉取源之一（依赖发布凭据）；
3. `IDEA 基线 vs DEVECO_HOME`：是否保留 2025.3.1 回退同步（建议保留，便于无 DevEco 的环境做纯配置校验）；
4. 测试框架坐标（`analysis-test-framework / test-infrastructure`）是否纳入（仅做语义冒烟时建议纳入）。