import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

val devEcoHome = providers.environmentVariable("DEVECO_HOME")
    .orElse(providers.gradleProperty("devEcoHome"))
val syncPlatformVersion = providers.gradleProperty("devecoSyncPlatformVersion")

kotlin {
    jvmToolchain(21)
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_21)
        freeCompilerArgs.add("-Xjvm-default=all")
        // 上游 for-ide jar 由 pre-release Kotlin 产出；本插件模块消费其符号时放行该检查。
        // 对齐做法见主仓库 includeBuild 源码接入（等同版本，无需此参数）；此处文件方式接入需显式放行。
        freeCompilerArgs.add("-Xskip-prerelease-check")
        // 文档悬浮链路（CangJieDocumentationTarget）沿用上游 context(CaSession) 写法；
        // Kotlin 2.2 中 context parameters 仍需显式开启。
        freeCompilerArgs.add("-Xcontext-parameters")
    }
}

val cangjieIdeVersion = providers.gradleProperty("cangjieIdeVersion")
val cangjieRootDir = rootProject.layout.projectDirectory.asFile.parentFile

// 上游 for-ide 工件：主仓库源码模块路径 → 其构建产物 jar（<模块>/build/libs/<名>-<version>.jar）。
// 语言壳编译期复用其 Language/PSI/lexer/highlighter 基类，与 product 的 runtimeOnly 口径一致。
fun cangjieJar(projectPath: String): File {
    val segments = projectPath.removePrefix(":").split(":")
    val baseName = segments.last()
    return File(
        cangjieRootDir,
        segments.joinToString(File.separator) + File.separator + "build" + File.separator +
            "libs" + File.separator + "$baseName-${cangjieIdeVersion.get()}.jar",
    )
}

val cangjieForIdeJars = files(
    listOf(
        ":common",
        ":psi",
        ":code-insight:api",
        ":code-insight:highlighting",
        ":code-insight:formatting",
        ":code-insight:folding",
        ":cfir:cfir-common",
        ":cfir:cfir-cones",
        ":cfir:cfir-tree",
        ":analysis:analysis-api",
        ":analysis:analysis-api-platform-interface",
        ":analysis:analysis-api-impl-base",
        ":analysis:analysis-api-cfir",
        ":analysis:analysis-api-standalone",
        ":analysis:low-level-api-cfir",
        ":analysis:decompiled:decompiler-to-psi",
        ":analysis:cj-references",
        // 文档链路（cDocUtil）依赖 org.cangnova.cangjie.utils.toLowerCaseAsciiOnly（util 模块）。
        ":util",
    ).map(::cangjieJar)
)

dependencies {
    implementation(kotlin("stdlib"))
    implementation(project(":modules:deveco-bridge"))
    implementation(project(":modules:core"))
    // Analysis API IDE 宿主层（analysisApiPlatform）引用 toolchain 的 CjProjectSdkConfig
    // 与 project-model 的 CjProjectSettingsBase（SDK/设置变更监听）。
    implementation(project(":modules:domain:toolchain"))
    implementation(project(":modules:domain:project-model"))
    implementation(project(":modules:foundation"))

    compileOnly(cangjieForIdeJars)

    testImplementation(kotlin("test"))
    testImplementation(cangjieForIdeJars)

    // schema 资源为 JSON 文档，单测用 Jackson 校验其结构（仅测试期依赖）。
    testImplementation(libs.bundles.jackson)

    if (devEcoHome.isPresent) {
        // 宿主内置 JSON 插件（提供 com.jetbrains.jsonSchema.* 与 JSON 语言 API），运行时由宿主提供。
        compileOnly(fileTree(File(devEcoHome.get(), "plugins/json/lib")) { include("*.jar", "modules/*.jar") })
    }
    intellijPlatform {
        if (devEcoHome.isPresent) {
            // 宿主模式：使用本地 DevEco（.host 副本，product-info.json 已补 bundledPlugins）作为平台与运行宿主。
            local(file(devEcoHome.get()))
        } else {
            intellijIdea(syncPlatformVersion.get())
        }
        // DevEco 安装不含 lib/testFramework.jar，testFramework 对 local(DevEco) 解析为空
        // （IDE 同步报 "List is empty."）——仅 fallback 基线启用；host 模式下平台测试框架缺失。
        if (!devEcoHome.isPresent) {
            testFramework(TestFrameworkType.Platform)
        }
        // 宿主 JSON 插件提供 JavaScript.JsonSchema.ProviderFactory 扩展点与 JsonSchema* API
        // （com.jetbrains.jsonSchema.*，位于 plugins/json）。宿主提供，不随本插件打包。
        // 宿主模式（.host 副本）的 bundledPlugins 清单为空，bundledPlugin() 解析不到，
        // 改由 dependencies 对宿主 plugins/json 的 compileOnly fileTree 提供。
        if (!devEcoHome.isPresent) {
            bundledPlugin("com.intellij.modules.json")
        }
    }
}