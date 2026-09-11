import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
}

// 鸿蒙工程模型（build-profile/module/oh-package/hvigor 配置）解析。
// 纯 Kotlin + Jackson，不依赖 IntelliJ 宿主，可独立编译与单测。
kotlin {
    jvmToolchain(21)
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_21)
        freeCompilerArgs.add("-Xjvm-default=all")
    }
}

dependencies {
    implementation(kotlin("stdlib"))
    implementation(libs.bundles.jackson)
    implementation(libs.toml4j)

    testImplementation(kotlin("test"))
}