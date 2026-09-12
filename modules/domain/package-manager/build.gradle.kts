import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

// 包管理（移植自 intellij-ide modules/domain/package-manager）：cjpm/toml 配置、依赖解析、命令与运行扩展。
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

val cangjieForIdeJars = files(cangjieJar(":psi"), cangjieJar(":common"))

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
    implementation(project(":modules:domain:toolchain"))
    implementation(project(":modules:domain:project-model"))
    implementation(project(":modules:ide:ux"))
    implementation(project(":modules:ide:run"))
    implementation(project(":modules:ide:base"))
    implementation(project(":modules:ide:project"))

    // cjpm toml / json5 配置解析。
    implementation(libs.bundles.jackson)

    compileOnly(cangjieForIdeJars)

    testImplementation(kotlin("test"))
    testImplementation(cangjieForIdeJars)

    if (devEcoHome.isPresent) {
        // 宿主内置 JSON 插件，运行时由宿主提供。
        compileOnly(fileTree(File(devEcoHome.get(), "plugins/json/lib")) { include("*.jar", "modules/*.jar") })
    }
    if (devEcoHome.isPresent) {
        // 宿主内置 TOML 插件（TOML PSI），运行时由宿主提供。
        compileOnly(fileTree(File(devEcoHome.get(), "plugins/toml/lib")) { include("*.jar", "modules/*.jar") })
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
        // 宿主模式（.host 副本）的 bundledPlugins 清单为空，bundledPlugin() 解析不到，
        // 改由 dependencies 对宿主 plugins/{json,toml} 的 compileOnly fileTree 提供。
        if (!devEcoHome.isPresent) {
            bundledPlugin("com.intellij.modules.json")
            bundledPlugin("org.toml.lang")
        }
    }
}
