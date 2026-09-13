"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.hspTasks = exports.harTasks = exports.hapTasks = exports.appTasks = exports.registerCangjieHarTask = exports.registerCangjieHspTask = exports.registerCangjieHapTask = exports.registerCangjieAppTask = exports.handleCangjieSchema = void 0;
const cangjie_plugin_factory_1 = require("./src/plugin/cangjie-plugin-factory");
/**
 * 生成或删除仓颉schema
 */
function handleCangjieSchema() {
    (0, cangjie_plugin_factory_1.handleSchema)();
}
exports.handleCangjieSchema = handleCangjieSchema;
/**
 * register cangjie app task
 * @param project 项目
 * @param appPlugin app级别的接口和任务的plugin
 */
function registerCangjieAppTask(project, appPlugin) {
    return (0, cangjie_plugin_factory_1.registerAppTask)(project, appPlugin);
}
exports.registerCangjieAppTask = registerCangjieAppTask;
/**
 * register cangjie hap task
 * @param module 模块
 * @param abstractHapPlugin hap级别的接口和任务的plugin
 */
function registerCangjieHapTask(module, abstractHapPlugin) {
    return (0, cangjie_plugin_factory_1.registerHapTask)(module, abstractHapPlugin);
}
exports.registerCangjieHapTask = registerCangjieHapTask;
/**
 * register cangjie hsp task
 * @param module 模块
 * @param hspPlugin hsp级别的接口和任务的plugin
 */
function registerCangjieHspTask(module, hspPlugin) {
    return (0, cangjie_plugin_factory_1.registerHspTask)(module, hspPlugin);
}
exports.registerCangjieHspTask = registerCangjieHspTask;
/**
 * register cangjie har task
 * @param module 模块
 * @param abstractHarPlugin har级别的接口和任务的plugin
 */
function registerCangjieHarTask(module, abstractHarPlugin) {
    return (0, cangjie_plugin_factory_1.registerHarTask)(module, abstractHarPlugin);
}
exports.registerCangjieHarTask = registerCangjieHarTask;
/**
 * Stage app plugin
 *
 * @param module hvigorProject
 */
const appTasks = (module) => {
    return (0, cangjie_plugin_factory_1.createAppTask)(module);
};
exports.appTasks = appTasks;
/**
 * Stage hap plugin
 *
 * @param module hvigorModule
 */
const hapTasks = (module) => {
    return (0, cangjie_plugin_factory_1.createHapTask)(module);
};
exports.hapTasks = hapTasks;
/**
 * Stage har plugin
 *
 * @param module hvigorModule
 */
const harTasks = (module) => {
    return (0, cangjie_plugin_factory_1.createHarTask)(module);
};
exports.harTasks = harTasks;
/**
 * Stage hsp plugin
 *
 * @param module hvigorModule
 */
const hspTasks = (module) => {
    return (0, cangjie_plugin_factory_1.createHspTask)(module);
};
exports.hspTasks = hspTasks;
//# sourceMappingURL=index.js.map