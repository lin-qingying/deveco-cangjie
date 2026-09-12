import org.gradle.api.GradleException
import org.jetbrains.intellij.platform.gradle.TestFrameworkType
import java.io.File

plugins {
    id("java")
    id("org.jetbrains.intellij.platform")
}

// DevEco Studio 6.1（243 基线）JBR 为 JDK 21：插件字节码必须 ≤ 21，
// 否则超出宿主可执行目标版本。核心语言壳模块用 Kotlin jvmToolchain(21)，
// product 的 Java 侧同步对齐。
java {
    sourceCompatibility = JavaVersion.VERSION_21
    targetCompatibility = JavaVersion.VERSION_21
}

val devEcoHome = providers.environmentVariable("DEVECO_HOME")
    .orElse(providers.gradleProperty("devEcoHome"))
val syncPlatformVersion = providers.gradleProperty("devecoSyncPlatformVersion")
val cangjieIdeVersion = providers.gradleProperty("cangjieIdeVersion")
val cangjieRootDir = rootProject.layout.projectDirectory.asFile.parentFile
val cangjieFrontendRuntimeProjectPaths = listOf(
    ":common",
    ":util",
    ":analysis:cj-references",
    ":compiler:arguments",
    ":resolution.common",
    ":psi",
    ":code-insight:api",
    ":code-insight:fixes",
    ":code-insight:override-implement",
    ":code-insight:formatting",
    ":code-insight:folding",
    ":code-insight:highlighting",
    ":code-insight:refactoring",
    ":analysis:analysis-api",
    ":analysis:analysis-api-platform-interface",
    ":analysis:analysis-api-impl-base",
    ":analysis:analysis-api-cfir",
    ":analysis:analysis-api-standalone",
    ":analysis:analysis-internal-utils",
    ":analysis:low-level-api-cfir",
    ":analysis:decompiled",
    ":analysis:decompiled:decompiler-to-file-stubs",
    ":analysis:decompiled:decompiler-to-stubs",
    ":analysis:decompiled:decompiler-to-psi",
    ":analysis:decompiled:light-declarations-for-decompiled",
    ":analysis:stubs",
    ":analysis:symbol-light-declarations",
    ":cfir:cfir-common",
    ":cfir:cfir-cones",
    ":cfir:cfir-tree",
    ":cfir:cfir-serialization",
    ":cfir:providers",
    ":cfir:resolve",
    ":cfir:semantics",
    ":compiler:config",
    ":cfir:checkers",
    ":cfir:diagnostic-renderers",
    ":cfir:raw-cfir:raw-cfir-common",
    ":cfir:raw-cfir:psi2cfir",
    ":cfir:raw-cfir:light-tree2cfir",
    ":cfir:entrypoint",
    ":common:diagnostics",
).distinct()
val cangjieFrontendRuntimeJarPaths = cangjieFrontendRuntimeProjectPaths.map(::cangjieRuntimeJarPath)
val cangjieFrontendRuntimeJars = files(cangjieFrontendRuntimeJarPaths)

fun cangjieRuntimeJarPath(projectPath: String): String {
    val pathSegments = projectPath.removePrefix(":").split(":")
    val jarBaseName = pathSegments.last()
    return File(
        cangjieRootDir,
        pathSegments.joinToString(File.separator) + File.separator + "build" + File.separator +
            "libs" + File.separator + "$jarBaseName-${cangjieIdeVersion.get()}.jar",
    ).absolutePath
}

val checkCangjieFrontendRuntime by tasks.registering {
    inputs.files(cangjieFrontendRuntimeJars)
    inputs.property("jarPaths", cangjieFrontendRuntimeJarPaths)

    doLast {
        val missingJars = (inputs.properties["jarPaths"] as Iterable<*>)
            .map { File(it.toString()) }
            .filter { !it.isFile }

        if (missingJars.isNotEmpty()) {
            throw GradleException(
                "仓颉前端本地运行时 jar 不完整，请先在主仓库构建对应模块：\n" +
                    missingJars.joinToString(separator = "\n") { " - ${it.absolutePath}" }
            )
        }
    }
}

val checkPluginRuntimeClasspath by tasks.registering {
    val runtimeClasspath = configurations.named("runtimeClasspath")
    inputs.files(runtimeClasspath)

    doLast {
        val forbiddenPlatformJar = Regex(
            """^(util|util-base|util-class-loader|util-rt|util-xml-dom|core|ide-impl|lang|analysis|indexing|project-model|extensions|plugins-parser-impl)-(?:\d{3}\.|[A-Z]{2}-).+\.jar$"""
        )
        val offenders = inputs.files.files
            .map(File::getName)
            .filter(forbiddenPlatformJar::matches)
            .sorted()

        if (offenders.isNotEmpty()) {
            throw GradleException(
                "插件运行时 classpath 不能打入 IntelliJ Platform jar：\n" +
                    offenders.joinToString(separator = "\n") { " - $it" }
            )
        }
    }
}

dependencies {
    implementation(project(":modules:foundation"))
    implementation(project(":modules:domain:telemetry"))
    implementation(project(":modules:domain:package-manager"))
    implementation(project(":modules:core"))
    implementation(project(":modules:deveco-bridge"))
    implementation(project(":modules:ide:base"))
    implementation(project(":modules:ide:macro"))
    implementation(project(":modules:ide:lsp"))
    implementation(project(":modules:ide:ux"))
    implementation(project(":modules:ide:debugger-api"))
    implementation(project(":modules:ide:debugger-dap"))
    implementation(project(":modules:ide:debugger-proto"))
    implementation(project(":modules:ide:run"))
    implementation(project(":modules:ide:project"))

    runtimeOnly(cangjieFrontendRuntimeJars)
    runtimeOnly(libs.bundles.jackson)
    runtimeOnly(libs.toml4j)
    runtimeOnly(libs.jansi)
    runtimeOnly(libs.vavr)
    runtimeOnly(libs.lsp4j.debug)
    runtimeOnly(libs.bundles.protobuf)
    runtimeOnly(libs.okio)

    intellijPlatform {
        if (devEcoHome.isPresent) {
            local(file(devEcoHome.get()))
        } else {
            intellijIdea(syncPlatformVersion.get())
        }
        testFramework(TestFrameworkType.Platform)
    }
}

intellijPlatform {
    autoReload = true

    pluginConfiguration {
        name = "Cangjie DevEco"

        ideaVersion {
            sinceBuild = providers.gradleProperty("pluginSinceBuild")
            untilBuild = provider { null }
        }
    }
}

tasks {
    // DevEco 扩展点依赖真实 DevEco 宿主；fallback IDEA 只用于产物构建，不生成 searchable options。
    named("buildSearchableOptions") {
        enabled = devEcoHome.isPresent
    }
    named("prepareJarSearchableOptions") {
        enabled = devEcoHome.isPresent
    }
    named("jarSearchableOptions") {
        enabled = devEcoHome.isPresent
    }

    buildPlugin {
        dependsOn(checkCangjieFrontendRuntime)
        dependsOn(checkPluginRuntimeClasspath)
        archiveBaseName.set("cangjie-deveco")
    }

    runIde {
        if (!devEcoHome.isPresent) {
            enabled = false
        }
        doFirst {
            if (!devEcoHome.isPresent) {
                throw GradleException("runIde 需要先配置 DEVECO_HOME 或 gradle.properties 中的 devEcoHome。")
            }
        }
    }
}
