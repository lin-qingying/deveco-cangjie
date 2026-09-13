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
exports.handleSchema = exports.createHspTask = exports.createHarTask = exports.createHapTask = exports.createAppTask = exports.registerHspTask = exports.registerHarTask = exports.registerHapTask = exports.registerAppTask = exports.ideaConfigPath = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_hap_plugin_1 = require("./cangjie-hap-plugin");
const cangjie_har_plugin_1 = require("./cangjie-har-plugin");
const cangjie_hsp_plugin_1 = require("./cangjie-hsp-plugin");
const cangjie_task_initializer_1 = require("../task/cangjie-task-initializer");
const generate_cangjie_schema_1 = require("../task/sync/generate-cangjie-schema");
const path_1 = __importDefault(require("path"));
const homedir_1 = require("../utils/homedir");
const fs_1 = __importDefault(require("fs"));
const constants_1 = require("../constants/constants");
const common_utils_1 = require("../utils/common-utils");
const cangjie_task_names_1 = require("../task/cangjie-task-names");
const compile_node_graph_match_1 = require("../utils/compile-node-graph-match");
var CommonHookTask = hvigor_imports_1.TaskNames.CommonHookTask;
exports.ideaConfigPath = getIdeaConfigPath();
const isCangjiePluginEnabled = isPluginEnabled();
/**
 * register cangjie app task
 */
function registerAppTask(project, appPlugin) {
    return appPlugin;
}
exports.registerAppTask = registerAppTask;
let hasBuiltDependencyTree = false;
function addCangjieHapTask(hapPlugin, module) {
    if ((0, common_utils_1.isCangjieModule)(hapPlugin)) {
        initGlobalTasks(module, hapPlugin);
    }
    hvigor_imports_1.hvigor.nodesEvaluated(async () => {
        const cjHapPlugin = new cangjie_hap_plugin_1.CangjieHapPlugin(hapPlugin);
        await cjHapPlugin.initCangjieTasks();
    });
    return hapPlugin;
}
/**
 * register cangjie hap task
 */
function registerHapTask(module, abstractHapPlugin) {
    const hapPlugin = abstractHapPlugin;
    if (!isCangjiePluginEnabled) {
        return hapPlugin;
    }
    return addCangjieHapTask(hapPlugin, module);
}
exports.registerHapTask = registerHapTask;
/**
 * register cangjie har task
 */
function registerHarTask(module, abstractHarPlugin) {
    const harPlugin = abstractHarPlugin;
    if (!isCangjiePluginEnabled) {
        return harPlugin;
    }
    return addCangjieHarTask(harPlugin, module);
}
exports.registerHarTask = registerHarTask;
/**
 * register cangjie hsp task
 */
function registerHspTask(module, hspPlugin) {
    if (!isCangjiePluginEnabled) {
        return hspPlugin;
    }
    return addCangjieHspTask(hspPlugin, module);
}
exports.registerHspTask = registerHspTask;
/**
 * app task
 */
function createAppTask(project) {
    handleSchema();
    return hvigor_imports_1.PluginFactory.getAppPlugin(project);
}
exports.createAppTask = createAppTask;
/**
 * hap task
 */
function createHapTask(module) {
    handleSchema();
    const hapPlugin = hvigor_imports_1.PluginFactory.getHapPlugin(module);
    return addCangjieHapTask(hapPlugin, module);
}
exports.createHapTask = createHapTask;
function addCangjieHarTask(harPlugin, module) {
    if ((0, common_utils_1.isCangjieModule)(harPlugin)) {
        initGlobalTasks(module, harPlugin);
    }
    hvigor_imports_1.hvigor.nodesEvaluated(async () => {
        const cjHarPlugin = new cangjie_har_plugin_1.CangjieHarPlugin(harPlugin);
        await cjHarPlugin.initCangjieTasks();
    });
    return harPlugin;
}
/**
 * har task
 */
function createHarTask(module) {
    handleSchema();
    const harPlugin = hvigor_imports_1.PluginFactory.getHarPlugin(module);
    return addCangjieHarTask(harPlugin, module);
}
exports.createHarTask = createHarTask;
function addCangjieHspTask(hspPlugin, module) {
    if ((0, common_utils_1.isCangjieModule)(hspPlugin)) {
        initGlobalTasks(module, hspPlugin);
    }
    hvigor_imports_1.hvigor.nodesEvaluated(async () => {
        const cjHspPlugin = new cangjie_hsp_plugin_1.CangjieHspPlugin(hspPlugin);
        await cjHspPlugin.initCangjieTasks();
    });
    return hspPlugin;
}
/**
 * hsp task
 */
function createHspTask(module) {
    handleSchema();
    const hspPlugin = hvigor_imports_1.PluginFactory.getHspPlugin(module);
    return addCangjieHspTask(hspPlugin, module);
}
exports.createHspTask = createHspTask;
/**
 * replace schema
 */
function handleSchema() {
    const instance = generate_cangjie_schema_1.GenerateCangjieSchema.getInstance(exports.ideaConfigPath, isCangjiePluginEnabled);
    if (isCangjiePluginEnabled) {
        instance.replaceSchema();
    }
    else {
        instance.deleteSchema();
    }
}
exports.handleSchema = handleSchema;
/**
 * sync cangjie resource task
 *
 * @param {HvigorCoreNode} module
 * @param {AbstractModulePlugin} plugin
 */
function initGlobalTasks(module, plugin) {
    const taskContainer = module.getTaskContainer();
    if (taskContainer.hasTask(cangjie_task_names_1.CangjieTaskNames.SYNC_CJ_RESOURCE.name)) {
        return;
    }
    const creatorManager = new hvigor_imports_1.TaskCreatorManager(taskContainer);
    const moduleTaskService = plugin.getTaskService();
    if (moduleTaskService === undefined) {
        return;
    }
    const syncCangjieResourceCA = new cangjie_task_initializer_1.SyncCangjieResourceCA(moduleTaskService, plugin);
    creatorManager.registry(syncCangjieResourceCA);
    syncCangjieResourceCA.afterConfigure();
    const generateCangjieInteropApiCA = new cangjie_task_initializer_1.GenerateCangjieInteropApiCA(moduleTaskService, plugin);
    creatorManager.registry(generateCangjieInteropApiCA);
    generateCangjieInteropApiCA.afterConfigure();
    const generateApiDependenciesCA = new cangjie_task_initializer_1.GenerateApiDependenciesCA(moduleTaskService, plugin);
    creatorManager.registry(generateApiDependenciesCA);
    generateApiDependenciesCA.afterConfigure();
    hvigor_imports_1.hvigor.taskGraphResolved(node => {
        if (hasBuiltDependencyTree) {
            return;
        }
        hasBuiltDependencyTree = true;
        const commandEntryTasks = node.getCommandEntryTask();
        const isNotNeedSmartBuildInit = commandEntryTasks === undefined ||
            !(commandEntryTasks.includes(CommonHookTask.ASSEMBLE_HAP.name) ||
                commandEntryTasks.includes(CommonHookTask.ASSEMBLE_HAR.name) ||
                commandEntryTasks.includes(CommonHookTask.ASSEMBLE_HSP.name) ||
                commandEntryTasks.includes(CommonHookTask.ASSEMBLE_APP.name));
        if (isNotNeedSmartBuildInit) {
            return;
        }
        const projectModel = plugin.getProjectModel();
        if (projectModel !== undefined) {
            compile_node_graph_match_1.CompileNodeGraphMatch.getInstance().buildUniqueDependencyTrees(projectModel);
        }
    });
    hvigor_imports_1.hvigor.buildFinished(buildResult => {
        hasBuiltDependencyTree = false;
    });
}
function isPluginEnabled() {
    if (isCommandToolLines()) {
        return true;
    }
    const cangjiePluginEnabled = process.env.DEVECO_CANGJIE_PLUGIN_ENABLED;
    return cangjiePluginEnabled === undefined ? false : cangjiePluginEnabled === 'true';
}
function isCommandToolLines() {
    const defaultPath = process.env.DEVECO_CANGJIE_PATH;
    if (defaultPath !== undefined && defaultPath !== '') {
        if (fs_1.default.existsSync(path_1.default.join(defaultPath, 'oh-uni-package.json')) ||
            fs_1.default.existsSync(path_1.default.join(defaultPath, 'uni-package.json'))) {
            return true;
        }
    }
    return false;
}
function getIdeaConfigPath() {
    const configPath = process.env.DEVECO_CANGJIE_CONFIG_PATH;
    if (configPath !== undefined && configPath !== '') {
        return path_1.default.normalize(configPath);
    }
    return getCjConfigParentPath();
}
function getCjConfigParentPath() {
    const homedir = (0, homedir_1.getHomedir)();
    if (homedir === null) {
        return '';
    }
    return path_1.default.resolve(homedir, '.cangjie', 'build', constants_1.CURRENT_IDE_VERSION);
}
//# sourceMappingURL=cangjie-plugin-factory.js.map