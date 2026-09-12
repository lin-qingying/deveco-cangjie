#!/usr/bin/env pwsh
<#
.SYNOPSIS
    为 runIde 的 .host 宿主副本补齐「仓颉工程同步」所需的环境。

.DESCRIPTION
    实测结论（2026-09-13）：DevEco 6.1 下仓颉工程同步失败是**环境/依赖缺失**，不是插件代码问题。
    本脚本按依赖顺序补齐三层：

    1) tools/        宿主副本精简拷贝常缺 `tools`（node/hvigor/ohpm）→ hvigor 报
                     "No executable node.js file is found"。
    2) sdk/          缺 `sdk`（DEVECO_SDK_HOME 指向 <IDE>/sdk）→ hvigor 报
                     "Invalid value of 'DEVECO_SDK_HOME'"。用 junction 指向真实安装，零拷贝。
    3) @ohos/cangjie-build-support
                     hvigor 的 cangjie 支持由 hvigor-ohos-plugin 的
                     src/plugin/hooks/cangjie-register.js 动态 require 该包来注册
                     cangjieOptions schema；缺包时静默失败 → build-profile.json5 里
                     `cangjieOptions` 报 "property name must be valid"。
                     该包未发布在华为 npm 源，需从官方插件源码构建（见 build-cangjie-build-support.md）。

    仍然依赖 SDK 侧的 cangjie 组件：hvigor 按工程的 compileSdkVersion 申请
    `cangjie:<apiVersion>`，要求 SDK 目录内存在带 `oh-uni-package.json` 的 cangjie 组件
    （DevEco SDK Manager / 官方插件安装；仅有旧版组件会报 "Unable to find ... cangjie:26"）。

.NOTES
    修改 hvigor 环境变量后必须 `hvigorw --stop-daemon`，否则旧 daemon 会沿用旧环境。
#>
param(
    [string]$DevEcoHome = "C:\Program Files\Huawei\DevEco Studio",
    [string]$HostCopy   = "D:\code\intellij\cangjie\deveco\.host\devEco-studio",
    [string]$CangjieBuildSupportPrebuilt = "D:\code\intellij\cangjie\deveco\.host\cangjie-build-support-5.1.3"
)

$ErrorActionPreference = "Continue"

function Step($msg) { Write-Host "== $msg" -ForegroundColor Cyan }

Step "1/3 校验宿主副本存在"
if (-not (Test-Path $HostCopy)) { Write-Error "宿主副本不存在：$HostCopy"; exit 1 }

Step "2/3 补齐 tools 与 sdk"
$tools = Join-Path $HostCopy "tools"
if (-not (Test-Path (Join-Path $tools "node\node.exe"))) {
    Write-Host "  tools 缺失 → robocopy 完整拷贝（约 967MB / 2.8 万文件，耗时数分钟）"
    robocopy (Join-Path $DevEcoHome "tools") $tools /E /NFL /NDL /NJH /NJS /MT:8 | Out-Null
} else {
    Write-Host "  tools 已就位"
}

$sdk = Join-Path $HostCopy "sdk"
if (-not (Test-Path $sdk)) {
    Write-Host "  sdk 缺失 → 创建 junction（零拷贝）"
    New-Item -ItemType Junction -Path $sdk -Target (Join-Path $DevEcoHome "sdk") | Out-Null
} else {
    Write-Host "  sdk 已就位"
}

Step "3/3 安装 @ohos/cangjie-build-support（cangjie schema 注册）"
$target = Join-Path $HostCopy "tools\hvigor\hvigor-ohos-plugin\node_modules\@ohos\cangjie-build-support"
if (Test-Path (Join-Path $target "index.js")) {
    Write-Host "  已安装"
} elseif (Test-Path (Join-Path $CangjieBuildSupportPrebuilt "index.js")) {
    New-Item -ItemType Directory -Force -Path $target | Out-Null
    Copy-Item (Join-Path $CangjieBuildSupportPrebuilt "*") $target -Recurse -Force
    Write-Host "  已从 $CangjieBuildSupportPrebuilt 安装"
} else {
    Write-Warning "  未找到预构建产物：$CangjieBuildSupportPrebuilt —— 请先按 build-cangjie-build-support.md 构建"
}

Write-Host ""
Write-Host "完成后请重启 DevEco（runIde）并重新同步工程。" -ForegroundColor Yellow
Write-Host "若曾运行过 hvigor，请先执行：<IDE>\tools\node\node.exe <IDE>\tools\hvigor\bin\hvigorw.js --stop-daemon" -ForegroundColor Yellow
