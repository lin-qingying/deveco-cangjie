import org.jetbrains.intellij.platform.gradle.extensions.intellijPlatform

pluginManagement {
    repositories {
        gradlePluginPortal()
        mavenCentral()
    }
    plugins {
        // Kotlin 版本对齐主仓库（gradle/libs.versions.toml 的 kotlin = 2.2.0），避免 pre-release 元数据检查失败。
        id("org.jetbrains.kotlin.jvm") version "2.2.0"
        id("org.jetbrains.intellij.platform") version "2.10.5"
        id("org.jetbrains.intellij.platform.module") version "2.10.5"
    }
}

plugins {
    id("org.jetbrains.intellij.platform.settings") version "2.10.5"
}

val useSourceFrontend = providers.gradleProperty("devecoUseSourceFrontend")
    .map(String::toBoolean)
    .orElse(false)
    .get()

if (useSourceFrontend) {
    includeBuild("../") {
        dependencySubstitution {
            substitute(module("org.cangnova.cangjie:cangjie-frontend-common-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-common-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-psi-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-psi-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-code-insight-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-code-insight-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-code-insight-formatting-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-code-insight-formatting-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-code-insight-folding-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-code-insight-folding-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-code-insight-highlighting-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-code-insight-highlighting-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-code-insight-refactoring-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-code-insight-refactoring-for-ide-module"))
            // 补全（contracts / impl-shared / impl-cfir 三模块的聚合制品）：与其它 code-insight 特性同形，
            // 源码模式下解析到 -module 项目，非源码模式取 Maven 制品。
            substitute(module("org.cangnova.cangjie:cangjie-frontend-code-insight-completion-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-code-insight-completion-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-cfir-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-cfir-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-analysis-api-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-analysis-api-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-analysis-api-cfir-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-analysis-api-cfir-for-ide-module"))
            substitute(module("org.cangnova.cangjie:cangjie-frontend-analysis-api-standalone-for-ide"))
                .using(project(":prepare:ide-plugin-dependencies-module:cangjie-frontend-analysis-api-standalone-for-ide-module"))
        }
    }
}

rootProject.name = "deveco-cangjie"

dependencyResolutionManagement {
    repositoriesMode = RepositoriesMode.PREFER_SETTINGS

    repositories {
        // 优先使用主仓库本地发布目录与 Maven Local，便于与编译器源码联调。
        maven {
            url = uri("../build/repo")
        }
        mavenLocal()
        mavenCentral()
        intellijPlatform {
            defaultRepositories()
            intellijDependencies()
            localPlatformArtifacts()
            marketplace()
        }
    }
}

include(":product")
include(":modules:foundation")
include(":modules:core")
include(":modules:deveco-bridge")
include(":modules:ide:base")
include(":modules:ide:macro")
include(":modules:ide:lsp")
include(":modules:ide:ux")
include(":modules:ide:debugger-api")
include(":modules:ide:debugger-dap")
include(":modules:ide:debugger-proto")
include(":modules:ide:run")
include(":modules:ide:project")
include(":modules:domain:project-model")
include(":modules:domain:telemetry")
include(":modules:domain:package-manager")
include(":modules:domain:toolchain")
include(":modules:test-support")
