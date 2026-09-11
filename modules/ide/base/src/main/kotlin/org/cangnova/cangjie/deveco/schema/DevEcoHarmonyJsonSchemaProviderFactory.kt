package org.cangnova.cangjie.deveco.schema

import com.intellij.openapi.project.Project
import com.jetbrains.jsonSchema.extension.JsonSchemaFileProvider
import com.jetbrains.jsonSchema.extension.JsonSchemaProviderFactory

/**
 * 鸿蒙工程 JSON5 配置的 JSON Schema provider 工厂（自实现）。
 *
 * 替代官方 `CjBuildProfileSchemaProviderFactory`：
 * - 不复用官方/宿主类，也不依赖官方写入 IDE 配置目录的 schema 缓存；
 * - schema 直接随本插件分发，覆盖工程/模块 `build-profile.json5`、`module.json5`、`oh-package.json5`；
 * - 挂载在宿主 JSON 插件声明的 `JavaScript.JsonSchema.ProviderFactory` 扩展点上。
 *
 * 与官方实现的差异：官方区分"中国区/非中国区"并从 SDK 读取 schema；本实现统一使用
 * 插件内置 schema，避免对 SDK 布局与区域配置的耦合，后续如需读取 SDK schema 可在
 * [HarmonyJsonSchemaFileProvider.getSchemaFile] 处扩展。
 */
class DevEcoHarmonyJsonSchemaProviderFactory : JsonSchemaProviderFactory {
    override fun getProviders(project: Project): List<JsonSchemaFileProvider> =
        HarmonySchemaKind.entries.map { HarmonyJsonSchemaFileProvider(project, it) }
}
