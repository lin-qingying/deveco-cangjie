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
        // 宿主内置插件 jar 仅参与编译；运行时由 DevEco 宿主提供，
        // 若打进行内会与宿主自身副本冲突（重复类 / 重复扩展点声明）。
        // 依赖清单对齐官方 project-mgmt 的 devEcoJars 列表
        // （external/cangjie_deveco_plugins/project-mgmt/build.gradle）：
        // IDE 核心库 + 鸿蒙模板框架 / 工程模型 / SDK 定位（sdk-core 提供 ApiVersion、
        // sdk-hos-idea 提供 SdkUtil）等，保证 hostSync 源集可引用全部宿主 API。
        compileOnly(fileTree(File(devEcoHome.get(), "lib")) {
            include("hwlib.jar")
        })
        compileOnly(fileTree(File(devEcoHome.get(), "plugins/harmony/lib")) {
            include("cangjie-mgmt-plugin-*.jar")
        })
        // json PSI（com.intellij.json.psi.*）：ohos-project-model 的 PsiJsonFileUtil
        // 签名含 JsonObject（bundled json 插件，不在 local() 默认平台类路径）
        compileOnly(fileTree(File(devEcoHome.get(), "plugins/json/lib")) {
            include("json.jar")
        })
        compileOnly(fileTree(File(devEcoHome.get(), "plugins/hvigor-support/lib")) {
            include("hvigor-support-*.jar")
        })
        compileOnly(fileTree(File(devEcoHome.get(), "plugins/openharmony/lib")) {
            include(
                "build-system-*.jar",
                "hos-hvigor-model-*.jar",
                "ohos-debugger-*.jar",
                "ohos-hdclib-*.jar",
                "ohos-project-model-*.jar",
                "ohos-resource-*.jar",
                "project-mgmt-*.jar",
                "sdk-core-*.jar",
                "sdk-hos-core-*.jar",
                "sdk-hos-idea-*.jar",
            )
        })
    }

    intellijPlatform {
        if (devEcoHome.isPresent) {
            // 宿主模式：使用本地 DevEco（.host 副本，product-info.json 已补 bundledPlugins）作为平台与运行宿主。
            local(file(devEcoHome.get()))
        } else {
            intellijIdea(syncPlatformVersion.get())
        }
    }
}