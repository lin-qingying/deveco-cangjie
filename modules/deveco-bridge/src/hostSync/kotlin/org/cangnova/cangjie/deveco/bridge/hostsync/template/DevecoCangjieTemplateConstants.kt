package org.cangnova.cangjie.deveco.bridge.hostsync.template

/**
 * 仓颉工程模板渲染参数常量。
 *
 * 对标官方 project-mgmt `utils/Constants` 中模板链路用到的子集（埋点与 SDK env 相关项不移植）。
 */
object DevecoCangjieTemplateConstants {
    /** 渲染参数：仓颉 SDK 在 DevEco 安装内的占位路径（由宿主向导按安装目录展开）。 */
    const val DEVECO_CANGJIE_HOME = "DEVECO_CANGJIE_HOME"

    /** 渲染参数：鸿蒙 SDK 位置。 */
    const val HW_SDK_DIR = "hwSdkDir"

    /** 渲染参数：模块名 / 视图名。 */
    const val MODULE_NAME = "moduleName"
    const val VIEW_NAME = "viewName"

    /** 渲染参数：是否启用仓颉（向导勾选联动），默认值 "NO"。 */
    const val ENABLE_CANGJIE_ACTION = "enableCangjieAction"
    const val NO = "NO"

    /** 渲染参数：仓颉包名（ohos_app_cangjie_<module>）。 */
    const val CANGJIE_PACKAGE_NAME = "cjPackageName"

    /** 渲染参数：仓颉兼容 base API 与 cjc 版本。 */
    const val API_VERSION_22 = 22
    const val CANGJIE_COMPATIBLE_BASE_API = "cangjieCompatibleBaseApi"
    const val CJC_VERSION = "cjcVersion"
    const val CUR_CJC_VERSION = "1.1.0"

    /** 渲染参数：SDK 兼容标记（官方 isConfigCompatibleSdk 判定结果）。 */
    const val IS_COMPATIBLE = "isCompatible"

    /** 兼容 SDK 配置 system property（官方同名常量）。 */
    const val CANGJIE_COMPATIBLE_SDK_KEY = "cangjie.compatible.sdk.location"

    /** EnableCangjieHar 模板动作 key（"Enable Cangjie HAR" 菜单入口）。 */
    const val EVENT_ENABLE_CANGJIE_HAR = "EnableCangjieHar"
}
