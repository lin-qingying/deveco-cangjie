import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

// 工具链：
// - 移植 intellij-ide modules/domain/toolchain 的仓颉 SDK 模型（CjSdk / CjSdkDetector / CjSdkDiscoverer 等）；
// - 本项目新增 DevEco 侧工具链支撑（安装布局探测、hvigor 构建环境）。
// 与 intellij-ide 一致：domain 模块是平台感知的（需要 SystemInfo / SemVer / ExtensionPointName）。
val devEcoHome = providers.environmentVariable("DEVECO_HOME")
    .orElse(providers.gradleProperty("devEcoHome"))
val syncPlatformVersion = providers.gradleProperty("devecoSyncPlatformVersion")

kotlin {
    jvmToolchain(21)
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_21)
        freeCompilerArgs.add("-Xjvm-default=all")
    }
}

dependencies {
    implementation(kotlin("stdlib"))
    implementation(project(":modules:foundation"))

    testImplementation(kotlin("test"))

    intellijPlatform {
            // 平台统一使用 fallback 基线（DevEco 6.1 的 product-info.json 缺 bundledPlugins，
            // 插件结构库冷缓存解析会失败）；宿主专属 jar 以 file 依赖接入（见各模块）。
            intellijIdea(syncPlatformVersion.get())
        testFramework(TestFrameworkType.Platform)
    }
}
