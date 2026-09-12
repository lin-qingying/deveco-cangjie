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
            local(file(devEcoHome.get()))
        } else {
            intellijIdea(syncPlatformVersion.get())
        }
        testFramework(TestFrameworkType.Platform)
    }
}
