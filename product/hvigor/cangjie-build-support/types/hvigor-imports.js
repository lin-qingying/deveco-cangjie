"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.hvigorOrToolChainsChanged = exports.HarTargetUtil = exports.CmakeUtil = exports.OhpmPackageResolver = exports.NpmPackageResolver = exports.resModelLoader = exports.ValidatorStore = exports.JsonUtil = exports.InjectUtil = exports.FileUtilOhos = exports.OhosLogger = exports.OhosHapTask = exports.PreBuild = exports.TargetTaskCreator = exports.GlobalTaskCreator = exports.TaskCreatorManager = exports.AbstractModuleHookTask = exports.HmosSdkLoader = exports.OhosSdkLoader = exports.buildOptionManager = exports.ProjectBuildProfile = exports.CoreModuleModelImpl = exports.BuildProfileSchemaFileConst = exports.VersionConst = exports.buildOptionPath = exports.ModulePathInfoIml = exports.AbstractHarModulePlugin = exports.AbstractHapModulePlugin = exports.PluginFactory = exports.hvigorProcess = exports.instanceOf = exports.LogCombineType = exports.TaskNames = exports.TaskGroupType = exports.SdkComponentType = exports.DependencyType = exports.ApiType = exports.ModuleType = exports.ValidateRegExp = exports.DefaultTargetConst = exports.CommonConst = exports.BuildArtifactConst = exports.BuildDirConst = exports.formatTimeToNumPair = exports.HVIGOR_PROCESS_EVENT_ID = exports.HvigorBuildConst = exports.formatTime = exports.isLinux = exports.isMac = exports.isWindows = void 0;
/**
 * 工程内 @ohos/hvigor 与 @ohos/hvigor-ohos-plugin 的唯一导入入口。
 */
var system_util_1 = require("../src/utils/system-util");
Object.defineProperty(exports, "isWindows", { enumerable: true, get: function () { return system_util_1.isWindows; } });
Object.defineProperty(exports, "isMac", { enumerable: true, get: function () { return system_util_1.isMac; } });
Object.defineProperty(exports, "isLinux", { enumerable: true, get: function () { return system_util_1.isLinux; } });
var time_util_1 = require("../src/utils/time-util");
Object.defineProperty(exports, "formatTime", { enumerable: true, get: function () { return time_util_1.formatTime; } });
var build_const_1 = require("../src/constants/build-const");
Object.defineProperty(exports, "HvigorBuildConst", { enumerable: true, get: function () { return build_const_1.HvigorBuildConst; } });
var event_id_options_1 = require("../src/constants/event-id-options");
Object.defineProperty(exports, "HVIGOR_PROCESS_EVENT_ID", { enumerable: true, get: function () { return event_id_options_1.HVIGOR_PROCESS_EVENT_ID; } });
var time_util_2 = require("../src/utils/time-util");
Object.defineProperty(exports, "formatTimeToNumPair", { enumerable: true, get: function () { return time_util_2.formatTimeToNumPair; } });
var build_directory_const_1 = require("../src/constants/build-directory-const");
Object.defineProperty(exports, "BuildDirConst", { enumerable: true, get: function () { return build_directory_const_1.BuildDirConst; } });
Object.defineProperty(exports, "BuildArtifactConst", { enumerable: true, get: function () { return build_directory_const_1.BuildArtifactConst; } });
var common_const_1 = require("../src/constants/common-const");
Object.defineProperty(exports, "CommonConst", { enumerable: true, get: function () { return common_const_1.CommonConst; } });
Object.defineProperty(exports, "DefaultTargetConst", { enumerable: true, get: function () { return common_const_1.DefaultTargetConst; } });
Object.defineProperty(exports, "ValidateRegExp", { enumerable: true, get: function () { return common_const_1.ValidateRegExp; } });
var module_type_enum_1 = require("../src/enums/module-type-enum");
Object.defineProperty(exports, "ModuleType", { enumerable: true, get: function () { return module_type_enum_1.ModuleType; } });
var hap_extra_info_1 = require("../src/enums/hap-extra-info");
Object.defineProperty(exports, "ApiType", { enumerable: true, get: function () { return hap_extra_info_1.ApiType; } });
var dependency_interface_1 = require("../src/enums/dependency-interface");
Object.defineProperty(exports, "DependencyType", { enumerable: true, get: function () { return dependency_interface_1.DependencyType; } });
var sdk_component_type_1 = require("../src/enums/sdk-component-type");
Object.defineProperty(exports, "SdkComponentType", { enumerable: true, get: function () { return sdk_component_type_1.SdkComponentType; } });
var task_names_1 = require("../src/constants/task-names");
Object.defineProperty(exports, "TaskGroupType", { enumerable: true, get: function () { return task_names_1.TaskGroupType; } });
Object.defineProperty(exports, "TaskNames", { enumerable: true, get: function () { return task_names_1.TaskNames; } });
var log_combine_type_1 = require("../src/enums/log-combine-type");
Object.defineProperty(exports, "LogCombineType", { enumerable: true, get: function () { return log_combine_type_1.LogCombineType; } });
// ===== 来自 @ohos/hvigor(浅路径,经 shim 解析)=====
__exportStar(require("@ohos/hvigor"), exports);
var class_identify_util_1 = require("@ohos/hvigor/src/base/util/class-identify-util");
Object.defineProperty(exports, "instanceOf", { enumerable: true, get: function () { return class_identify_util_1.instanceOf; } });
var hvigor_process_1 = require("@ohos/hvigor/src/base/internal/lifecycle/hvigor-process");
Object.defineProperty(exports, "hvigorProcess", { enumerable: true, get: function () { return hvigor_process_1.hvigorProcess; } });
// ===== 来自 @ohos/hvigor-ohos-plugin/src/...(深路径)=====
var plugin_factory_1 = require("@ohos/hvigor-ohos-plugin/src/plugin/factory/plugin-factory");
Object.defineProperty(exports, "PluginFactory", { enumerable: true, get: function () { return plugin_factory_1.PluginFactory; } });
var abstract_hap_module_plugin_1 = require("@ohos/hvigor-ohos-plugin/src/plugin/common/abstract-hap-module-plugin");
Object.defineProperty(exports, "AbstractHapModulePlugin", { enumerable: true, get: function () { return abstract_hap_module_plugin_1.AbstractHapModulePlugin; } });
var abstract_har_module_plugin_1 = require("@ohos/hvigor-ohos-plugin/src/plugin/common/abstract-har-module-plugin");
Object.defineProperty(exports, "AbstractHarModulePlugin", { enumerable: true, get: function () { return abstract_har_module_plugin_1.AbstractHarModulePlugin; } });
var module_path_info_iml_1 = require("@ohos/hvigor-ohos-plugin/src/common/iml/module-path-info-iml");
Object.defineProperty(exports, "ModulePathInfoIml", { enumerable: true, get: function () { return module_path_info_iml_1.ModulePathInfoIml; } });
var build_option_path_info_1 = require("@ohos/hvigor-ohos-plugin/src/common/build-option-path-info");
Object.defineProperty(exports, "buildOptionPath", { enumerable: true, get: function () { return build_option_path_info_1.buildOptionPath; } });
var version_const_1 = require("@ohos/hvigor-ohos-plugin/src/const/version-const");
Object.defineProperty(exports, "VersionConst", { enumerable: true, get: function () { return version_const_1.VersionConst; } });
var common_const_2 = require("@ohos/hvigor-ohos-plugin/src/const/common-const");
Object.defineProperty(exports, "BuildProfileSchemaFileConst", { enumerable: true, get: function () { return common_const_2.BuildProfileSchemaFileConst; } });
var core_module_model_impl_1 = require("@ohos/hvigor-ohos-plugin/src/model/module/core-module-model-impl");
Object.defineProperty(exports, "CoreModuleModelImpl", { enumerable: true, get: function () { return core_module_model_impl_1.CoreModuleModelImpl; } });
var project_build_profile_1 = require("@ohos/hvigor-ohos-plugin/src/options/build/project-build-profile");
Object.defineProperty(exports, "ProjectBuildProfile", { enumerable: true, get: function () { return project_build_profile_1.ProjectBuildProfile; } });
var build_mode_manager_1 = require("@ohos/hvigor-ohos-plugin/src/project/build-option/build-mode-manager");
Object.defineProperty(exports, "buildOptionManager", { enumerable: true, get: function () { return build_mode_manager_1.buildOptionManager; } });
var ohos_sdk_loader_1 = require("@ohos/hvigor-ohos-plugin/src/sdk/ohos-sdk-loader");
Object.defineProperty(exports, "OhosSdkLoader", { enumerable: true, get: function () { return ohos_sdk_loader_1.OhosSdkLoader; } });
var hmos_sdk_loader_1 = require("@ohos/hvigor-ohos-plugin/src/sdk/hmos-sdk-loader");
Object.defineProperty(exports, "HmosSdkLoader", { enumerable: true, get: function () { return hmos_sdk_loader_1.HmosSdkLoader; } });
var abstract_module_hook_task_1 = require("@ohos/hvigor-ohos-plugin/src/tasks/hook/abstract-module-hook-task");
Object.defineProperty(exports, "AbstractModuleHookTask", { enumerable: true, get: function () { return abstract_module_hook_task_1.AbstractModuleHookTask; } });
var task_creator_1 = require("@ohos/hvigor-ohos-plugin/src/tasks/task-creator");
Object.defineProperty(exports, "TaskCreatorManager", { enumerable: true, get: function () { return task_creator_1.TaskCreatorManager; } });
Object.defineProperty(exports, "GlobalTaskCreator", { enumerable: true, get: function () { return task_creator_1.GlobalTaskCreator; } });
Object.defineProperty(exports, "TargetTaskCreator", { enumerable: true, get: function () { return task_creator_1.TargetTaskCreator; } });
var pre_build_1 = require("@ohos/hvigor-ohos-plugin/src/tasks/pre-build");
Object.defineProperty(exports, "PreBuild", { enumerable: true, get: function () { return pre_build_1.PreBuild; } });
var ohos_hap_task_1 = require("@ohos/hvigor-ohos-plugin/src/tasks/task/ohos-hap-task");
Object.defineProperty(exports, "OhosHapTask", { enumerable: true, get: function () { return ohos_hap_task_1.OhosHapTask; } });
var ohos_logger_1 = require("@ohos/hvigor-ohos-plugin/src/utils/log/ohos-logger");
Object.defineProperty(exports, "OhosLogger", { enumerable: true, get: function () { return ohos_logger_1.OhosLogger; } });
var file_util_1 = require("@ohos/hvigor-ohos-plugin/src/utils/file-util");
Object.defineProperty(exports, "FileUtilOhos", { enumerable: true, get: function () { return file_util_1.FileUtil; } });
var inject_util_1 = require("@ohos/hvigor-ohos-plugin/src/utils/inject-util");
Object.defineProperty(exports, "InjectUtil", { enumerable: true, get: function () { return inject_util_1.InjectUtil; } });
var json_util_1 = require("@ohos/hvigor-ohos-plugin/src/utils/json-util");
Object.defineProperty(exports, "JsonUtil", { enumerable: true, get: function () { return json_util_1.JsonUtil; } });
var validator_store_1 = require("@ohos/hvigor-ohos-plugin/src/utils/validate/validator-store");
Object.defineProperty(exports, "ValidatorStore", { enumerable: true, get: function () { return validator_store_1.ValidatorStore; } });
var res_model_loader_1 = require("@ohos/hvigor-ohos-plugin/src/utils/loader/file/res-model-loader");
Object.defineProperty(exports, "resModelLoader", { enumerable: true, get: function () { return res_model_loader_1.resModelLoader; } });
var npm_package_resolver_1 = require("@ohos/hvigor-ohos-plugin/src/utils/resolver/npm-package-resolver");
Object.defineProperty(exports, "NpmPackageResolver", { enumerable: true, get: function () { return npm_package_resolver_1.NpmPackageResolver; } });
var ohpm_package_resolver_1 = require("@ohos/hvigor-ohos-plugin/src/utils/resolver/ohpm-package-resolver");
Object.defineProperty(exports, "OhpmPackageResolver", { enumerable: true, get: function () { return ohpm_package_resolver_1.OhpmPackageResolver; } });
var cmake_util_1 = require("@ohos/hvigor-ohos-plugin/src/utils/cmake/cmake-util");
Object.defineProperty(exports, "CmakeUtil", { enumerable: true, get: function () { return cmake_util_1.CmakeUtil; } });
var har_target_util_1 = require("@ohos/hvigor-ohos-plugin/src/utils/har-target-util");
Object.defineProperty(exports, "HarTargetUtil", { enumerable: true, get: function () { return har_target_util_1.HarTargetUtil; } });
var meta_util_1 = require("@ohos/hvigor-ohos-plugin/src/utils/meta-util");
Object.defineProperty(exports, "hvigorOrToolChainsChanged", { enumerable: true, get: function () { return meta_util_1.hvigorOrToolChainsChanged; } });
//# sourceMappingURL=hvigor-imports.js.map