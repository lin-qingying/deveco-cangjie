package org.cangnova.cangjie.deveco.bridge

import com.intellij.openapi.project.Project

/**
 * 纯仓颉模块语言补写接口（main 源集定义，hostSync 源集实现）。
 *
 * 实现仅在真实 DevEco（hostSync 源集编译）下存在；fallback 基线由
 * [DevecoCangjieLanguageRestorer] 通过类名探测跳过，保证双基线可加载。
 */
interface DevecoCangjieLanguageWriteback {
    /** 对工程内所有纯仓颉模块执行一次幂等的 language=Cangjie 写入（须在 read action 内调用）。 */
    fun restore(project: Project)
}
