"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseCangjiePlugin = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_sdk_info_1 = require("../sdk/cangjie-sdk-info");
const cangjie_task_names_1 = require("../task/cangjie-task-names");
const cangjie_task_initializer_1 = require("../task/cangjie-task-initializer");
const common_utils_1 = require("../utils/common-utils");
/**
 * cangjie plugin basic class
 *
 * @since 2024/1/6
 */
class BaseCangjiePlugin {
    constructor(modulePlugin) {
        var _a;
        this.modulePlugin = modulePlugin;
        this._moduleModel = this.modulePlugin.getModuleModel();
        this._module = (_a = this._moduleModel) === null || _a === void 0 ? void 0 : _a.getModule();
        this._needExecTargetServiceList = this.modulePlugin.getNeedExecTargetServiceList();
    }
    async initTasks() {
        var _a, _b, _c;
        if (this._needExecTargetServiceList === undefined || this._module === undefined) {
            return;
        }
        const taskContainer = this._module.getTaskContainer();
        const creatorManager = new hvigor_imports_1.TaskCreatorManager(taskContainer);
        const moduleDir = (_a = this._moduleModel) === null || _a === void 0 ? void 0 : _a.getProjectDir();
        if (moduleDir === undefined) {
            return;
        }
        const hasCangjie = (0, common_utils_1.isCangjieModule)(this.modulePlugin);
        if (!hasCangjie && (((_b = this._moduleModel) === null || _b === void 0 ? void 0 : _b.isHapModule()) || ((_c = this._moduleModel) === null || _c === void 0 ? void 0 : _c.isHspModule()))) {
            for (const target of this._needExecTargetServiceList) {
                const targetName = target.getTargetData().getTargetName();
                if (taskContainer.hasTask(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.MOVE_CANGJIE_LIBS.name}`)) {
                    continue;
                }
                // add move cangjie libs task
                const moveCangjieLibsCA = new cangjie_task_initializer_1.MoveCangjieLibsCA(target, false);
                creatorManager.registry(moveCangjieLibsCA);
                moveCangjieLibsCA.afterConfigure();
                const doNativeStrip = taskContainer.findTask(`${targetName}@${hvigor_imports_1.TaskNames.Task.DO_NATIVE_STRIP.name}`);
                doNativeStrip === null || doNativeStrip === void 0 ? void 0 : doNativeStrip.dependsOn(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.MOVE_CANGJIE_LIBS.name}`);
            }
            return;
        }
        if (!hasCangjie) {
            return;
        }
        await this.doAddCangjieTasks(creatorManager, taskContainer);
    }
    async doAddCangjieTasks(creatorManager, taskContainer) {
        var _a;
        if (this._needExecTargetServiceList === undefined) {
            return;
        }
        for (const target of this._needExecTargetServiceList) {
            const targetName = target.getTargetData().getTargetName();
            if (taskContainer.hasTask(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.COMPILE_CJ_NODE.name}`)) {
                continue;
            }
            const doNativeStrip = taskContainer.findTask(`${targetName}@${hvigor_imports_1.TaskNames.Task.DO_NATIVE_STRIP.name}`);
            // add after compiler cangjie task
            const moveCangjieLibsCA = new cangjie_task_initializer_1.MoveCangjieLibsCA(target, false);
            creatorManager.registry(moveCangjieLibsCA);
            moveCangjieLibsCA.afterConfigure();
            doNativeStrip === null || doNativeStrip === void 0 ? void 0 : doNativeStrip.dependsOn(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.MOVE_CANGJIE_LIBS.name}`);
            // add generate cangjie resource task
            const generateCangjieResourceCA = new cangjie_task_initializer_1.GenerateCangjieResourceCA(target, false);
            creatorManager.registry(generateCangjieResourceCA);
            generateCangjieResourceCA.afterConfigure();
            // add previewer generate cangjie resource task
            const previewGenerateCangjieResourceCA = new cangjie_task_initializer_1.PreviewGenerateCangjieResourceCA(target, false);
            creatorManager.registry(previewGenerateCangjieResourceCA);
            previewGenerateCangjieResourceCA.afterConfigure();
            const buildPreviewerRes = taskContainer.findTask(hvigor_imports_1.TaskNames.CommonHookTask.BUILD_PREVIEWER_RES.name);
            buildPreviewerRes === null || buildPreviewerRes === void 0 ? void 0 : buildPreviewerRes.dependsOn(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.PREVIEW_GENERATE_CJ_RESOURCE.name}`);
            // add unittest compile cangjie
            const unittestCompileCangjieCA = new cangjie_task_initializer_1.UnitTestCompileCangjieCA(target, false);
            creatorManager.registry(unittestCompileCangjieCA);
            unittestCompileCangjieCA.afterConfigure();
            const unitTestBuild = taskContainer.findTask(hvigor_imports_1.TaskNames.Task.UNIT_TEST_BUILD.name);
            unitTestBuild === null || unitTestBuild === void 0 ? void 0 : unitTestBuild.dependsOn(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.UNIT_TEST_COMPILE_CJ_NODE.name}`);
            // add compile cangjie idl task
            const compileCangjieForIdlCA = new cangjie_task_initializer_1.CompileCangjieForIdlCA(target, false);
            creatorManager.registry(compileCangjieForIdlCA);
            compileCangjieForIdlCA.afterConfigure();
            const generateTomlDependenciesCA = new cangjie_task_initializer_1.GenerateTomlDependenciesCA(target, false);
            creatorManager.registry(generateTomlDependenciesCA);
            generateTomlDependenciesCA.afterConfigure();
            const addApiDependenciesCA = new cangjie_task_initializer_1.AddApiDependenciesCA(target, false);
            creatorManager.registry(addApiDependenciesCA);
            addApiDependenciesCA.afterConfigure();
            if (!(0, common_utils_1.checkIsValid)((_a = target === null || target === void 0 ? void 0 : target.getBuildOption().cangjieOptions) === null || _a === void 0 ? void 0 : _a.path)) {
                continue;
            }
            // disabled pre-build, enable cangjie-pre-build
            const preBuildTask = taskContainer.findTask(`${targetName}@${hvigor_imports_1.TaskNames.Task.PRE_BUILD.name}`);
            preBuildTask === null || preBuildTask === void 0 ? void 0 : preBuildTask.setEnabled(false);
            const cangjiePreBuildCA = new cangjie_task_initializer_1.CangjiePreBuildCA(target, false);
            creatorManager.registry(cangjiePreBuildCA);
            cangjiePreBuildCA.afterConfigure();
            preBuildTask === null || preBuildTask === void 0 ? void 0 : preBuildTask.dependsOn(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.CANGJIE_PRE_BUILD.name}`);
            // add before process libs task
            const beforeProcessLibsCA = new cangjie_task_initializer_1.BeforeProcessLibsCA(target, false);
            creatorManager.registry(beforeProcessLibsCA);
            beforeProcessLibsCA.afterConfigure();
            // add compile cangjie task
            const compileCangjieCA = new cangjie_task_initializer_1.CompileCangjieCA(target, false);
            const processCangjieLibsCA = new cangjie_task_initializer_1.ProcessCangjieLibsCA(target, false);
            creatorManager.registry(compileCangjieCA);
            creatorManager.registry(processCangjieLibsCA);
            compileCangjieCA.afterConfigure();
            processCangjieLibsCA.afterConfigure();
            doNativeStrip === null || doNativeStrip === void 0 ? void 0 : doNativeStrip.dependsOn(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.PROCESS_CJ_LIBS.name}`);
            const processLibs = taskContainer.findTask(`${targetName}@${hvigor_imports_1.TaskNames.Task.PROCESS_LIB.name}`);
            processLibs === null || processLibs === void 0 ? void 0 : processLibs.dependsOn(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.COMPILE_CJ_NODE.name}`);
            // add after compiler cangjie task
            const afterCompileCangjieCA = new cangjie_task_initializer_1.AfterCompileCangjieCA(target, false);
            creatorManager.registry(afterCompileCangjieCA);
            afterCompileCangjieCA.afterConfigure();
            const cacheNativeLibs = taskContainer.findTask(`${targetName}@${hvigor_imports_1.TaskNames.Task.CACHE_NATIVE_LIBS.name}`);
            cacheNativeLibs === null || cacheNativeLibs === void 0 ? void 0 : cacheNativeLibs.dependsOn(`${targetName}@${cangjie_task_names_1.CangjieTaskNames.AFTER_COMPILE_CANGJIE.name}`);
            // init cangjie sdk
            await (0, cangjie_sdk_info_1.initSdkInfo)(target);
        }
    }
}
exports.BaseCangjiePlugin = BaseCangjiePlugin;
//# sourceMappingURL=base-cangjie-plugin.js.map