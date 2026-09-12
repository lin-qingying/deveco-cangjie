import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

// 基础设施：消息 bundle、常量、通用工具（Strings / fileUtils / pathUtil / CjResult 等）。
// 移植自 intellij-ide modules/foundation（按需分批移植，当前仅纳入核心子集）。
// 消息 bundle 基类 AbstractCangJieBundle 来自上游 for-ide（psi jar）。
val devEcoHome = providers.environmentVariable("DEVECO_HOME")
    .orElse(providers.gradleProperty("devEcoHome"))
val syncPlatformVersion = providers.gradleProperty("devecoSyncPlatformVersion")
val cangjieIdeVersion = providers.gradleProperty("cangjieIdeVersion")
val cangjieRootDir = rootProject.layout.projectDirectory.asFile.parentFile

/** 上游 for-ide 工件路径：`<模块>/build/libs/<名>-<version>.jar`。 */
fun cangjieJar(projectPath: String): File {
    val segments = projectPath.removePrefix(":").split(":")
    val baseName = segments.last()
    return File(
        cangjieRootDir,
        segments.joinToString(File.separator) + File.separator + "build" + File.separator +
            "libs" + File.separator + "$baseName-${cangjieIdeVersion.get()}.jar",
    )
}

// 上游 for-ide 工件：消息基类（psi）、Name（psi）、analysis 平台接口（projectStructure 等）。
val cangjieForIdeJars = files(
    listOf(
        ":psi",
        ":common",
        ":analysis:analysis-api",
        ":analysis:analysis-api-platform-interface",
    ).map(::cangjieJar),
)

kotlin {
    jvmToolchain(21)
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_21)
        freeCompilerArgs.add("-Xjvm-default=all")
        // 上游 for-ide jar 由 pre-release Kotlin 产出；消费其符号时放行该检查。
        freeCompilerArgs.add("-Xskip-prerelease-check")
    }
}

dependencies {
    implementation(kotlin("stdlib"))
    // ImmutableMap 等使用 vavr 容器（对齐 intellij-ide foundation 的依赖）。
    implementation(libs.vavr)
    // namedpipe：okio 读写 + kotlin-logging；JNA（Windows 命名管道）由宿主 lib 提供，编译期仅声明。
    implementation(libs.okio)
    implementation("io.github.oshai:kotlin-logging-jvm:6.0.9")
    compileOnly("net.java.dev.jna:jna:5.14.0")
    compileOnly("net.java.dev.jna:jna-platform:5.14.0")

    compileOnly(cangjieForIdeJars)

    testImplementation(kotlin("test"))
    testImplementation(cangjieForIdeJars)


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
        // utils/jsonSchema/SimpleJsonSchemaFileProvider 使用宿主 JSON 插件 API。
        // 宿主模式（.host 副本）的 bundledPlugins 清单为空，bundledPlugin() 解析不到，
        // 改由 dependencies 中对宿主 plugins/json 的 compileOnly fileTree 提供。
        if (!devEcoHome.isPresent) {
            bundledPlugin("com.intellij.modules.json")
        }
    }
}
