# 分析：把 Cangjie SDK 选择限制为「鸿蒙仓颉 SDK」

> 结论先行：**需求成立且方向正确**（HarmonyOS 开发需要 `ohos.*` 包，通用 SDK 没有），
> 但「只改选择逻辑」不足以落地——`CjSdk` 的路径模型是**通用布局**，且两套 SDK 的 `.cjo`
> **格式不同代**（实测），必须先解决这两件事，否则强制切换会把刚修好的库符号链重新打断。
>
> 复现证据见本文第 4 节；建议按第 6 节分两阶段落地。

---

## 1. 需求与现状

- **需求**：HarmonyOS 仓颉开发的 API 面由鸿蒙 SDK 提供（`build/<target>/ohos/ohos.*.cjo`，
  如 `ohos.ability`、`ohos.component`、`ohos.ark_interop` 等），通用仓颉 SDK 里没有这些包。
- **现状（两侧不一致）**：
  | 侧 | 当前使用的 SDK | 位置 |
  |---|---|---|
  | hvigor 构建（`DevEcoCangjieBuildEnvProvider`） | **鸿蒙**（已正确） | `%USERPROFILE%/.cangjie-sdk/<IDE短版本>/cangjie` |
  | IDE 分析（`CjSdkRegistry` → `CjSdk`） | **通用**（需纠正） | `%USERPROFILE%/.cangjie/sdks/cangjie-1.0.5` |
- 官方 DevEco 仓颉插件的 SDK 根与判据（`external/cangjie_deveco_plugins/sdk-mgmt`）：
  ```java
  getSdkDefaultPath() = $DEVECO_CANGJIE_PATH 或 %USERPROFILE%/.cangjie-sdk
  isCangjieSdk(dir)   = 存在 uni-package.json 或 oh-uni-package.json
  ```
  官方**从不看** `~/.cangjie/sdks`。

## 2. 怎么"认出"鸿蒙仓颉 SDK（判定设计）

推荐**多层判据**，从强到弱（避免只靠目录名）：

| 层级 | 判据 | 说明 |
|---|---|---|
| L1 标识 | `oh-uni-package.json` 存在 | 官方同款判据；本机内容：`displayName=Cangjie`、`version=5.0.5.165`、`apiVersion=15`、`releaseType=Beta2` |
| L2 布局 | 同时存在 `compiler/modules/` 与 `build/`（含 `*/ohos/`） | 通用 SDK 只有 `modules/`，且无 `ohos` |
| L3 内容 | `build/<target>/ohos/ohos.ability.cjo` 之类鸿蒙包存在 | 最强语义判据：确实能供 HarmonyOS 开发 |

反向判据（明确**不是**鸿蒙 SDK）：`modules/<os>_<arch>_cjnative|llvm/` 存在而 `compiler/modules/` 不存在
→ 即 `~/.cangjie/sdks/cangjie-*` 那类通用 SDK。

## 3. 现有选择入口（全部需要门控）

| # | 入口 | 文件 | 现状 | 需要做 |
|---|---|---|---|---|
| 1 | 全局注册表 | `CjSdkRegistryImpl`（`config/options/cangjie-sdks.xml`） | 直接采信已登记项；本机登记了通用 `CangJie-1.0.5-cjnative` | 读取时**过滤/失效**非鸿蒙项；写入时校验 |
| 2 | 自动发现 | `CjSdkDiscovererImpl.discoverFromUserHome` | 顺序 `.cangjie → cangjie → .local/cangjie → sdk/cangjie → .cangjie-sdk`，**通用优先** | 改为**只扫** `$DEVECO_CANGJIE_PATH` → `~/.cangjie-sdk/<IDE短版本>/cangjie` → `~/.cangjie-sdk/*/cangjie`，并过第 2 节判据 |
| 3 | 工程自动分配 | `DevecoCangjieProjectInit`（hostSync） | 「注册表非空即用」→ 命中通用 | 注册表校验后为空则走发现器；分配时校验判据 |
| 4 | 设置页手选 | SDK 配置界面（上游 intellij-ide 的 SDK configurable） | 可手选任意目录 | 选择时校验并以明确文案拒绝非鸿蒙 SDK |

## 4. ⚠ 阻断性风险：两代 `.cjo` 格式不同（实测）

IDE 侧符号来自 `.cjo` 反编译链，而**鸿蒙 SDK 的 `.cjo` 与本地 schema 不是同一代**：

| 文件 | 魔数（偏移 4） | `version` | 本地 schema 的 slot2（`fullPkgName`）解出 |
|---|---|---|---|
| 通用 `cangjie-1.0.5/…/std/std.core.cjo` | `CJOF` | `1.0.5` | **`std.core`** ✅ |
| 鸿蒙 `…/5.0/cangjie/compiler/modules/windows_x86_64_llvm/std/std.core.cjo` | `Char` | `0.53.20` | `{"package":"std.core","isMacro":false,"accessLevel":"public",…}` ⚠️ |
| 鸿蒙 `…/std/std.collection.cjo` | `Char` | `0.53.20` | `{"package":"std.collection",…}` ⚠️ |

即：鸿蒙 cjo 的**包名槽位放的是 JSON 元数据**，而通用 cjo 的 slot2 是纯包名、slot3 才是那段 JSON
→ 两代 schema 的字段布局不同。链路影响：

```
CjoBinaryFileReader.readPackageFqName 取 fullPkgName?（仅判非空）
→ 鸿蒙 cjo 会得到 FqName("{\"package\":\"std.core\",...}")  ← 非空但错误
→ 反编译声明被挂在错误包名下 → import std.core 依然解不到
```

补充事实：鸿蒙 SDK 里**所有** cjo 都是 `Char`（含 `build/*/ohos/ohos.*.cjo`，
见 `cangjie/build/linux_ohos_aarch64_llvm/ohos/ohos.prompt_action.cjo`）。

架构差异解释了为什么官方能直接用：官方 DevEco 插件走 **LSP**（`lsp-client/`，编译器侧语言服务），
而 deveco 走的in-IDE 分析链（上游 `analysis` 产物，面向上游 1.0.x/CJOF 格式）。
两者对 cjo 的兼容面不同。

### 因此"只限定选择"会发生什么

1. `CjSdk.stdlibPath` = `{sdkHome}/modules/{os}_{arch}_{cjnative|llvm}` → 鸿蒙 SDK **没有** `modules/`
   （它在 `compiler/modules/`）⇒ 注册库根落到不存在的目录 ⇒ stdlib 直接没了。
2. 即使修好路径，第 4 节的格式差异会让包名解成 JSON 串 ⇒ 符号仍不解析。
3. `binPath` = `{sdkHome}/bin` → 鸿蒙是 `{sdkHome}/compiler/bin`；`envsetup.*` 亦在 `compiler/` 下。

## 5. 若要真正支持鸿蒙 SDK，必须一并改的路径模型

| 项 | 通用布局（现） | 鸿蒙布局（需支持） |
|---|---|---|
| 可执行 | `bin/` | `compiler/bin/` |
| 环境脚本 | `envsetup.*`（根） | `compiler/envsetup.*` |
| 标准库 cjo | `modules/<os>_<arch>_cjnative\|llvm/` | `compiler/modules/<target>_llvm/{std,encoding,crypto,net,…}/` |
| 鸿蒙 API 包 | 无 | `build/<target>/ohos/ohos.*.cjo`（**这是需求本体，必须注册为库根**） |
| 宏 cjo | 随 stdlib | `build/x86_64-w64-mingw32/macro/ohos/*.cjo` |
| 原生桥接 | 无 | `c_wrapper_diff/`、`c_wrapper_mock/` |

其中 target 选择：Windows 主机分析用 `windows_x86_64_llvm`；工程实际产出目标是
`linux_ohos_aarch64_llvm` / `linux_ohos_x86_64_llvm`（鸿蒙包在这些目录下）。

## 6. 建议方案（两阶段，先可回退）

**阶段 A（低风险，1 个提交）——"能识别 + 会自动选对 + 会说清"**
1. 新增 `CangjieSdkKind` 判定（第 2 节 L1+L2+L3），放在 `toolchain` 模块，供两侧复用。
2. `CjSdkDiscovererImpl` 改为**鸿蒙优先、并把非鸿蒙项标记为 legacy**（先不硬拒，只降权+日志）。
3. `DevecoCangjieProjectInit`：注册表项若判定非鸿蒙 → 忽略并走发现器（日志说明原因）。
4. `CjSdk` 增加**布局分支**：`binPath` / `stdlibPath` 按判定返回 `compiler/bin`、`compiler/modules/<target>_llvm`，
   并把 `build/<target>/ohos` 一并纳入库根候选。

**阶段 B（硬限制）**
5. 设置页与注册表写入处**拒绝**非鸿蒙 SDK，文案明确（"本插件仅支持鸿蒙仓颉 SDK：需含 oh-uni-package.json"）。
6. 旧登记项一次性迁移/失效。

**阶段 A 之前必须先做的验证实验（1 次运行，决定后续路线）**
- 在沙箱里把 IDE 的 SDK 指向 `~/.cangjie-sdk/5.0/cangjie`（改注册表即可，不动代码），
  配阶段 A 的路径分支（或临时把 stdlibPath 指到 `compiler/modules/windows_x86_64_llvm`），
  观察：`hasStub` 是否为真、PSI 是否创建、`import std.core` 是否解析。
- **判定分叉**：
  - 若解析成功 → 说明 cjo 兼容，按阶段 A/B 全量推进；
  - 若失败（预期：包名解成 JSON）→ 需要在 `readPackageFqName` 侧加**旧格式兼容**
    （从 JSON 元数据里取 `package` 字段），或改用/等待 cjo 为 `CJOF` 的鸿蒙 SDK 版本
    （本机装的是 5.0.5.165 / cangjie 0.53.20，需向 SDK Manager 确认是否有更新版本）。

## 7. 需要你决策的点

1. **是否接受"两代 cjo 兼容层"**（在 `readPackageFqName` 里识别旧格式 JSON 并取 `package`）
   ——这是不改上游格式前提下最实用的路径；代价是引入一处格式兼容分支。
2. **是否允许保留通用 SDK 作为只读备选**（例如仅用于纯 cangjie 工程/测试），
   还是彻底隐藏（只留鸿蒙）？你的表述倾向后者，但会影响 `~/.cangjie/sdks` 既有装的可用性。
3. **`ohos.*` 包是否要进 IDE 分析范围**（会显著增加索引/反编译量：鸿蒙 SDK 的 ohos cjo 有数十个、
   单个最大 8.6MB），还是只保证 stdlib + 依赖解析、鸿蒙 API 交给 hvigor 构建期？


---

## 8. 实现落地（按第 6 节阶段 A 完成）

| 设计点 | 落地位置 |
|---|---|
| 布局识别（鸿蒙 / 通用 / 未知）+ 目标选择 + 库根清单 | **新增** `modules/domain/toolchain/.../api/CangjieSdkLayout.kt` |
| 路径模型布局驱动（`binPath` / `stdlibPath` / 新增 `libraryRootDirs` / `isSupported`） | `modules/domain/toolchain/.../api/CjSdk.kt` |
| 门控 ①：形态判定（只收鸿蒙布局）+ 门控 ②：版本门槛（≥1.0.0） | `modules/domain/toolchain/.../impl/CjSdkDetectorImpl.kt` |
| 门控 ②：发现顺序（`.cangjie-sdk` 提前）+ 新增 `DEVECO_CANGJIE_PATH` | `modules/domain/toolchain/.../impl/CjSdkDiscovererImpl.kt` |
| 门控 ③：工程自动分配改为「布局 + 版本」双重校验，不再只看历史 `isValid` | `modules/deveco-bridge/.../hostsync/DevecoCangjieProjectInit.kt` |
| **引入标准库 + 鸿蒙开发包**：SDK 库根改为多目录，逐个注册进项目库 | `modules/domain/project-model/.../workspace/CjWorkspaceModelSync.kt` |

要点说明：

- **库根 = 标准库 + 鸿蒙开发包**，由 `CangjieSdkLayout.libraryRootDirs` 给出：
  `[<root>/compiler/modules/<target>_llvm, <root>/build/<ohos target>/ohos]`。
  `target` 选择顺序：`cangjie.sdk.target` 系统属性覆盖 → `linux_ohos_aarch64_llvm` →
  `linux_ohos_x86_64_llvm` → 宿主目标。（鸿蒙开发包只存在于 `linux_ohos_*` 目标下。）
- SDK 库根只收 `.cjo`（新增 `addPackageRoots(..., cjoOnly = true)`）：声明来自 `.cjo`，
  `.so/.a` 由构建链负责，不再作为 IDE 库根（`CJPM` 依赖包仍保持原逻辑）。
- 版本门槛默认 `1.0.0`，可用系统属性 `cangjie.sdk.minVersion` 覆盖（排查用）。
  低于门槛的 SDK 会被判为 `isValid=false` 并输出明确日志，而不是静默沿用。

### 实测核验（对已安装 SDK）

| 路径 | 结果 |
|---|---|
| `<root>/oh-uni-package.json` | 存在 |
| `<root>/compiler/bin/cjc.exe`、`compiler/envsetup.bat` | 存在 |
| `<root>/compiler/modules/linux_ohos_aarch64_llvm/std` | 存在（39 个 .cjo） |
| `<root>/build/linux_ohos_aarch64_llvm/ohos` | 存在（59 个 .cjo） |
| `<root>/build/x86_64-w64-mingw32/macro/ohos` | 存在（3 个 .cjo） |
| 判定结果 | `~/.cangjie-sdk/5.0/cangjie` → **HARMONY_OS**；`~/.cangjie/sdks/cangjie-1.0.5` → **GENERIC** |

### 尚未做（待确认后跟进）

- **设置页手选的硬校验**（拒绝非鸿蒙 SDK 并给文案）：需要动上游 intellij-ide 的 SDK configurable，
  待当前改动验证通过后再处理。
- **注册表旧项迁移**：目前是「读取时不采信、由自动发现接管」，尚未物理清理
  `config/options/cangjie-sdks.xml` 里的通用 SDK 登记项。
- **前置条件**：本机现有鸿蒙 SDK 的工具链版本为 `0.53.20`，会被版本门槛拒绝；
  需要装 **1.0.x 及以上的鸿蒙仓颉 SDK** 才能实际启用（与「跟随上游 1.0.x」的决策一致）。

---

## 9. SDK 完整性校验（部件级核对）

第 8 节的判定只到「形态 + 可执行 + 版本」——**目录像不等于部件在**。一个只放了
`compiler/` 与 `oh-uni-package.json` 的空壳目录也会被判为有效，随后在解析阶段静默失败
（「库没有可用的二进制根」或 `import std.core` 永不解析）。本节补上这一层。

### 9.1 检查项

| 级别 | 检查项 | 判据 | 缺失后果 |
|---|---|---|---|
| 必需 | SDK 形态 | `compiler/` 布局 | 不是鸿蒙 SDK，后续判定无意义 |
| 必需 | 鸿蒙组件清单 | `oh-uni-package.json` 可解析出 `version`/`apiVersion` | 无法确认组件身份（空壳目录） |
| 必需 | 编译器 | `compiler/bin/cjc[.exe]` | 取不到版本、无法编译 |
| 必需 | 平台目标 | `compiler/modules/<target>` | 没有标准库定位基准 |
| 必需 | 标准库声明 | `compiler/modules/<target>/std` 下有 `.cjo` | `std.*` 全部不解析 |
| 必需 | 标准库核心 | `std.core.cjo` 存在 | `import std.core` 不解析 |
| 必需 | 鸿蒙开发包声明 | `build/<ohos target>/ohos` 下有 `ohos.*.cjo` | `ohos.*` 无声明 |
| 建议 | 编译器前端 | `compiler/bin/cjc-frontend[.exe]` | 部分工具链调用受限 |
| 建议 | 标准库附加模块 | `modules/<target>` 下 std 之外存在模块目录 | 扩展模块无声明 |
| 建议 | 宏产物 | `build/<host triple>/macro/ohos` 下有 `.cjo` | 宏展开受限 |

必需项与 `libraryRootDirs` 一一对应——即：**校验通过 ⇔ 插件注册的两个库根都非空**。

### 9.2 落地位置

| 内容 | 位置 |
|---|---|
| 检查项模型 + 报告文案（`SdkCheckResult` / `CangjieSdkIntegrity`） | **新增** `toolchain/api/CangjieSdkIntegrity.kt` |
| 部件采集（清单解析、`std`/`ohos`/`macro` 的 `.cjo` 清单、`ohos` 目录跨 target 兜底）+ `inspect()` | `toolchain/api/CangjieSdkLayout.kt` |
| 门控前置：`isValidSdk` = 形态 + 完整性，失败输出多行报告 | `toolchain/impl/CjSdkDetectorImpl.kt` |
| `CjSdk.integrity` / `unsupportedReason`；`isSupported` 收紧 | `toolchain/api/CjSdk.kt` |
| 工程自动分配按 `homePath` 现算（完整性 + 版本），不采信注册表过期判定 | `deveco-bridge/.../hostsync/DevecoCangjieProjectInit.kt` |
| 库根缺失 / 无 classes root 时附带完整性报告 | `project-model/.../workspace/CjWorkspaceModelSync.kt` |
| build 侧刻意宽松（形态匹配即通过），不完整仅告警 | `deveco-bridge/.../hvigor/DevEcoCangjieBuildEnvProvider.kt` |

### 9.3 设计取舍

- **IDE 分析侧严格、hvigor 构建侧宽松**：构建链定位 SDK 只需要目录与组件清单，
  不该因为少一个附加模块而失败；「能否用于分析」由 IDE 侧把关。
- **不引入 JSON 依赖**：`oh-uni-package.json` 是 DevEco SDK Manager 生成的单层清单，
  按字段名提取即可（`toolchain` 是纯 domain 模块，避免为一个文件引入 Gson）。
- **跨 target 兜底**：`build` 目录有时按宿主三元组命名（`x86_64-w64-mingw32`）而非模块目标名，
  鸿蒙开发包目录改为「先按选中目标、再回退到 `.cjo` 最多的 `build/<any>/ohos`」。

### 9.4 实测核验（对本机两套 SDK 离线采集）

| SDK | 形态 | 组件清单 | std | std.core | ohos 包 | 结论 |
|---|---|---|---|---|---|---|
| `~/.cangjie-sdk/5.0/cangjie` | HARMONY_OS | 5.0.5.165 / api 15 | 39 个 `.cjo` | 有 | 59 个 `.cjo` | 完整性通过（版本 0.53.20 由版本门拒绝） |
| `~/.cangjie/sdks/cangjie-1.0.5` | GENERIC | 无 | — | — | 无 | 形态即拒 |

