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
 * The use of this source code is governed by the Apache License 2.0,
 * which allows users to freely use, modify, and distribute the code,
 * provided they adhere to the terms of the license.
 *
 * The software is provided "as-is", and the authors are not responsible for
 * any damages or issues arising from its use.
 *
 */

package org.cangnova.cangjie.toolchain.impl

import com.intellij.openapi.util.SystemInfo
import org.cangnova.cangjie.toolchain.api.CjSdkDetector
import org.cangnova.cangjie.toolchain.api.CjSdkDiscoverer
import java.nio.file.Path
import java.nio.file.Paths
import kotlin.io.path.exists
import kotlin.io.path.isDirectory
import kotlin.io.path.listDirectoryEntries

/**
 * SDK 发现器的默认实现
 *
 * 移植自 intellij-ide `modules/domain/toolchain/impl/CjSdkDiscovererImpl.kt`：
 * 依次从环境变量、常见安装位置、用户主目录中发现仓颉 SDK。
 */
internal class CjSdkDiscovererImpl : CjSdkDiscoverer {
    override val priority: Int = 0

    override val displayName: String = "Default CangJie SDK Discoverer"

    private val detector: CjSdkDetector?
        get() = CjSdkDetector.getInstance()

    override fun discoverSdkPaths(): List<Path> {
        val paths = mutableListOf<Path>()
        paths.addAll(discoverFromEnvironment())
        paths.addAll(discoverFromCommonLocations())
        paths.addAll(discoverFromUserHome())
        return paths.filter { detector?.isValidSdk(it) == true }.distinct()
    }

    override fun searchSdkPaths(searchPath: Path, recursive: Boolean, maxDepth: Int): List<Path> {
        if (!searchPath.exists() || !searchPath.isDirectory()) return emptyList()

        val results = mutableListOf<Path>()
        val det = detector ?: return emptyList()

        if (det.isValidSdk(searchPath)) {
            results.add(searchPath)
        }

        if (recursive && maxDepth > 0) {
            try {
                searchPath.listDirectoryEntries()
                    .filter { it.isDirectory() }
                    .forEach { subPath -> results.addAll(searchSdkPaths(subPath, true, maxDepth - 1)) }
            } catch (e: Exception) {
                // 忽略访问错误
            }
        }

        return results.distinct()
    }

    /** 从环境变量发现：DEVECO_CANGJIE_PATH / CANGJIE_HOME / CANGJIE_SDK / PATH 中的 `bin` 父目录。 */
    private fun discoverFromEnvironment(): List<Path> {
        val paths = mutableListOf<Path>()

        // 官方 DevEco 插件的 SDK 根覆盖开关（对标 official sdk-mgmt 的
        // CangjieSdkUtil.getSdkDefaultPath：`$DEVECO_CANGJIE_PATH` 或 `%USERPROFILE%/.cangjie-sdk`）。
        System.getenv("DEVECO_CANGJIE_PATH")?.let { env ->
            Paths.get(env).takeIf { it.exists() }?.let(paths::add)
        }
        System.getenv("CANGJIE_HOME")?.let { home ->
            Paths.get(home).takeIf { it.exists() }?.let(paths::add)
        }
        System.getenv("CANGJIE_SDK")?.let { sdk ->
            Paths.get(sdk).takeIf { it.exists() }?.let(paths::add)
        }

        System.getenv("PATH")?.split(System.getProperty("path.separator"))?.forEach { pathEntry ->
            try {
                val path = Paths.get(pathEntry)
                if (path.exists() && path.fileName?.toString() == "bin") {
                    path.parent?.takeIf { it.exists() }?.let(paths::add)
                }
            } catch (e: Exception) {
                // 忽略无效路径
            }
        }

        return paths
    }

    /** 从平台常见安装位置发现。 */
    private fun discoverFromCommonLocations(): List<Path> {
        val paths = mutableListOf<Path>()

        val locations: List<String> = when {
            SystemInfo.isWindows -> listOfNotNull(
                "C:\\Program Files\\CangJie",
                "C:\\Program Files (x86)\\CangJie",
                "C:\\CangJie",
                System.getenv("LOCALAPPDATA")?.let { "$it\\CangJie" },
            )

            SystemInfo.isMac -> listOf(
                "/usr/local/cangjie",
                "/opt/cangjie",
                "/Library/CangJie",
                "/Applications/CangJie",
            )

            SystemInfo.isLinux -> listOf(
                "/usr/local/cangjie",
                "/opt/cangjie",
                "/usr/cangjie",
            )

            else -> emptyList()
        }

        locations.forEach { location ->
            paths.addAll(searchSdkPaths(Paths.get(location), recursive = true, maxDepth = 2))
        }

        return paths
    }

    /** 从用户主目录发现。 */
    private fun discoverFromUserHome(): List<Path> {
        val paths = mutableListOf<Path>()
        val userHome = System.getProperty("user.home") ?: return paths

        // `.cangjie-sdk` 是 DevEco SDK Manager 的管理目录（`<版本>/cangjie` 布局，即**鸿蒙**仓颉 SDK），
        // 本插件只支持它，因此排在最前（CjSdkDetector 会按布局拒绝通用 SDK，顺序只影响优先级）。
        // `.cangjie` / `cangjie` 等是通用仓颉 SDK 的常见位置，保留在后方以供识别与日志说明。
        listOf(".cangjie-sdk", ".cangjie", "cangjie", ".local/cangjie", "sdk/cangjie").forEach { subPath ->
            paths.addAll(searchSdkPaths(Paths.get(userHome, subPath), recursive = true, maxDepth = 2))
        }

        return paths
    }
}
