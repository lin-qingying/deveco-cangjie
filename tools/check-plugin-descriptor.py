#!/usr/bin/env python3
"""插件产物描述符完整性检查。

用法：
    python tools/check-plugin-descriptor.py <buildPlugin 产出的 zip>

检查内容：
1. 打包 zip 内 META-INF/plugin.xml 是否可解析；
2. 描述符中所有类引用（implementation / serviceImplementation / instance / class /
   factoryClass / serviceInterface / interface 等）是否能在 zip 内的 jar 中找到；
3. 自定义扩展点（org.cangnova.cangjie.*）是否有声明。

外部类（IDE 平台、宿主 com.huawei.*、LSP4IJ 等非打包依赖）按前缀白名单跳过，仅提示不计失败。
说明：fallback（无 DEVECO_HOME）构建不含 hostSync 源集，报告中的
`bridge.hostsync.* / bridge.hvigor.* / bridge.buildsystem.*` 属预期差异；
对 `-PdevEcoHome` 构建的产物检查应为 0 缺失。

退出码：0 = 通过，1 = 存在应打包却缺失的类引用。
"""
import io
import re
import sys
import zipfile
from xml.etree import ElementTree as ET

# 这些前缀的类由 IDE 平台 / 宿主 / 外部插件提供，不在本插件 zip 内属正常。
EXTERNAL_PREFIXES = (
    "com.intellij.",
    "com.huawei.",
    "com.redhat.devtools.lsp4ij.",
    "org.jetbrains.",
    "org.eclipse.lsp4j",
    "com.google.flatbuffers.",
    "org.slf4j.",
    "com.sun.jna",
)

CLASS_ATTRS = (
    "implementation", "implementationClass", "serviceImplementation",
    "serviceInterface", "instance", "class", "factoryClass",
    "interface", "listenerClass", "implementation-class", "service-interface",
)

EP_WHITELIST_PREFIXES = (
    "com.intellij.", "com.huawei.", "com.redhat.devtools.lsp4ij.",
    "org.jetbrains.", "JavaScript",
)


def main() -> int:
    if len(sys.argv) != 2:
        print(__doc__)
        return 2
    zip_path = sys.argv[1]
    zf = zipfile.ZipFile(zip_path)

    # plugin.xml 位于插件主 jar（lib/product-*.jar）内部，需在嵌套 jar 中查找。
    # 优先 product-*.jar，避免误取 zip 里同为主插件 jar 的宿主 jar。
    xml_owner = None
    jar_names = [n for n in zf.namelist() if n.endswith(".jar")]
    jar_names.sort(key=lambda n: (0 if "/product-" in n else 1, n))
    for jn in jar_names:
        with zipfile.ZipFile(io.BytesIO(zf.read(jn))) as jar:
            if any(n.endswith("META-INF/plugin.xml") for n in jar.namelist()):
                xml_owner = jn
                break
    if xml_owner is None:
        print(f"[FAIL] zip 内的 jar 未找到 META-INF/plugin.xml：{zip_path}")
        return 1
    with zipfile.ZipFile(io.BytesIO(zf.read(xml_owner))) as jar:
        xml_data = jar.read(
            [n for n in jar.namelist() if n.endswith("META-INF/plugin.xml")][0]
        ).decode("utf-8")
    try:
        root = ET.fromstring(xml_data)
    except ET.ParseError as e:
        print(f"[FAIL] plugin.xml 解析失败：{e}")
        return 1
    print(f"[OK] plugin.xml 解析成功（{xml_owner}）")

    # 建立 zip 内所有 jar 的类索引
    class_index: dict[str, str] = {}
    for jn in [n for n in zf.namelist() if n.endswith(".jar")]:
        with zipfile.ZipFile(io.BytesIO(zf.read(jn))) as jar:
            for cn in jar.namelist():
                if cn.endswith(".class"):
                    class_index.setdefault(cn, jn)
    print(f"[OK] zip 内 {len([n for n in zf.namelist() if n.endswith('.jar')])} 个 jar，"
          f"共索引 {len(class_index)} 个类")

    def has_class(fqn: str) -> bool:
        base = fqn.replace(".", "/") + ".class"
        if base in class_index:
            return True
        # 内部类：Foo$Bar 可能以 Foo$Bar.class 或 Foo$Bar$... 形式存在
        return any(k.startswith(base[:-6] + "$") for k in
                   (k for k in class_index if k.rsplit("/", 1)[-1].startswith(
                       base.rsplit("/", 1)[-1][:-6] + "$")))

    # 收集类引用
    refs: dict[str, str] = {}
    for el in root.iter():
        for attr in CLASS_ATTRS:
            val = el.get(attr)
            if val and "." in val and not val.startswith("$"):
                refs.setdefault(val, f"{el.tag}@{attr}")

    missing_local = []
    external = []
    for fqn in sorted(refs):
        if fqn.startswith(EXTERNAL_PREFIXES):
            external.append(fqn)
            continue
        if has_class(fqn):
            continue
        missing_local.append(fqn)

    # 扩展点声明检查
    declared_eps = {
        ep.get("qualifiedName") or f"{ns}.{ep.get('name')}"
        for ns_el in root.findall("extensionPoints")
        for ep in ns_el
        for ns in [root.get("id", "")]
    } | {
        f"org.cangnova.cangjie.{ep.get('name')}"
        for ep_block in root.findall("extensionPoints")
        for ep in ep_block
        if ep.get("name") and not ep.get("qualifiedName")
    }
    # 本描述符声明的自定义 EP 裸名（用于命名空间错位检测）。
    # 注意：扁平化描述符中 EP 可能只写 qualifiedName（无 name 属性），
    # 需从 qualifiedName 末段提取。
    declared_bare_names = {
        (ep.get("qualifiedName") or f"{root.get('id', '')}.{ep.get('name')}").rsplit(".", 1)[-1]
        for ep_block in root.findall("extensionPoints")
        for ep in ep_block
        if ep.get("name") or ep.get("qualifiedName")
    }
    undeclared = set()
    mismatched = set()
    # 服务重复注册检测：同一 serviceInterface（含无接口时按 serviceImplementation）
    # 在主描述符中只能注册一次，否则运行期 InstanceAlreadyRegistered 且后注册者失效。
    svc_registrations: dict[str, list[str]] = {}
    for ext in root.findall("extensions"):
        for child in ext:
            if child.tag not in ("applicationService", "projectService"):
                continue
            key = child.get("serviceInterface") or child.get("serviceImplementation")
            if key:
                svc_registrations.setdefault(key, []).append(
                    child.get("serviceImplementation") or "")
    duplicated_services = {
        k: v for k, v in svc_registrations.items() if len(v) > 1
    }
    # 先扫一遍：落在非白名单命名空间且解析到已声明 EP 的条目（合法注册）的裸名集合。
    # 用于区分「平台同名 EP 的合法注册」（如 com.intellij.projectTaskRunner 与
    # org.cangnova.cangjie.run.projectTaskRunner 同名）与真正的命名空间错位。
    legit_bare_names = set()
    for ext in root.findall("extensions"):
        ns = ext.get("defaultExtensionNs", "com.intellij")
        if ns.startswith(EP_WHITELIST_PREFIXES):
            continue
        for child in ext:
            name = child.get("name") or child.tag
            if f"{ns}.{name}" in declared_eps:
                legit_bare_names.add(name.rsplit(".", 1)[-1])
    for ext in root.findall("extensions"):
        ns = ext.get("defaultExtensionNs", "com.intellij")
        for child in ext:
            name = child.get("name") or child.tag
            qn = f"{ns}.{name}"
            if qn.startswith(EP_WHITELIST_PREFIXES):
                # 命名空间错位：条目名与本描述符声明的自定义 EP 名相同、
                # 却落在白名单命名空间（如 com.intellij），且全描述符中不存在
                # 其在正确命名空间的合法孪生注册——宿主会静默丢弃该条目。
                if (name.rsplit(".", 1)[-1] in declared_bare_names
                        and name.rsplit(".", 1)[-1] not in legit_bare_names):
                    mismatched.add(qn)
                continue
            if qn not in declared_eps:
                undeclared.add(qn)

    print(f"[OK] 类引用 {len(refs)} 个：外部 {len(external)}，本地 {len(refs) - len(external) - len(missing_local)}")
    if missing_local:
        print(f"[FAIL] {len(missing_local)} 个本地类引用未打包（应为笔误或漏打包）：")
        for fqn in missing_local:
            print(f"      - {fqn}  (来自 {refs[fqn]})")
    if undeclared:
        print(f"[FAIL] {len(undeclared)} 个扩展点未声明：")
        for qn in sorted(undeclared):
            print(f"      - {qn}")
    if mismatched:
        print(f"[FAIL] {len(mismatched)} 个自定义 EP 命名空间错位（会被宿主静默丢弃）：")
        for qn in sorted(mismatched):
            print(f"      - {qn}")
    if duplicated_services:
        print(f"[FAIL] {len(duplicated_services)} 个服务接口重复注册（运行期 InstanceAlreadyRegistered）：")
        for iface, impls in sorted(duplicated_services.items()):
            print(f"      - {iface}")
            for impl in impls:
                print(f"          -> {impl}")
    if not missing_local and not undeclared and not mismatched and not duplicated_services:
        print("[OK] 描述符完整性检查通过")
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())
