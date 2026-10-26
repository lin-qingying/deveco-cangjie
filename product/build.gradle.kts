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
    // FlatBuffers 生成类（PackageFormat / CachedASTFormat / CHIRFormat / BCHIRFormat /
    // NodeFormat / MacroMsgFormat）。**必须打进 lib/**：
    // cjo 反编译链的 `CjoBinaryFileReader.readPackageFqName` 在运行期直接引用
    // `PackageFormat.Package`，而该调用包在 `runCatching {...}.getOrNull() ?: return null` 里,
    // 一旦类缺失，`NoClassDefFoundError` 会被静默吞成 null（**不产生任何日志**）：
    //   hasStub=false → 反编译 PSI 永不创建 → CaIdeLibraryModule.binaryRoots 为空
    //   → 分析快照构建抛「库没有可用的二进制根」→ `import std.core` 无法解析。
    ":flatbuffers-gen",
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
    // 补全：contributor（impl-cfir）+ 契约（contracts）+ 共享实现（impl-shared）。
    // 三个缺一不可——缺 contracts 时服务接口不存在，缺 impl-shared 时渲染/插入实现缺失，
    // 缺 impl-cfir 时 contributor 类加载失败（平台会静默跳过该 contributor，补全静默失效）。
    ":code-insight:completion:contracts",
    ":code-insight:completion:impl-shared",
    ":code-insight:completion:impl-cfir",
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

intellijPlatform {
    // 统一插件目录名与 zip 根名（IPG projectName 默认取模块名 "product"，
    // 会导致 prepareSandbox 沙箱目录与 buildPlugin 的打包根不一致，
    // lib/templates 等附加资源进不了发行 zip）。
    projectName = "cangjie-deveco"

    autoReload = true

    // 官方插件校验器（verifyPlugin）需配置 ides 且下载/解压完整 IDE（约 2-3GB）。
    // 当前 C 盘已满无法运行，磁盘释放后再启用，例如：
    // pluginVerification { ides { recommended() } }  // 或 local(file(...)) 指向已解压的 IDE
    // 期间的静态校验由 tools/check-plugin-descriptor.py 覆盖（描述符 / 类引用 / 扩展点）。

    pluginConfiguration {
        name = "Cangjie DevEco"

        ideaVersion {
            sinceBuild = providers.gradleProperty("pluginSinceBuild")
            untilBuild = provider { null }
        }
    }
}

tasks {
    // 平台统一使用 fallback 基线（见上方 intellijPlatform 配置说明），
    // searchable options 需要真实宿主 IDE 才能生成，这里保持关闭。
    named("buildSearchableOptions") {
        enabled = false
    }
    named("prepareJarSearchableOptions") {
        enabled = false
    }
    named("jarSearchableOptions") {
        enabled = false
    }

    buildPlugin {
        dependsOn(checkCangjieFrontendRuntime)
        dependsOn(checkPluginRuntimeClasspath)
        archiveBaseName.set("cangjie-deveco")
    }

    // 仓颉工程模板：官方 project-mgmt 的模板资源（ability/library/page/other/common），
    // 落位到插件目录 lib/templates（宿主 TemplateProvider.getTemplatePath() = "lib/templates"，
    // 相对插件安装目录读取）。目标路径跟随 pluginName（= projectName = cangjie-deveco），
    // 保证与 buildPlugin 的打包根（prepareSandbox.pluginDirectory）一致。
    prepareSandbox {
        from(layout.projectDirectory.dir("templates")) {
            into(pluginName.map { "$it/lib/templates" })
        }
        // hvigor 仓颉构建支撑包（@ohos/cangjie-build-support，对标官方 sdk-mgmt 的
        // lib/hvigor/cangjie-build-support）：DevEcoCangjieBuildEnvProvider 把该目录写入
        // 环境变量 DEVECO_HVIGOR_CANGJIE_PLUGIN，hvigorw 据此链接到工程
        // node_modules/@ohos/cangjie-build-support 并注册 cangjieOptions schema。
        // 构建方法见 docs/build-cangjie-build-support.md。
        from(layout.projectDirectory.dir("hvigor/cangjie-build-support")) {
            into(pluginName.map { "$it/lib/hvigor/cangjie-build-support" })
        }
    }

    // runIde 跑在 fallback 基线沙箱里：语言壳 / 宏 / 运行配置可验证，
    // DevEco 宿主专属扩展点（com.huawei.*）在该沙箱不可用，实机验证仍需安装到 DevEco。
    runIde {
        enabled = true
    }
}
