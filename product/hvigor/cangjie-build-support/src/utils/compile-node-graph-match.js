"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompileNodeGraphMatch = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const fs_1 = __importDefault(require("fs"));
const common_utils_1 = require("./common-utils");
const path_1 = __importDefault(require("path"));
const constants_1 = require("../constants/constants");
const toml_export_1 = require("./toml/toml-export");
const cangjie_logger_1 = require("../log/cangjie-logger");
const env_util_1 = require("./env-util");
var CommonHookTask = hvigor_imports_1.TaskNames.CommonHookTask;
const PACKAGE_TASKS = [
    hvigor_imports_1.TaskNames.Task.PACKAGE_HAR.name,
    hvigor_imports_1.TaskNames.Task.PACKAGE_HAP.name,
    hvigor_imports_1.TaskNames.Task.PACKAGE_HSP.name,
    hvigor_imports_1.TaskNames.Task.FAST_PACKAGE.name,
    hvigor_imports_1.TaskNames.Task.FAST_PACKAGE_HSP.name,
];
/**
 * Analyze the compilation path of Cangjie.
 *
 * @since 2025/11/26
 */
class CompileNodeGraphMatch {
    constructor() {
        this.tdtuLog = cangjie_logger_1.CangjieLogger.getLogger(CompileNodeGraphMatch.name);
        this._mode = '';
        this.dependsEnv = {};
        this._tomlTreeMap = new Map();
        this._moduleTomlNameMap = new Map();
        this._roots = new Set();
        this._startPackageTasks = new Set();
        this.moduleTargets = new Map();
    }
    get mode() {
        return this._mode;
    }
    get tomlTreeMap() {
        return this._tomlTreeMap;
    }
    get moduleTomlNameMap() {
        return this._moduleTomlNameMap;
    }
    get roots() {
        return this._roots;
    }
    get startPackageTasks() {
        return this._startPackageTasks;
    }
    static getInstance() {
        if (CompileNodeGraphMatch.instance === undefined) {
            CompileNodeGraphMatch.instance = new CompileNodeGraphMatch();
        }
        return CompileNodeGraphMatch.instance;
    }
    /**
     * 从所有模块入口构建唯一的依赖树集合
     *
     * @param {ProjectModel} projectModel
     */
    buildUniqueDependencyTrees(projectModel) {
        var _a;
        this._mode = '';
        this._tomlTreeMap.clear();
        this._moduleTomlNameMap.clear();
        this._roots.clear();
        this._startPackageTasks.clear();
        this.moduleTargets.clear();
        const allModules = projectModel.getAllModules();
        if (allModules === null || allModules.length === 0) {
            return;
        }
        this._mode = (_a = hvigor_imports_1.globalData.cliEnv.configProps.get('mode')) !== null && _a !== void 0 ? _a : (hvigor_imports_1.hvigor.isCommandEntryTask(CommonHookTask.ASSEMBLE_APP.name) ? 'project' : 'module');
        this.initTomlDependenciesTree(projectModel, allModules);
        this.initBuildStartTasks(projectModel);
        this.initRootTasks();
    }
    /**
     * 收集该节点所有祖先节点的 moduleTargets
     *
     * @param key Map 中的键 tomlName
     * @returns 所有收集到的 moduleTargets 集合
     */
    collectParentModuleTargets(key) {
        let currentNode = this._tomlTreeMap.get(key);
        const allTargets = new Set();
        if (currentNode === undefined) {
            return allTargets;
        }
        currentNode = currentNode.parent;
        // 向上遍历 Parent
        while (currentNode !== undefined) {
            // 将当前节点的 targets 加入结果集
            if (currentNode.moduleTargets && currentNode.moduleTargets.length > 0) {
                currentNode.moduleTargets.forEach(target => allTargets.add(target));
            }
            currentNode = currentNode.parent;
        }
        return allTargets;
    }
    /**
     * 迭代收集指定任务下的所有打包任务 (使用 DFS)
     *
     * @param startTask 起始任务名称
     */
    getPackageTasks(startTask) {
        // 使用栈来存储待处理的任务，初始放入起始任务
        const stack = [startTask];
        // 记录已访问节点，防止死循环
        const visited = new Set();
        while (stack.length > 0) {
            // 弹出当前要处理的任务
            const currentTask = stack.pop();
            if (currentTask === undefined) {
                continue;
            }
            if (visited.has(currentTask)) {
                continue;
            }
            visited.add(currentTask);
            // 判断当前任务是否符合收集条件
            if (PACKAGE_TASKS.some(suffix => currentTask.endsWith(`@${suffix}`))) {
                this._startPackageTasks.add(currentTask);
            }
            // 获取子任务并入栈
            const childrenIterator = hvigor_imports_1.projectTaskDag.getChildren(currentTask).values();
            for (const childTask of childrenIterator) {
                if (!visited.has(childTask)) {
                    stack.push(childTask);
                }
            }
        }
    }
    /**
     * 从起始节点触发，检查：
     * 1. 是否能到达目标节点
     * 2. 在遍历子节点是否经过任意一个祖先节点
     *
     * @param {string} startNode 起始节点
     * @param {string} targetNode 目标节点
     * @param {Set<string>} ancestorNodes 祖先节点集合
     * @returns {boolean} 是否同时满足上述两个条件
     */
    hasPathToNode(startNode, targetNode, ancestorNodes) {
        // 快速检查：如果祖先节点集为空，直接返回false
        if (ancestorNodes.size === 0) {
            return false;
        }
        // 使用BFS查找路径
        const visited = new Set();
        const queue = [startNode];
        // 跟踪是否找到目标节点和是否经过祖先节点
        let foundTargetNode = false;
        let passedThroughAncestor = false;
        while (queue.length > 0) {
            const current = queue.shift();
            if (current === undefined) {
                continue;
            }
            // 已访问过的节点不再处理
            if (visited.has(current)) {
                continue;
            }
            visited.add(current);
            // 检查是否为目标节点
            if (current === targetNode) {
                foundTargetNode = true;
            }
            // 检查是否是祖先节点集合中的节点
            if (ancestorNodes.has(current)) {
                passedThroughAncestor = true;
            }
            // 如果两个条件都满足，提前返回true
            if (foundTargetNode && passedThroughAncestor) {
                return true;
            }
            // 将当前节点的所有未访问的子节点加入队列
            const neighbors = hvigor_imports_1.projectTaskDag.getChildren(current);
            for (const neighbor of neighbors) {
                if (!visited.has(neighbor)) {
                    queue.push(neighbor);
                }
            }
        }
        // 未找到当前节点返回true；找到当前节点，未经过必经节点，返回false；两者都找到，返回true
        return foundTargetNode ? (foundTargetNode && passedThroughAncestor) : true;
    }
    initBuildStartTasks(projectModel) {
        const toRunTasks = hvigor_imports_1.globalData.cliOpts._;
        const project = projectModel.getProject();
        const executeTasks = [];
        let nodes = [];
        if (this._mode === 'project') {
            nodes = [projectModel.getProject()];
        }
        else {
            const modules = hvigor_imports_1.hvigorCore.getExtraConfig().get('module');
            if (modules === undefined) {
                nodes = project.getAllSubModules();
            }
            else {
                this.getSpecifiedModules(modules, project, nodes);
            }
        }
        if (nodes.length === 0) {
            return;
        }
        toRunTasks.forEach((toRunTaskName) => {
            const toRunTaskPaths = nodes.filter((node) => node.hasTask(toRunTaskName)).map((node) => this.union((0, hvigor_imports_1.instanceOf)(node, hvigor_imports_1.HvigorBuildConst.PROJECT_MODE) ? '' : node.getName(), toRunTaskName));
            executeTasks.push(...toRunTaskPaths);
        });
        if (executeTasks.length === 0) {
            return;
        }
        executeTasks.forEach((executeTask) => {
            this.getPackageTasks(executeTask);
        });
    }
    getSpecifiedModules(modules, project, nodes) {
        modules.split(',').forEach((moduleAndTargetName) => {
            const values = moduleAndTargetName.split('@');
            const moduleName = values[0];
            if (moduleName === undefined || moduleName === '') {
                return;
            }
            const module = project.findModuleByName(moduleName);
            if (module === undefined) {
                return;
            }
            nodes.push(module);
        });
    }
    initTomlDependenciesTree(projectModel, allModules) {
        var _a, _b, _c, _d;
        (0, env_util_1.configOhModulesEnv)(projectModel, this.dependsEnv);
        for (const moduleItem of allModules) {
            const moduleName = moduleItem.getName();
            const targetNames = new Set();
            this.collectCompileCangjieTask(moduleItem, targetNames);
            if (targetNames.size === 0) {
                continue;
            }
            this.moduleTargets.set(moduleName, [...targetNames]);
            for (const targetName of targetNames) {
                const target = (_b = (_a = projectModel.getTarget(moduleName, targetName)) !== null && _a !== void 0 ? _a : projectModel.getTarget(moduleName, hvigor_imports_1.DefaultTargetConst.DEFAULT_TARGET)) !== null && _b !== void 0 ? _b : projectModel.getTarget(moduleName);
                if (target === undefined || !Object.prototype.hasOwnProperty.call(target.getBuildOption(), constants_1.CANGJIE_OPTIONS)) {
                    continue;
                }
                const cangjieOptionPath = (_d = (_c = target.getBuildOption()) === null || _c === void 0 ? void 0 : _c.cangjieOptions) === null || _d === void 0 ? void 0 : _d.path;
                if (cangjieOptionPath === undefined) {
                    continue;
                }
                let cjpmTomlPath = '';
                if (path_1.default.isAbsolute(cangjieOptionPath)) {
                    cjpmTomlPath = cangjieOptionPath;
                }
                else {
                    cjpmTomlPath = path_1.default.resolve(moduleItem.getProjectDir(), cangjieOptionPath);
                }
                this.getDependencies(path_1.default.dirname(cjpmTomlPath), undefined, moduleName);
                break;
            }
        }
    }
    initRootTasks() {
        this._tomlTreeMap.forEach((node, tomlName) => {
            var _a;
            if (((_a = node.parent) === null || _a === void 0 ? void 0 : _a.tomlName) === undefined) {
                this._roots.add(tomlName);
            }
        });
    }
    collectCompileCangjieTask(moduleItem, targetNames) {
        const taskPaths = moduleItem.getModule().getTaskContainer().getTaskPaths();
        if (taskPaths.length === 0) {
            return;
        }
        for (const taskPath of taskPaths) {
            if (!taskPath.endsWith('@CompileCangjie')) {
                continue;
            }
            const taskPathArr = taskPath.split('@');
            const targetName = taskPathArr[0];
            if ((0, common_utils_1.checkIsValid)(targetName)) {
                targetNames.add(targetName);
            }
        }
    }
    getDependencies(workspacePathUriParam, parentNode, moduleName) {
        // 初始化栈
        const stack = [{ pathUri: workspacePathUriParam, parentNode: parentNode, moduleName: moduleName }];
        while (stack.length > 0) {
            const task = stack.pop();
            if (task === undefined) {
                continue;
            }
            const { pathUri: currentUriParam, parentNode: currentParent, moduleName: currentModuleName } = task;
            const workspacePathUri = path_1.default.normalize(currentUriParam);
            if (!fs_1.default.existsSync(workspacePathUri)) {
                this.tdtuLog.printErrorExit('TOML_DEPENDENCIES_PATH_NOT_EXIST', [workspacePathUri]);
            }
            const tomlPath = path_1.default.join(workspacePathUri, constants_1.CJPM_TOML_NAME);
            if (!fs_1.default.existsSync(tomlPath)) {
                continue;
            }
            const data = fs_1.default.readFileSync(tomlPath, 'utf8');
            let tomlData = {};
            try {
                const formatData = (0, common_utils_1.replaceWithEnv)(data, this.dependsEnv);
                tomlData = new toml_export_1.TOML().parse(formatData);
            }
            catch (e) {
                const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
                this.tdtuLog.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${tomlPath}:${e.errorLine}:${e.errorColumn}`]);
            }
            const packageName = tomlData[constants_1.PACKAGE][constants_1.NAME];
            if (currentModuleName !== '' && !this._moduleTomlNameMap.has(currentModuleName)) {
                this._moduleTomlNameMap.set(currentModuleName, packageName);
            }
            // 检查节点是否已存在
            const existTreeNode = this._tomlTreeMap.get(packageName);
            if (existTreeNode !== undefined) {
                if (currentParent !== undefined) {
                    const children = currentParent.children;
                    children.add(existTreeNode);
                    existTreeNode.parent = currentParent;
                }
                continue;
            }
            const tomlTreeNode = new TomlTreeNode(packageName, tomlPath);
            if (currentModuleName !== '') {
                this.generateModuleTargets(currentModuleName, tomlTreeNode);
            }
            this._tomlTreeMap.set(packageName, tomlTreeNode);
            // 连接父节点
            if (currentParent !== undefined) {
                currentParent.children.add(tomlTreeNode);
                tomlTreeNode.parent = currentParent;
            }
            // 检查是否有依赖项
            if (!Object.prototype.hasOwnProperty.call(tomlData, constants_1.DEPENDENCIES)) {
                continue;
            }
            const dependencies = tomlData[constants_1.DEPENDENCIES];
            for (const requireItem in dependencies) {
                if (!Object.prototype.hasOwnProperty.call(dependencies, requireItem)) {
                    continue;
                }
                const requireItems = dependencies[requireItem];
                if (!Object.prototype.hasOwnProperty.call(requireItems, constants_1.PATH)) {
                    continue;
                }
                let dependencyPath = requireItems[constants_1.PATH];
                dependencyPath = path_1.default.normalize(dependencyPath);
                if (!path_1.default.isAbsolute(dependencyPath)) {
                    dependencyPath = path_1.default.normalize(path_1.default.join(workspacePathUri, dependencyPath));
                }
                stack.push({ pathUri: dependencyPath, parentNode: tomlTreeNode, moduleName: '' });
            }
        }
    }
    generateModuleTargets(moduleName, tomlTreeNode) {
        const targetNames = this.moduleTargets.get(moduleName);
        if (targetNames === undefined) {
            return;
        }
        targetNames.forEach((targetName) => {
            tomlTreeNode.moduleTargets.push(`${moduleName}:${targetName}@CompileCangjie`);
        });
    }
    /**
     * 拼接module name和task name
     *
     * @param {string} moduleName 如果是project则为“”,如果是module则是moduleName
     * @param {string} taskName taskName
     * @returns {string} taskPath
     */
    union(moduleName, taskName) {
        return moduleName.concat(':').concat(taskName);
    }
}
exports.CompileNodeGraphMatch = CompileNodeGraphMatch;
/**
 * 表示依赖树中的一个节点
 */
class TomlTreeNode {
    constructor(tomlName, tomlPath) {
        this.moduleTargets = [];
        this.children = new Set();
        this.tomlName = tomlName;
        this.tomlPath = tomlPath;
    }
    /**
     * 用于在Set中进行去重比较的方法
     */
    equals(other) {
        return this.tomlName === other.tomlName && this.tomlPath === other.tomlPath;
    }
}
//# sourceMappingURL=compile-node-graph-match.js.map