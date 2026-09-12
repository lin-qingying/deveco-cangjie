import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

val devEcoHome = providers.environmentVariable("DEVECO_HOME")
    .orElse(providers.gradleProperty("devEcoHome"))
val syncPlatformVersion = providers.gradleProperty("devecoSyncPlatformVersion")

kotlin {
    jvmToolchain(17)
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
        freeCompilerArgs.add("-Xjvm-default=all")
    }
}

dependencies {
    implementation(kotlin("stdlib"))
    implementation(project(":modules:core"))

    intellijPlatform {
        if (devEcoHome.isPresent) {
            // 宿主模式：使用本地 DevEco（.host 副本，product-info.json 已补 bundledPlugins）作为平台与运行宿主。
            local(file(devEcoHome.get()))
        } else {
            intellijIdea(syncPlatformVersion.get())
        }
    }
}
