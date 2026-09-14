#!/usr/bin/env python3
"""插件产物「运行期闭包」检查：找出被打进包里却无法解析的类引用。

用法：
    python tools/check-runtime-closure.py <buildPlugin 产出的 zip>
    python tools/check-runtime-closure.py <zip> --soft          # 软引用只提示不失败

背景（为什么需要它）：
    `check-plugin-descriptor.py` 只校验 plugin.xml 里写到的类，**查不出「jar 漏打」**。
    典型事故：`product/build.gradle.kts` 的 `cangjieFrontendRuntimeProjectPaths` 少收录
    `:flatbuffers-gen`，于是包内没有 `PackageFormat/*`。而 cjo 反编译链的
    `CjoBinaryFileReader.readPackageFqName` 把解析包在
    `runCatching {...}.getOrNull() ?: return null` 里，`NoClassDefFoundError`
    被**静默吞成 null、不产生任何日志**，最终表现为「库没有可用的二进制根 / import std.core 不解析」，
    排查成本极高。本脚本把这个缺口变成一条可自动化的检查。

检查内容：
1. 收集 zip 内 `*/lib/*.jar` 的全部 class，建立索引；
2. 扫描每个 class 常量池中的类型引用（`pkg/Name` 形态），筛选出「必须随包分发」的包前缀；
3. 报告无法在包内解析的引用，按前两段聚合。

硬前缀（缺失即失败）：FlatBuffers 生成类所在的包 —— `PackageFormat/`、`CachedASTFormat/`、
`CHIRFormat/`、`BIR2Format/`、`BCHIRFormat/`、`NodeFormat/`、`MacroMsgFormat/`。
软前缀（仅提示）：`org/cangnova/`（其中 `bridge.hostsync.*` 等编译期宿主耦合类本就只走
`compileOnly`，fallback 产物不含属预期）。

退出码：0 = 通过（硬前缀无缺失），1 = 硬前缀存在缺失，2 = 用法错误。
"""
import collections
import io
import os
import re
import sys
import zipfile

# 必须随包分发：FlatBuffers 生成的 schema 类。
HARD_PREFIXES = (
    "PackageFormat/",
    "CachedASTFormat/",
    "CHIRFormat/",
    "BIR2Format/",
    "BCHIRFormat/",
    "NodeFormat/",
    "MacroMsgFormat/",
)

# 仅提示：仓颉上游类（含预期只走 compileOnly 的宿主耦合类）。
SOFT_PREFIXES = ("org/cangnova/",)

TOKEN = re.compile(rb"([A-Za-z][A-Za-z0-9_$]*(?:/[A-Za-z0-9_$]+)+)")


def short(prefixes):
    return ", ".join(p.rstrip("/") for p in prefixes)


def resolve(tok, entries):
    """引用是否能在包内解析（含内部类归一化）。"""
    if tok in entries:
        return True
    base = tok.split("$")[0]
    if base in entries:
        return True
    return any(e.startswith(base + "$") for e in entries)


def main() -> int:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    soft_only = "--soft" in sys.argv

    if len(args) != 1:
        print(__doc__)
        return 2

    zip_path = args[0]
    if not os.path.isfile(zip_path):
        print("找不到产物：%s" % zip_path)
        return 2

    zf = zipfile.ZipFile(zip_path)
    lib_jars = sorted(n for n in zf.namelist() if "/lib/" in n and n.endswith(".jar"))

    # 1) 包内 class 索引
    entries = set()
    inner = {}
    for name in lib_jars:
        try:
            nested = zipfile.ZipFile(io.BytesIO(zf.read(name)))
        except zipfile.BadZipFile:
            continue
        for n in nested.namelist():
            if n.endswith(".class"):
                cls = n[:-6]
                entries.add(cls)
                inner.setdefault(os.path.basename(name), 0)
                inner[os.path.basename(name)] += 1
        nested.close()

    print("[OK] zip 内 lib jar %d 个，共索引 %d 个类" % (len(lib_jars), len(entries)))

    # 2) 扫描常量池引用
    refs = collections.Counter()
    for name in lib_jars:
        try:
            nested = zipfile.ZipFile(io.BytesIO(zf.read(name)))
        except zipfile.BadZipFile:
            continue
        for n in nested.namelist():
            if not n.endswith(".class"):
                continue
            try:
                data = nested.read(n)
            except Exception:
                continue
            for m in TOKEN.finditer(data):
                tok = m.group(1).decode("ascii", "ignore")
                if tok.startswith(HARD_PREFIXES + SOFT_PREFIXES):
                    refs[tok] += 1
        nested.close()

    hard_missing = collections.Counter()
    soft_missing = collections.Counter()
    for tok, cnt in refs.items():
        if resolve(tok, entries):
            continue
        bucket = hard_missing if tok.startswith(HARD_PREFIXES) else soft_missing
        bucket["/".join(tok.split("/")[:2])] += 1

    def report(title, counter):
        if not counter:
            print("[OK] %s：无缺失" % title)
            return
        print("[MISS] %s：%d 个前缀族缺失" % (title, len(counter)))
        for k, v in counter.most_common(20):
            print("        %-42s %d 项" % (k, v))

    report("硬前缀（必须随包分发）", hard_missing)
    report("软前缀（org/cangnova，仅提示）", soft_missing)

    print("\n约束：硬前缀 = %s" % short(HARD_PREFIXES))
    if hard_missing:
        print("\n%s 有必须随包分发的类无法解析——通常是 product/build.gradle.kts 的"
              % ("[WARN]" if soft_only else "[FAIL]"))
        print("       cangjieFrontendRuntimeProjectPaths 漏收录对应上游模块。")
        return 0 if soft_only else 1
    print("\n[OK] 运行期闭包检查通过")
    return 0


if __name__ == "__main__":
    sys.exit(main())
