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
    }
}

// DevEco 宿主专属 sync 扩展点（com.huawei.deveco.projectmodel.ohos.sync.syncinterface.*）
// 接口位于宿主内置插件 ohos-project-model-*.jar。仅在检测到真实 DevEco 安装时编译与打包，
// fallback（IDEA 基线）构建下该 sourceSet 不参与编译，产物也不含对应 XML。
val hostSyncSrcDir = "src/hostSync/kotlin"
if (devEcoHome.isPresent) {
    sourceSets.main {
        kotlin.srcDir(hostSyncSrcDir)
        resources.srcDir("src/hostSync/resources")
    }
}

dependencies {
    implementation(kotlin("stdlib"))
    implementation(project(":modules:core"))
    implementation(project(":modules:domain:project-model"))

    if (devEcoHome.isPresent) {
        // 宿主 ohos-project-model 内置插件 jar（sync EP 接口定义）。
        implementation(fileTree(File(devEcoHome.get(), "plugins/openharmony/lib")) {
            include("ohos-project-model-*.jar")
        })
    }

    intellijPlatform {
        if (devEcoHome.isPresent) {
            local(file(devEcoHome.get()))
        } else {
            intellijIdea(syncPlatformVersion.get())
        }
    }
}