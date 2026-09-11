package org.cangnova.cangjie.deveco.schema

import com.intellij.openapi.project.Project
import com.intellij.openapi.vfs.VirtualFile
import com.jetbrains.jsonSchema.extension.JsonSchemaFileProvider
import com.jetbrains.jsonSchema.extension.JsonSchemaProviderFactory
import com.jetbrains.jsonSchema.extension.SchemaType
import com.jetbrains.jsonSchema.impl.JsonSchemaVersion
import java.util.concurrent.ConcurrentHashMap

/**
 * 把一个 [HarmonySchemaKind] 暴露为平台 JSON Schema provider。
 *
 * schema 资源随插件打包（classpath resource），经上游
 * [JsonSchemaProviderFactory.getResourceFile] 解析为 [VirtualFile]，再由宿主 JSON 支持
 * 在 `*.json5` 编辑器中提供补全、悬浮与合规性校验。
 *
 * 解析结果按资源路径缓存，避免每次校验重复查 VFS。
 */
class HarmonyJsonSchemaFileProvider(
    private val project: Project,
    private val kind: HarmonySchemaKind,
) : JsonSchemaFileProvider {
    override fun isAvailable(file: VirtualFile): Boolean = kind.matches(project, file)

    override fun getName(): String = kind.schemaId

    override fun getPresentableName(): String = kind.presentableName

    override fun getSchemaFile(): VirtualFile? = schemaFileFor(kind.resourcePath)

    override fun getSchemaType(): SchemaType = SchemaType.embeddedSchema

    override fun getSchemaVersion(): JsonSchemaVersion = JsonSchemaVersion.SCHEMA_2020_12

    companion object {
        private val schemaFiles = ConcurrentHashMap<String, VirtualFile>()

        /** 解析并缓存打包的 schema 资源；缺失时返回 `null`（平台会跳过该 provider）。 */
        fun schemaFileFor(resourcePath: String): VirtualFile? {
            schemaFiles[resourcePath]?.let { return it }
            val resolved = JsonSchemaProviderFactory.getResourceFile(
                HarmonyJsonSchemaFileProvider::class.java,
                resourcePath,
            ) ?: return null
            schemaFiles[resourcePath] = resolved
            return resolved
        }
    }
}
