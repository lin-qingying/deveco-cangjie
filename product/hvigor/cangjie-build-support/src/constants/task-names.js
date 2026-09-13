"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TaskNames = exports.TaskGroupType = void 0;
var TaskGroupType;
(function (TaskGroupType) {
    TaskGroupType["RESOURCES_TASK_GROUP"] = "Resources";
    TaskGroupType["VERIFICATION_TASK_GROUP"] = "Verification";
})(TaskGroupType = exports.TaskGroupType || (exports.TaskGroupType = {}));
/** 注册的 Hvigor-ohos-plugin 任务名的统一管理类 */
var TaskNames;
(function (TaskNames) {
    class Task {
    }
    Task.UNIT_TEST_BUILD = {
        name: 'UnitTestBuild',
        description: 'Build a unit test.',
        group: 'Hook',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.PRE_BUILD = {
        name: 'PreBuild',
        description: 'Pre-build in the stage model.',
        group: 'Verification',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.COMPILE_RESOURCE = {
        name: 'CompileResource',
        description: 'Compile project resources in the stage model.',
        group: 'Resources',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.PACKAGE_HAP = {
        name: 'PackageHap',
        description: 'Build the HAP package in the stage model.',
        group: 'Package',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.FAST_PACKAGE = {
        name: 'FastPackageHap',
        description: 'Fast build the HAP package in the stage model.',
        group: 'Package',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.PACKAGE_HSP = {
        name: 'PackageHsp',
        description: 'Build the HSP package in the stage model.',
        group: 'Package',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.FAST_PACKAGE_HSP = {
        name: 'FastPackageHsp',
        description: 'Fast Build the HSP package in the stage model.',
        group: 'Package',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.BUILD_NATIVE_WITH_NINJA = {
        name: 'BuildNativeWithNinja',
        description: 'Compile CPP source with Ninja in the stage model.',
        group: 'Native',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.PACKAGE_HAR = {
        name: 'PackageHar',
        description: 'Build the HAR package in the stage model.',
        group: 'Package',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.PROCESS_LIB = {
        name: 'ProcessLibs',
        description: 'Process .so files in the stage model.',
        group: 'Resources',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.DO_NATIVE_STRIP = {
        name: 'DoNativeStrip',
        description: 'Strip .so files to decrease size.',
        group: 'Native',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    Task.CACHE_NATIVE_LIBS = {
        name: 'CacheNativeLibs',
        description: 'cache native strip .so fileInfo',
        group: 'Native',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    TaskNames.Task = Task;
    class CommonTask {
    }
    CommonTask.CLEAN = {
        name: 'clean',
        description: 'Clear the cache information.',
        group: 'Other',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    TaskNames.CommonTask = CommonTask;
    class CommonHookTask {
    }
    CommonHookTask.BUILD_PREVIEWER_RES = {
        name: 'buildPreviewerResource',
        description: 'Build the preview resources.',
        group: 'Hook',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    CommonHookTask.ASSEMBLE_APP = {
        name: 'assembleApp',
        description: 'Assemble the task for the packaged app.',
        group: 'Hook',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    CommonHookTask.ASSEMBLE_HAP = {
        name: 'assembleHap',
        description: 'Assemble the task for the packaged HAP file.',
        group: 'Hook',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    CommonHookTask.ASSEMBLE_HSP = {
        name: 'assembleHsp',
        description: 'Assemble the task for the packaged HSP file.',
        group: 'Hook',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    CommonHookTask.ASSEMBLE_HAR = {
        name: 'assembleHar',
        description: 'Assemble the task for the packaged HAR file.',
        group: 'Hook',
        sourcePluginId: 'hvigor-ohos-plugin'
    };
    TaskNames.CommonHookTask = CommonHookTask;
})(TaskNames = exports.TaskNames || (exports.TaskNames = {}));
//# sourceMappingURL=task-names.js.map