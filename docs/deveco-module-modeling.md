# DevEco 下的仓颉模块建模

## 结论先行

**DevEco 场景下，模块建模的唯一事实来源是宿主的 HarmonyOS/hvigor 工程模型**
（`com.huawei.deveco.projectmodel.ohos` 的 `ProjectModel` / `ModuleModel` /
`HvigorProjectModelV2`），插件只做**最小侵入的节点替换**，不另建一套工程/模块树。

- 工程 = `HvigorProjectModelV2`（宿主从工程 `build-profile.json5` 解析）
- 模块 = `projectModel.getModuleModelList()`（entry / feature / shared / library…）
- 仓颉内容 = 模块内的 `src/main/cangjie` 目录节点

## 两套模型（不要混用）

| | 上游 for-ide（intellij-ide） | DevEco（官方 project-mgmt） |
|---|---|---|
| 面向 | **CJPM 工程**（`cjpm.toml`） | **HarmonyOS/hvigor 工程**（`build-profile.json5` + `module.json5`） |
| 工程模型 | `CjProject`（`CjProjectsService`） | `ProjectModel` / `HvigorProjectModelV2` |
| 模块模型 | CJPM package/root（`CjProject.roots`） | `ModuleModel`（宿主） |
| UI 载体 | 独立工具窗口 `CangJie Projects`（`CjProjectToolWindow`） | 宿主 Project 视图内的节点（`projectNodeProvider`） |
| 生效条件 | 工程根存在 `cjpm.toml`（`CjProject.isValid`） | `projectModel is HvigorProjectModelV2` |

**在 DevEco 的 HarmonyOS 工程里没有 `cjpm.toml`** → `CjProject.isValid == false` →
`CangJie Projects` 工具窗口**按设计就应为空**（`Project.hasCjProject` 为 false，
`treeExpander` 的展开/折叠按钮也不可见）。**这不是 bug，而是模型错配的表征**。

## 官方建模链（权威参照）

`external/cangjie_deveco_plugins/project-mgmt`：

```
ProjectNodeProvider（宿主 EP：com.huawei.projectNodeProvider，
                     声明于 openharmony 的 project-mgmt-*.jar 内 META-INF/project-mgmt.xml）
  └── CangjieNodeProvider            canProcessProject = projectModel instanceof HvigorProjectModelV2
        └── CangjieProjectNode       extends HvigorProjectNode
              createModuleNodes()    = projectModel.getModuleModelList() → CangjieModuleNode
              └── CangjieModuleNode  extends HvigorModuleNode
                    createExtraNodes() = super.createExtraNodes() + CangjieNode（仅追加）
                    └── CangjieNode  extends SourceRootNode
                          路径    = <module>/src/main/cangjie
                          代表层  = ["src", "src/main"]（树上直接显示 cangjie 节点）
                          test / mock / ohosTest 目录均为 null
```

要点：**每个节点都继承对应的宿主节点**，只覆盖"追加/替换"方法；模块结构、资源、
ets/js、测试、构建配置**全部沿用宿主实现**。

## deveco 的实现（提交 `feat(bridge): 实现宿主 projectNodeProvider`）

对照官方 1:1 移植，位于
`modules/deveco-bridge/src/hostSync/kotlin/org/cangnova/cangjie/deveco/bridge/hostsync/nodes/`：

| 类 | 宿主基类/接口 | 职责 |
|---|---|---|
| `DevecoCangjieNodeProvider` | `ProjectNodeProvider` | `canProcessProject` 判定 `HvigorProjectModelV2<*>`；返回工程节点 |
| `DevecoCangjieProjectNode` | `HvigorProjectNode` | 模块列表取宿主 `moduleModelList`，替换为仓颉模块节点 |
| `DevecoCangjieModuleNode` | `HvigorModuleNode` | `createExtraNodes` 追加 `<module>/src/main/cangjie` 节点 |
| `DevecoCangjieSourceNode` | `SourceRootNode` | 源码根节点，代表 `src`/`src/main` 两层 |

注册（`com.huawei` 命名空间，`order="first"` 以优先于宿主自带的
`HvigorProjectNodeProvider`）：

```xml
<extensions defaultExtensionNs="com.huawei">
    <projectNodeProvider
        implementation="org.cangnova.cangjie.deveco.bridge.hostsync.nodes.DevecoCangjieNodeProvider"
        order="first"/>
</extensions>
```

依赖：宿主类来自 `plugins/openharmony/lib/project-mgmt-*.jar`（节点基类
`HvigorProjectNode`/`HvigorModuleNode`/`SourceRootNode` 与 `ProjectNodeProvider`）
与 `ohos-project-model-*.jar`（`ProjectModel`/`ModuleModel`/`HvigorProjectModelV2`）；
deveco-bridge 已 compileOnly 挂载二者。

> Kotlin 互操作注意：`HvigorProjectModelV2` 是**泛型类**，`is` 判定需写
> `HvigorProjectModelV2<*>`。

## 排查指引

- **`CangJie Projects` 窗口为空** → 正常。DevEco 工程无 `cjpm.toml`，该窗口基于 CJPM
  模型，本就不适用；仓颉内容应看宿主 **Project 视图**。
- **宿主 Project 视图里看不到 `cangjie` 节点** → 依次检查：
  1. `projectNodeProvider` 是否注册生效（且 `order="first"`）；
  2. 模块下是否确实存在 `src/main/cangjie` 目录（无目录则 provider 主动跳过）；
  3. 工程模型是否为 `HvigorProjectModelV2`（同步未完成时会退化为别的实现）。
