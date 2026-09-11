package org.cangnova.cangjie.deveco.bridge

import org.cangnova.cangjie.deveco.domain.projectmodel.HarmonyProjectSnapshot
import java.util.concurrent.ConcurrentHashMap

/**
 * 鸿蒙工程模型缓存。
 *
 * 由 preSync 阶段写入、供 syncModule / postSync 及 IDE 侧读取。仅持有不可变快照
 * （[HarmonyProjectSnapshot]），按工程根路径索引，线程安全。
 *
 * 放置在 deveco-bridge 的 main sourceSet（非 hostSync），保证无真实 DevEco 宿主时
 * 也可编译与单测；实际的写入调用点在 hostSync 的同步实现中。
 */
object DevEcoProjectModelCache {
    private val snapshots = ConcurrentHashMap<String, HarmonyProjectSnapshot>()

    fun put(projectPath: String, snapshot: HarmonyProjectSnapshot) {
        snapshots[projectPath] = snapshot
    }

    fun get(projectPath: String): HarmonyProjectSnapshot? = snapshots[projectPath]

    /** 使指定工程的快照失效（如构建结束、工程配置可能被改写时），下次读取将重新扫描。 */
    fun invalidate(projectPath: String) {
        snapshots.remove(projectPath)
    }

    fun clear() {
        snapshots.clear()
    }
}
