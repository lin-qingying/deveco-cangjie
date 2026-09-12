import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
    id("org.jetbrains.intellij.platform.module")
}

// UX：图标与通知（移植自 intellij-ide modules/ide/ux，仅依赖 foundation）。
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

// 消息基类 AbstractCangJieBundle 位于上游 psi jar。
val cangjieForIdeJars = files(cangjieJar(":psi"))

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
    implementation(project(":modules:foundation"))

    compileOnly(cangjieForIdeJars)

    testImplementation(kotlin("test"))

    intellijPlatform {
            // 平台统一使用 fallback 基线（DevEco 6.1 的 product-info.json 缺 bundledPlugins，
            // 插件结构库冷缓存解析会失败）；宿主专属 jar 以 file 依赖接入（见各模块）。
            intellijIdea(syncPlatformVersion.get())
        testFramework(TestFrameworkType.Platform)
    }
}
