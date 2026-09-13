package org.cangnova.cangjie.deveco.bridge.hostsync

import com.huawei.deveco.projectmodel.ohos.util.CommonUISyntax

/**
 * 仓颉 UI 语法显示映射（宿主 EP `com.huawei.deveco.projectmodel.ohos.commonUISyntax`，
 * EP 声明于 openharmony 插件 ohos-project-model jar 的 META-INF/project-model.xml）。
 *
 * 背景（读宿主 ohos-project-model jar 反编译确认）：Project Structure 对话框的模块
 * 语言列 = `UISyntax.getUISyntaxDisplayName(OhosModuleModel.getLanguage())`。
 * `UISyntax` 内置映射只含 ets/js/hml/java 四键（ARKTS 都不在内）；查不到时依次查
 * 本 EP 收集的扩展映射（`UISyntax$1` 在 UISyntax 类初始化时遍历所有
 * CommonUISyntax EP 实现的 [getUISyntaxMap] 合入 EXTRA_UI_SYNTAX_FACTOR_MAP），
 * 仍查不到则 **fallback 返回 ETS 的 displayName（"eTS"）**。
 *
 * 官方插件同样不注册该 EP，因此即便模型 language 已被正确写入 "Cangjie"
 * （官方 CangjieModuleSyncImpl:47 / deveco [DevecoCangjieModuleOptions]），语言列
 * 也恒显示 "eTS"（ArkTS 旧称）——用户反馈的「模块语言仍然是 ArkTS」即此第五层根因，
 * 与模型写入是否成功无关（第四轮实机日志：19:17:40 补写成功后 91 秒窗口内模型
 * 无任何重建，dialog 打开仍显示 ArkTS 系文案）。
 *
 * 本实现注册 "cangjie" → "Cangjie"（displayName），并顺带修正
 * `getUISyntaxSrcPath("Cangjie")` 的源码目录推导（src/main/cangjie）。
 * 注意：表键必须小写——读取方对输入做 `toLowerCase(Locale.ROOT)` 后查表。
 */
class DevecoCangjieCommonUiSyntax : CommonUISyntax {
    override fun getUiSyntax(): String = KEY

    override fun getDisplayName(): String = DISPLAY_NAME

    override fun getSrcPath(): String = SRC_PATH

    /**
     * 收集方只读本方法（接口 default 返回空 Map，不 override 等于白注册）；
     * 与内置键冲突的条目会被收集方过滤。
     */
    override fun getUISyntaxMap(): Map<String, CommonUISyntax> = mapOf(KEY to this)

    private companion object {
        const val KEY = "cangjie"
        const val DISPLAY_NAME = "Cangjie"
        const val SRC_PATH = "cangjie"
    }
}
