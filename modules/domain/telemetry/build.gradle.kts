import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

// 遥测（移植自 intellij-ide modules/domain/telemetry，仅依赖 foundation）。
val devEcoHome = providers.environmentVariable("DEVECO_HOME")
    .orElse(providers.gradleProperty("devEcoHome"))
val syncPlatformVersion = providers.gradleProperty("devecoSyncPlatformVersion")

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
    }
}
