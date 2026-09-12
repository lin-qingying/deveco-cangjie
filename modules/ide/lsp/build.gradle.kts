import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

// 可选的 LSP 客户端壳（移植自 intellij-ide modules/ide/lsp，基于 LSP4IJ）。
// 架构定位：仅承载外部服务对接，不是语义主链路（语义走 Analysis API + CFIR）。
val devEcoHome = providers.environmentVariable("DEVECO_HOME")
    .orElse(providers.gradleProperty("devEcoHome"))
val syncPlatformVersion = providers.gradleProperty("devecoSyncPlatformVersion")
val cangjieIdeVersion = providers.gradleProperty("cangjieIdeVersion")
val cangjieRootDir = rootProject.layout.projectDirectory.asFile.parentFile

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
        ":psi",
        ":common",
        ":code-insight:highlighting",
        ":analysis:analysis-api",
        ":analysis:analysis-api-cfir",
    ).map(::cangjieJar),
)

kotlin {
    jvmToolchain(21)
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_21)
        freeCompilerArgs.add("-Xjvm-default=all")
        freeCompilerArgs.add("-Xskip-prerelease-check")
    }
}

dependencies {
    implementation(kotlin("stdlib"))
    implementation(project(":modules:foundation"))
    implementation(project(":modules:domain:telemetry"))
    implementation(project(":modules:domain:toolchain"))
    implementation(project(":modules:domain:project-model"))
    implementation(project(":modules:ide:base"))

    // LSP 侧复用共享 code-insight/highlighting 的高亮 key，故相关制品进编译类路径。
    compileOnly(cangjieForIdeJars)

    testImplementation(kotlin("test"))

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
        plugins("com.redhat.devtools.lsp4ij:0.19.2")
    }
}
