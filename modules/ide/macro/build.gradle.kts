import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

// 宏展开 IDE 集成（移植自 intellij-ide modules/ide/macro）：编译/展开管线、PSI 内存替换、UI 与设置。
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
    implementation(project(":modules:ide:ux"))
    implementation(project(":modules:domain:toolchain"))
    implementation(project(":modules:domain:project-model"))

    // 宏展开结果序列化（flatbuffers，版本对齐上游）。
    implementation("com.google.flatbuffers:flatbuffers-java:25.2.10")

    compileOnly(cangjieForIdeJars)

    testImplementation(kotlin("test"))
    testImplementation(cangjieForIdeJars)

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
