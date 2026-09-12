# 构建 @ohos/cangjie-build-support（仓颉 hvigor 插件）

## 为什么要它

DevEco 的 hvigor 侧对仓颉的支持是**动态**的：

- `tools/hvigor/hvigor-ohos-plugin/src/plugin/hooks/cangjie-register.js` 里
  `CangjieRegisterService.dealCangjieSchema()` 会
  `require("@ohos/cangjie-build-support/index")` 并调用 `handleCangjieSchema()`；
- 该 require 失败时**只打 debug 日志**（静默）；
- 于是 `build-profile.json5` 的 `cangjieOptions` 不在运行期 schema 里，hvigor 报：
  `property name must be valid ... propertyName: 'cangjieOptions'`。

该包**未发布到华为 npm 源**（`repo.harmonyos.com/npm` 返回 404），官方是随插件分发的，
因此需要自行构建。源码位于上游镜像：

```
external/cangjie_deveco_plugins/build-support/   （name: @ohos/cangjie-build-support, version: 5.1.3）
```

> 注意：镜像目录**只读**，必须复制到临时目录再构建。

## 构建步骤（Windows，使用 DevEco 自带 node/npm）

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

## 安装位置

放到 hvigor-ohos-plugin 的 node_modules 下，使 `cangjie-register.js` 的 require 能命中：

```
<IDE>/tools/hvigor/hvigor-ohos-plugin/node_modules/@ohos/cangjie-build-support/
```

或者运行仓库脚本（含 tools/sdk 补齐）：

```powershell
pwsh tools/setup-host-cangjie-sync-env.ps1
```

## 验证

```powershell
# 必须停掉旧 daemon，否则沿用旧环境
& "<IDE>\tools\node\node.exe" "<IDE>\tools\hvigor\bin\hvigorw.js" --stop-daemon

# 在工程目录执行（IDE 会自行设置 DEVECO_SDK_HOME，手工验证时需自行指定）
$env:DEVECO_SDK_HOME = "<IDE>\sdk"
& "<IDE>\tools\node\node.exe" "<IDE>\tools\hvigor\bin\hvigorw.js" --sync -p product=default --analyze=normal --parallel --incremental
```

判读：
- 仍报 `cangjieOptions property name must be valid` → 第 3 层（本包）未生效；
- 报 `Unable to find the following components: cangjie:<api>` → 本包已生效，但 **SDK 侧缺
  与工程 compileSdkVersion 匹配的 cangjie 组件**（要求目录内有 `oh-uni-package.json`，
  DevEco SDK Manager / 官方插件负责安装）；
- 通过则输出 sync 成功。

## 已知坑

- hvigor daemon 缓存进程环境：改环境变量后必须 `--stop-daemon`。
- 该包运行期会深引用 `@ohos/hvigor/src/**` 与 `@ohos/hvigor-ohos-plugin/src/**`
  （IDE 自带包），因此安装位置必须落在 IDE 的 hvigor 目录树内。
