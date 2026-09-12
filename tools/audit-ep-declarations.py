"""比对：发行 zip 内上游 jar 内置描述符声明的扩展点 vs 主描述符的声明。

audit-descriptor-coverage.py 只覆盖 <extensions> 注册项；本脚本补齐
jar 内 <extensionPoints> 声明与主描述符 declared 集合的差集，
避免「EP 未声明 → 运行期 Missing extension point」。
"""
import io
import sys
import zipfile
from xml.etree import ElementTree as ET

src_zip = sys.argv[1]
zf = zipfile.ZipFile(src_zip)


def plugin_xml_of(jar):
    names = [n for n in jar.namelist() if n.endswith("META-INF/plugin.xml")]
    return names[0] if names else None


main_owner = None
main_xml = None
for n in zf.namelist():
    if not n.endswith(".jar"):
        continue
    with zipfile.ZipFile(io.BytesIO(zf.read(n))) as j:
        if "/product-" in n and plugin_xml_of(j):
            main_owner, main_xml = n, j.read(plugin_xml_of(j)).decode("utf-8")
            break
assert main_xml, "未找到主描述符"
root = ET.fromstring(main_xml)

declared = set()
for ep in root.iter("extensionPoint"):
    qn = ep.get("qualifiedName") or f"{root.get('id', '')}.{ep.get('name')}"
    declared.add(qn)
print(f"主描述符: {main_owner}")
print(f"主描述符声明的 EP: {len(declared)} 个")

missing = {}
for n in sorted(zf.namelist()):
    if not n.endswith(".jar") or n == main_owner:
        continue
    try:
        with zipfile.ZipFile(io.BytesIO(zf.read(n))) as j:
            for xn in [x for x in j.namelist()
                       if x.endswith(".xml") and "META-INF" in x
                       and not x.endswith("plugin.xml")]:
                try:
                    sub = ET.fromstring(j.read(xn))
                except ET.ParseError:
                    continue
                if sub.tag != "idea-plugin":
                    continue
                for block in sub.findall("extensionPoints"):
                    for ep in block:
                        if ep.tag != "extensionPoint":
                            continue
                        qn = (ep.get("qualifiedName")
                              or f"{sub.get('id', '')}.{ep.get('name')}")
                        if qn and qn not in declared:
                            missing.setdefault(qn, []).append(
                                (n.rsplit("/", 1)[-1], xn, ep.get("interface", "")))
    except zipfile.BadZipFile:
        continue

print(f"未声明的 EP {len(missing)} 个：")
for qn in sorted(missing):
    for jar, xml, iface in missing[qn]:
        print(f"  - {qn}\n      [interface] {iface}  <- {jar} :: {xml}")
