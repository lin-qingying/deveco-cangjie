"""扫描 openharmony 插件所有 jar 的 XML，找 templateProvider/renderInitTemplate 的 extensionPoints 声明。"""
import zipfile
from pathlib import Path

PLUGIN = Path(r"D:/code/intellij/cangjie/deveco/.host/devEco-studio/plugins/openharmony")
for lib in sorted(PLUGIN.glob("lib/**/*.jar")):
    try:
        with zipfile.ZipFile(lib) as z:
            for name in z.namelist():
                if name.endswith(".xml"):
                    xml = z.read(name).decode("utf-8", "ignore")
                    if "renderInitTemplate" in xml or "templateProvider" in xml:
                        print(f"== {lib.name} :: {name} ==")
                        for line in xml.splitlines():
                            if "template" in line.lower():
                                print(line.strip()[:200])
    except Exception:
        pass
