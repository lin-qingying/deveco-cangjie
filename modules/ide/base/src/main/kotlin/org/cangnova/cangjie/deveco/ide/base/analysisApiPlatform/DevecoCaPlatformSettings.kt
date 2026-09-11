@file:OptIn(org.cangnova.cangjie.analysis.api.CaPlatformInterface::class)

package org.cangnova.cangjie.deveco.ide.base.analysisApiPlatform

import org.cangnova.cangjie.analysis.api.platform.CaDeserializedDeclarationsOrigin
import org.cangnova.cangjie.analysis.api.platform.CaPlatformSettings

/**
 * DevEco 平台设置。
 *
 * STUBS 模式下，库声明来自 stub 文件（cjo/stub），declaration provider 必须把编译产物一并交给上游，
 * 否则 source → .cjo / stdlib 的引用绑定无法建立。
 */
class DevecoCaPlatformSettings : CaPlatformSettings {
    override val deserializedDeclarationsOrigin: CaDeserializedDeclarationsOrigin
        get() = CaDeserializedDeclarationsOrigin.STUBS
}