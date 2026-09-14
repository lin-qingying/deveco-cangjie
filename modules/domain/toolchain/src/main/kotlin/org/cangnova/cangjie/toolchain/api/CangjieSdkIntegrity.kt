/*
 * Copyright 2026 LinQingYing. and contributors.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *
 * The use of this software is governed by the Apache License 2.0,
 * which allows users to freely use, modify, and distribute the code,
 * provided they adhere to the terms of the license.
 *
 * The software is provided "as-is", and the authors are not responsible for
 * any damages or issues arising from its use.
 *
 */

package org.cangnova.cangjie.toolchain.api

/**
 * 完整性检查项的严重级别。
 */
enum class SdkCheckSeverity {
    /** 必需项：缺失即判定 SDK 不可用（IDE 分析无法建立解析）。 */
    REQUIRED,

    /** 建议项：缺失只告警，不阻断（部分能力受限）。 */
    RECOMMENDED,
}

/**
 * 单条完整性检查结果。
 *
 * @property name 检查项名称（用户可读）
 * @property severity 严重级别
 * @property passed 是否通过
 * @property detail 通过时为实测信息（数量、版本…），失败时为缺失原因与期望
 */
data class SdkCheckResult(
    val name: String,
    val severity: SdkCheckSeverity,
    val passed: Boolean,
    val detail: String,
) {
    override fun toString(): String =
        "[${if (severity == SdkCheckSeverity.REQUIRED) "必需" else "建议"}] " +
            "${if (passed) "OK  " else "缺失"} $name - $detail"
}

/**
 * 仓颉 SDK 的完整性报告。
 *
 * 「完整性」指该 SDK 是否真的具备本插件建立仓颉解析所需的全部部件——
 * 不是"目录存在"，而是**声明真的在**：
 *
 * 1. 鸿蒙组件清单（`oh-uni-package.json`，带 version/apiVersion）；
 * 2. 编译器可执行（`compiler/bin/cjc`）；
 * 3. 平台目标（`compiler/modules/<target>`）；
 * 4. 标准库声明（`compiler/modules/<target>/std` 目录下的 `.cjo`，含 `std.core.cjo`）；
 * 5. 鸿蒙开发包声明（`build/<ohos target>/ohos/ohos.*.cjo`）。
 *
 * 第 4、5 项直接对应插件要注册进 Workspace Model 的库根：任何一项为空，
 * 编辑器里就会出现「库没有可用的二进制根」或 `import std.core` 永不解析，
 * 并且此前是**静默**发生的。校验通过 [CjSdkDetector.isValidSdk] 前置于 SDK
 * 选择阶段，把静默失败变成一条带明细的拒绝原因。
 *
 * 由 [CangjieSdkLayout.inspect] 产出；`CjSdk.integrity` 缓存同一份结果。
 */
class CangjieSdkIntegrity(
    val checks: List<SdkCheckResult>,
) {
    /** 未通过的必需项。 */
    val failedRequired: List<SdkCheckResult>
        get() = checks.filter { it.severity == SdkCheckSeverity.REQUIRED && !it.passed }

    /** 未通过的建议项。 */
    val warnings: List<SdkCheckResult>
        get() = checks.filter { it.severity == SdkCheckSeverity.RECOMMENDED && !it.passed }

    /** 全部必需项通过即视为完整。 */
    val isComplete: Boolean
        get() = failedRequired.isEmpty()

    /** 一句话结论，用于日志首行与 UI 提示。 */
    val summary: String
        get() {
            val passed = checks.count { it.passed }
            return if (isComplete) {
                "SDK 完整性校验通过（$passed/${checks.size}" +
                    if (warnings.isEmpty()) "）" else "，${warnings.size} 项建议项缺失）"
            } else {
                "SDK 完整性校验未通过：${failedRequired.size} 项必需部件缺失（$passed/${checks.size} 通过）"
            }
        }

    /** 多行报告（含每一项的判定与实测明细）。 */
    fun report(): String = buildString {
        appendLine(summary)
        checks.forEach { appendLine("  $it") }
    }.trimEnd()

    override fun toString(): String = summary
}
