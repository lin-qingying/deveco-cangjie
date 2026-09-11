import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    id("org.jetbrains.kotlin.jvm")
}

// 工具链：DevEco 安装布局探测、工程工具链配置、hvigor 构建环境注入。
// 纯 Kotlin（仅 stdlib + 文件系统），不依赖 IntelliJ 宿主，可独立编译与单测。
// 宿主扩展点（com.huawei.deveco.hvigor filterFactory/extendEnvProvider）的实现在 deveco-bridge，
// 本模块只提供与宿主无关的定位/环境计算逻辑。
kotlin {
    jvmToolchain(21)
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_21)
        freeCompilerArgs.add("-Xjvm-default=all")
    }
}

dependencies {
    implementation(kotlin("stdlib"))

    testImplementation(kotlin("test"))
}
