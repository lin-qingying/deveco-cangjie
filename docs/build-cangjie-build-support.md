# 仓颉 hvigor 构建支撑（@ohos/cangjie-build-support）

## 问题现象

仓颉工程 sync 失败，hvigor 报：

```
Configuration Error
  instancePath: 'buildOption',
  keyword: 'propertyNames',
  params: { propertyName: 'cangjieOptions' },
  message: 'property name must be valid',
  location: '.../entry/build-profile.json5:3:19'
```

即 `cangjieOptions` 不在 hvigor 运行期 schema 里。根因是 DevEco 的 hvigor 对仓颉支持是
**动态注册**的：

- `tools/hvigor/hvigor-ohos-plugin/src/plugin/hooks/cangjie-register.js` 的
  `CangjieRegisterService.dealCangjieSchema()` 会 `require("@ohos/cangjie-build-support/index")`
  并调用 `handleCangjieSchema()` 注册 schema；
- 该 require **失败时只打 debug 日志**（静默），于是 schema 缺失；
- `tools/hvigor/hvigor-ohos-plugin/package.json` 里本就声明了依赖
  `"@ohos/cangjie-build-support": "5.1.2"`——**本机 DevEco 安装未随附该包**
  （真实安装与 `.host` 副本的 `hvigor-ohos-plugin/node_modules/@ohos/` 下都没有），
  该包由**官方仓颉插件安装时投放**，本机未装官方仓颉插件故缺失。

## hvigor 侧的两条启用路径

实测（2026-09-13，工程 `MyApplication8`，`.host` 宿主副本）确认有**两条独立通路**，
只要命中其一，`cangjieOptions` 校验即可通过：

| 路径 | 前提 | 说明 |
|---|---|---|
| **A. 动态注册** | `@ohos/cangjie-build-support` 落在 `cangjie-register.js` 的 require 解析链上 | `require` 从 `<IDE>/tools/hvigor/hvigor-ohos-plugin/src/plugin/hooks/` 逐级上溯，故安装到 `<IDE>/tools/hvigor/hvigor-ohos-plugin/node_modules/@ohos/`（或 `<IDE>/tools/hvigor/node_modules/@ohos/`） |
| **B. 插件环境注入** | 环境变量 `DEVECO_CANGJIE_PLUGIN_ENABLED=true` | 由 deveco 的 `DevEcoCangjieBuildEnvProvider` 注入，**无需包**即可通过校验 |

> `hvigorw.js` 里的 `A()` 逻辑（消费 `CANGJIE_BUILD_SUPPORT_PATH` / `DEVECO_CANGJIE_PATH` /
> `DEVECO_HVIGOR_CANGJIE_PLUGIN`）作用是**把包链接到工程 `node_modules/@ohos/`**。实测该路径
> 在「IDE 直接调用 `<IDE>/tools/hvigor/bin/hvigorw.js`」场景下**不改变 require 起点**
> （require 仍从 IDE 目录解析），所以指望它单独生效并不可靠——路径 B 才是插件可用的正解。

## deveco 侧实现（已提交）

**环境注入**：`com.huawei.deveco.hvigor` / `extendEnvProvider`
→ `org.cangnova.cangjie.deveco.bridge.hvigor.DevEcoCangjieBuildEnvProvider`
（对标官方 `sdk-mgmt` 的 `CangjieBuildEnvImpl`），注入：

| 变量 | 值 |
|---|---|
| `DEVECO_CANGJIE_CONFIG_PATH` | `PathManager.getConfigPath()` |
| `DEVECO_CANGJIE_PLUGIN_ENABLED` | `true` |
| `DEVECO_HVIGOR_CANGJIE_PLUGIN` | `<plugin>/lib/hvigor/cangjie-build-support`（目录存在时） |
| `DEVECO_CANGJIE_SDK_PATH` | 环境变量覆盖 → 工具链 `CjSdkDiscoverer`/`CjSdkDetector` 发现的有效 SDK |
| `CANGJIE_COMPATIBLE_SDK_PATH` / `CANGJIE_HARMONY_SDK_PATH` / `CANGJIE_OPEN_HARMONY_SDK_PATH` | 对应 IDE system property 透传（官方同款） |

**包分发**：`product/hvigor/cangjie-build-support`（本包构建产物）经
`product/build.gradle.kts` 的 `prepareSandbox` spec 打包到
`cangjie-deveco/lib/hvigor/cangjie-build-support`（对标官方插件的 `lib/hvigor/cangjie-build-support`）。

## 构建本包（Windows，使用 DevEco 自带 node/npm）

该包**未发布到华为 npm 源**（`repo.harmonyos.com/npm` 返回 404），官方随插件分发，
因此需要自行构建。源码位于上游镜像：

```
external/cangjie_deveco_plugins/build-support/   （name: @ohos/cangjie-build-support, version: 5.1.3）
```

> 镜像目录**只读**，必须复制到临时目录再构建。

```powershell
$node = "<IDE>\tools\node"                    # 例如 .host/devEco-studio/tools/node
$work = "$env:TEMP\cjbs"
Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item "<repo>\external\cangjie_deveco_plugins\build-support" $work -Recurse

Push-Location $work
& "$node\npm.cmd" config set @ohos:registry https://repo.harmonyos.com/npm/ --location=project
& "$node\npm.cmd" config set registry      https://repo.huaweicloud.com/repository/npm/ --location=project
& "$node\npm.cmd" install --ignore-scripts --no-audit --no-fund   # 147 个包，约 1 分钟
& "$node\npm.cmd" run build                                        # tsc 编译
Pop-Location
```

产物：`index.js` / `index.d.ts` / `src/**` / `res/*.json`（`res/` 是 schema 数据，必须一起部署）。
放到仓库 `product/hvigor/cangjie-build-support/` 即可随插件打包。

## 手工兜底（仅用于无插件的排障）

若临时需要在**不经插件**的情况下排障，可把包覆盖安装到 IDE 侧（**需管理员权限**，
`C:\Program Files\...` 普通用户只读）：

```
<IDE>/tools/hvigor/hvigor-ohos-plugin/node_modules/@ohos/cangjie-build-support/
```

或运行仓库脚本（含 `.host` 的 tools/sdk 补齐）：

```powershell
pwsh tools/setup-host-cangjie-sync-env.ps1
```

## 验证

```powershell
# 必须停掉旧 daemon，否则沿用旧环境/旧模块
& "<IDE>\tools\node\node.exe" "<IDE>\tools\hvigor\bin\hvigorw.js" --stop-daemon

# 在工程目录执行（IDE 会自行设置 DEVECO_SDK_HOME；手工验证时需自行指定）
$env:DEVECO_SDK_HOME = "<IDE>\sdk"
$env:DEVECO_CANGJIE_PLUGIN_ENABLED = "true"        # 路径 B
& "<IDE>\tools\node\node.exe" "<IDE>\tools\hvigor\bin\hvigorw.js" --sync -p product=default --analyze=normal --parallel --incremental
```

判读：

| 输出 | 含义 |
|---|---|
| `property name must be valid ... cangjieOptions` | 两条路径都没命中（包缺失且未注入 `DEVECO_CANGJIE_PLUGIN_ENABLED`） |
| `Unable to find the following components: cangjie:<api>` | schema 已就绪 ✓，但 **SDK 侧缺与工程 compileSdkVersion 匹配的 cangjie 组件**（要求目录内有 `oh-uni-package.json`，由 DevEco SDK Manager / 官方插件安装） |
| sync 成功 | 全链路通 |

## 实测记录（2026-09-13）

| # | IDE 侧包 | 工程侧包 | `DEVECO_CANGJIE_PLUGIN_ENABLED` | daemon | 结果 |
|---|---|---|---|---|---|
| 1 | 有 | — | 未设 | 有 | **成功**（上一轮：装包后前进到 `cangjie:26`） |
| 2 | 无 | 无 | 未设 | 有 | 失败（cangjieOptions） |
| 3 | 无 | 有 | 未设 | 有 | 失败 |
| 4 | 无 | 有 | 未设 | `--no-daemon` | 失败 |
| 5 | 有 | 有 | 未设 | `--no-daemon` | 失败 |
| 6 | 有 | 无（移走） | **设** | 有 | **成功**（`cangjie:26`） |
| 7 | 无 | 无 | **设** | 有 | **成功**（`cangjie:26`） |

结论：**注入 `DEVECO_CANGJIE_PLUGIN_ENABLED=true` 即可通过 schema 校验**；
`--no-daemon` 与未注入该变量是此前失败的两大原因。

> 隔离实验提示：hvigor daemon 会缓存模块与进程环境。`--stop-daemon` 可能报
> `process pid N is not a hvigor daemon / Stopped 0 daemon`，此时旧 daemon 可能仍在复用，
> 导致结果不可信；必要时先确认无残留 node 进程再测。

## SDK 组件定位（`Unable to find the following components: cangjie:<api>`）

schema 就绪后若报此错，说明 hvigor 已加载仓颉构建支撑，但**没定位到仓颉 SDK 目录**。

**hvigor 侧定位链**（`cangjie-build-support/src/sdk/cangjie-sdk-info.ts`，HarmonyOS 分支）：

1. `CANGJIE_COMPATIBLE_SDK_PATH` ?? `CANGJIE_HARMONY_SDK_PATH` ?? `DEVECO_CANGJIE_PATH` ?? `DEVECO_CANGJIE_HOME`
2. `DEVECO_CANGJIE_SDK_PATH`（自定义）
3. `%USERPROFILE%/.cangjie-sdk/<CURRENT_IDE_VERSION>/cangjie`

任一命中即用。判定条件是**目录存在且含 `uni-package.json` 或 `oh-uni-package.json`**，
**不校验 apiVersion**（apiVersion 只作为组件 map 的 key 传入）。因此指向机器上已安装的
任意版本仓颉 SDK 即可满足工程的 `compileSdkVersion`，无需版本号对齐。

**关键坑**：第 3 步的 `CURRENT_IDE_VERSION` 取自**工程** `hvigor-config.json5` 的
`modelVersion` 前两段（`"26.0.0"` → `"26.0"`），**不是 DevEco 的版本**；而 DevEco 实际
安装目录常是别的名字（本机为 `5.0`）→ 于是报 `cangjie:26`。

**deveco 的修复**（`DevEcoCangjieBuildEnvProvider.locateCangjieSdk()`，命中上面第 2 步）：

1. `DEVECO_CANGJIE_SDK_PATH` 环境变量显式覆盖；
2. `%USERPROFILE%/.cangjie-sdk/<IDE 短版本>/cangjie`；缺失时**回退扫描 `.cangjie-sdk`
   下任意版本目录**（因为 hvigor 按工程 modelVersion 取版本，可能与 IDE 短版本不同）；
3. 工具链 `CjSdkDiscoverer` 兜底——注意其 `discoverSdkPaths` 只搜 `~/.cangjie`、
   `~/cangjie`、`~/.local/cangjie`、`~/sdk/cangjie`，**不含 `.cangjie-sdk`**，
   所以第 2 步不可省。

**实测**：手工注入 `DEVECO_CANGJIE_SDK_PATH=~/.cangjie-sdk/5.0/cangjie` 后，同步**不再报
`cangjie:26`**，进入实际构建阶段（21 分钟未失败；修复前 8 秒即失败）。

## 已知坑

- **IDE 安装目录只读**：`C:\Program Files\Huawei\DevEco Studio\` 下 `tools/`、`plugins/`
  对普通用户均不可写（`touch` 失败），因此**插件无法自动把包投放进 IDE 的 hvigor 目录**——
  这也是采用路径 B（环境变量）的原因。
- **hvigor daemon 缓存进程环境**：改环境变量后必须 `--stop-daemon`。
- 该包运行期会深引用 `@ohos/hvigor/src/**` 与 `@ohos/hvigor-ohos-plugin/src/**`
  （IDE 自带包），因此**手工安装**位置必须落在 IDE 的 hvigor 目录树内。
- **已解决**：`Unable to find the following components: cangjie:26` 见上节「SDK 组件定位」
  ——hvigor 虽按工程 `modelVersion` 推导目录名（如 `26.0`），但实际**不校验 apiVersion**，
  插件注入 DevEco 管理目录（本机 `~/.cangjie-sdk/5.0/cangjie`）即可通过。
