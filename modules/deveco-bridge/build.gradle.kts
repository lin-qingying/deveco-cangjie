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
    // SDK/hvigor 定位与环境注入（纯 Kotlin）；宿主 EP 实现（hostSync）调用它。
    implementation(project(":modules:domain:toolchain"))

    if (devEcoHome.isPresent) {
        // 宿主 ohos-project-model 内置插件 jar（sync EP 接口定义）。
        implementation(fileTree(File(devEcoHome.get(), "plugins/openharmony/lib")) {
            include("ohos-project-model-*.jar")
        })
        // 宿主 hvigor-support 内置插件 jar（com.huawei.hvigor.api.*：filterFactory / extendEnvProvider 接口）。
        implementation(fileTree(File(devEcoHome.get(), "plugins/hvigor-support/lib")) {
            include("hvigor-support-*.jar")
        })
        // 宿主编译构建扩展点接口（com.huawei.deveco.build.ohos.api.CompileBuildListener）。
        implementation(fileTree(File(devEcoHome.get(), "plugins/openharmony/lib")) {
            include("build-system-*.jar")
        })
    }

    intellijPlatform {
            // 平台统一使用 fallback 基线（DevEco 6.1 的 product-info.json 缺 bundledPlugins，
            // 插件结构库冷缓存解析会失败）；宿主专属 jar 以 file 依赖接入（见各模块）。
            intellijIdea(syncPlatformVersion.get())
    }
}