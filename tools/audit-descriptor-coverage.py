"""审计：发行 zip 内上游 jar 自带描述符的注册项 vs deveco plugin.xml。

对 zip 内每个 jar 的 META-INF/**/*.xml（plugin.xml 除外）解析
extensionPoints / extensions / applicationService / projectService 条目，
按命名空间计算全名，与主插件描述符（product-*.jar 的 plugin.xml）比对，
输出主描述符中缺失的条目。
"""
import io
import os
import sys
import tempfile
import zipfile
from xml.etree import ElementTree as ET

src_zip = sys.argv[1]
zf = zipfile.ZipFile(src_zip)

def descriptor_entry(jar):
    names = [n for n in jar.namelist() if n.endswith("META-INF/plugin.xml")]
    return names[0] if names else None

# 1) 主描述符
main_owner = None
main_xml = None
for n in zf.namelist():
    if not n.endswith(".jar"):
        continue
    with zipfile.ZipFile(io.BytesIO(zf.read(n))) as j:
        de = descriptor_entry(j)
        if de and ("/product-" in n):
            main_owner, main_xml = n, j.read(de).decode("utf-8")
            break
assert main_xml, "未找到主描述符"
root = ET.fromstring(main_xml)

# 主描述符声明的 EP 全名
declared = set()
for ep in root.iter("extensionPoint"):
    qn = ep.get("qualifiedName")
    if not qn:
        qn = f"{root.get('id', 'org.cangnova.cangjie.deveco')}.{ep.get('name')}"
    declared.add(qn)
# 主描述符已有的注册条目全名（含平台 EP，无法逐一核名，按“条目出现过”记录）
present = set()
present_classes = set()
main_text = main_xml
for ext in root.findall("extensions"):
    ns = ext.get("defaultExtensionNs", "com.intellij")
    for child in ext:
        name = child.get("name") or child.tag
        present.add(f"{ns}.{name}")
        # 记录实现类，辅助判断
for child in root.iter():
    for attr in ("implementation", "implementationClass", "serviceImplementation",
                 "serviceInterface", "instance", "class", "factoryClass"):
        v = child.get(attr)
        if v:
            present_classes.add(v)

# 2) 遍历其余 jar 的内置描述符
# 上游 for-ide 编排有意排除的实现（不算缺口）：
# - standalone 平台服务按 cangjie-ide-analysis-api-cfir.xml 的编排说明不透传进 IDE 产品插件，
#   对应能力由 ide/base 的 CaIde* 实现承载。
EXCLUDED_IMPLS = {
    "org.cangnova.cangjie.analysis.api.standalone.platform.CaStandalonePlatformState",
    # 上游 CjMacroExpansionLineMarkerProvider 引用的
    # CangJieMacroDeclarationShortNameIndex 在整个代码库中不存在（官方孤儿引用），不可移植
    "org.cangnova.cangjie.macro.ui.CjMacroExpansionLineMarkerProvider",
    # CJPM「CangJie Projects」工具窗口有意不注册：DevEco 工程无 cjpm.toml，窗口恒空；
    # 模块树由宿主 Project 视图（com.huawei.projectNodeProvider）承载
    "org.cangnova.cangjie.project.ui.toolwindow.CjProjectToolWindowFactory",
}
missing = {}
for n in sorted(zf.namelist()):
    if not n.endswith(".jar") or n == main_owner:
        continue
    try:
        with zipfile.ZipFile(io.BytesIO(zf.read(n))) as j:
            xml_names = [x for x in j.namelist()
                         if x.endswith(".xml") and "META-INF" in x
                         and not x.endswith("plugin.xml")]
            for xn in xml_names:
                try:
                    sub = ET.fromstring(j.read(xn))
                except ET.ParseError:
                    continue
                if sub.tag != "idea-plugin":
                    continue
                for ext in sub.findall("extensions"):
                    ns = ext.get("defaultExtensionNs", "com.intellij")
                    for child in ext:
                        name = child.get("name") or child.tag
                        qn = f"{ns}.{name}"
                        impl = (child.get("implementation")
                                or child.get("implementationClass")
                                or child.get("factoryClass")
                                or child.get("serviceImplementation")
                                or child.get("instance") or "")
                        if impl in EXCLUDED_IMPLS:
                            continue
                        # service 类条目按实现类是否在主描述符出现过判定
                        # （applicationService/projectService 是平台通用 EP 名，
                        #   按 qn 判重会被同 EP 的已有条目掩盖）
                        if child.tag in ("applicationService", "projectService"):
                            svc_key = (child.get("serviceInterface")
                                       or child.get("serviceImplementation")
                                       or child.get("serviceImplementation") or "")
                            if svc_key and (svc_key in present_classes
                                            or svc_key in EXCLUDED_IMPLS):
                                continue
                        elif qn in present:
                            continue
                        missing.setdefault(qn, []).append(
                            (n.rsplit("/", 1)[-1], xn, child.tag, impl))
    except zipfile.BadZipFile:
        continue

print(f"主描述符: {main_owner}")
print(f"缺失条目 {len(missing)} 个：")
for qn in sorted(missing):
    for jar, xml, tag, impl in missing[qn]:
        print(f"  - {qn}\n      [{tag}] {impl}  <- {jar} :: {xml}")
