"""扫描宿主插件 jar：定位 com.huawei templateProvider/renderInitTemplate EP 声明与 ohos.template 框架类。"""
import zipfile
from pathlib import Path

HOST = Path(r"D:/code/intellij/cangjie/deveco/.host/devEco-studio")
ep_hits, cls_hits = [], []
for plugin in sorted(HOST.joinpath("plugins").iterdir()):
    for lib in sorted(plugin.glob("lib/**/*.jar")):
        try:
            with zipfile.ZipFile(lib) as z:
                names = z.namelist()
                if "META-INF/plugin.xml" in names:
                    xml = z.read("META-INF/plugin.xml").decode("utf-8", "ignore")
                    if "renderInitTemplate" in xml or "templateProvider" in xml:
                        ep_hits.append((plugin.name, lib.name))
                n = sum(1 for x in names if "deveco/projectmgmt/ohos/template" in x)
                if n:
                    cls_hits.append((plugin.name, lib.name, n))
        except Exception:
            pass

print("== EP declaration ==")
for p, j in ep_hits:
    print(f"{p} :: {j}")
print("== ohos.template classes ==")
for p, j, n in cls_hits:
    print(f"{p} :: {j} :: {n} classes")
