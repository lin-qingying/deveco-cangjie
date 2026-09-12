"""负例验证辅助：从发行 zip 构造「命名空间错位回归样本」。

把 <projectProvider implementation=.../> 注入 com.intellij 命名空间块
（模拟修复前的 bug），输出 broken-plugin.zip 供 check-plugin-descriptor.py 校验。
"""
import io
import os
import re
import sys
import tempfile
import zipfile

src_zip = sys.argv[1]
zf = zipfile.ZipFile(src_zip)
# 与 checker 同口径：取第一个实际包含 META-INF/plugin.xml 的 jar
# （product-*-searchableOptions.jar 排序在前但不含描述符，不能按名字选）。
owner = None
for n in zf.namelist():
    if not n.endswith(".jar"):
        continue
    with zipfile.ZipFile(io.BytesIO(zf.read(n))) as probe:
        if any(m.endswith("META-INF/plugin.xml") for m in probe.namelist()):
            owner = n
            break
assert owner, "zip 内未找到含 plugin.xml 的 jar"
jar = zipfile.ZipFile(io.BytesIO(zf.read(owner)))
xml = jar.read(
    [n for n in jar.namelist() if n.endswith("META-INF/plugin.xml")][0]
).decode("utf-8")

marker = '<extensions defaultExtensionNs="com.intellij">'
inject = (
    '<extensions defaultExtensionNs="com.intellij">\n'
    '        <projectProvider implementation='
    '"org.cangnova.cangjie.cjpm.project.CjpmProjectProvider"/>\n'
    '        <moduleBuilderProvider implementation='
    '"org.cangnova.cangjie.cjpm.wizard.CjpmModuleBuilderProvider"/>\n'
    '        <buildSystemId implementation='
    '"org.cangnova.cangjie.cjpm.project.CjpmBuildSystemId"/>'
)
# 模拟真实历史 bug：把三个注册从正确命名空间块「移动」到 com.intellij 块。
block_re = re.compile(
    r'<!-- CJPM 项目提供者.*?-->\s*'
    r'<extensions defaultExtensionNs="org\.cangnova\.cangjie\.project">.*?'
    r'</extensions>\s*',
    re.DOTALL,
)
m = block_re.search(xml)
assert m, "未找到 CJPM 项目提供者块"
xml = xml.replace(m.group(0), "")
xml_broken = xml.replace(marker, inject, 1)
assert xml_broken != xml, "注入失败：未找到 com.intellij 块"

out = io.BytesIO()
zo = zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED)
for item in zf.infolist():
    data = zf.read(item.filename)
    if item.filename == owner:
        jo = io.BytesIO()
        with zipfile.ZipFile(jo, "w", zipfile.ZIP_DEFLATED) as jz:
            for ji in jar.infolist():
                jd = jar.read(ji.filename)
                if ji.filename.endswith("META-INF/plugin.xml"):
                    jd = xml_broken.encode("utf-8")
                jz.writestr(ji, jd)
        data = jo.getvalue()
    zo.writestr(item, data)
zo.close()

p = os.path.join(tempfile.gettempdir(), "broken-plugin.zip")
with open(p, "wb") as f:
    f.write(out.getvalue())
print(p)
