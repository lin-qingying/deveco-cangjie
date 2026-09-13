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
exports.getCppDepends = exports.UnitTestCompileCangjieCA = exports.GenerateApiDependenciesCA = exports.AddApiDependenciesCA = exports.BeforeProcessLibsCA = exports.GenerateTomlDependenciesCA = exports.CompileCangjieForIdlCA = exports.GenerateCangjieInteropApiCA = exports.SyncCangjieResourceCA = exports.MoveCangjieLibsCA = exports.AfterCompileCangjieCA = exports.ProcessCangjieLibsCA = exports.CompileCangjieCA = exports.PreviewGenerateCangjieResourceCA = exports.GenerateCangjieResourceCA = exports.CangjiePreBuildCA = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_task_names_1 = require("./cangjie-task-names");
const generate_cangjie_resource_1 = require("./generate-cangjie-resource");
const compile_cangjie_1 = require("./compile-cangjie");
const sync_cangjie_resource_1 = require("./sync-cangjie-resource");
const after_compile_cangjie_1 = require("./after-compile-cangjie");
const preview_generate_cangjie_resource_1 = require("./preview-generate-cangjie-resource");
const process_cangjie_libs_1 = require("./process-cangjie-libs");
const cangjie_pre_build_1 = require("./cangjie-pre-build");
const common_utils_1 = require("../utils/common-utils");
const generate_cangjie_interop_api_1 = require("./generate-cangjie-interop-api");
const compile_cangjie_for_idl_1 = require("./compile-cangjie-for-idl");
const generate_toml_dependencies_1 = require("./sync/generate-toml-dependencies");
const fs_1 = __importDefault(require("fs"));
const constants_1 = require("../constants/constants");
const path_1 = __importDefault(require("path"));
const before_process_libs_1 = require("./before-process-libs");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const move_cangjie_libs_1 = require("./move-cangjie-libs");
const cangjie_logger_1 = require("../log/cangjie-logger");
const add_api_dependencies_1 = require("./systemapi/add-api-dependencies");
const generate_api_dependencies_1 = require("./systemapi/generate-api-dependencies");
const unit_test_compile_cangjie_1 = require("./unitTest/unit-test-compile-cangjie");
var CommonTask = hvigor_imports_1.TaskNames.CommonTask;
const logger = cangjie_logger_1.CangjieLogger.getLogger('cangjie-task-initialzers');
class CangjiePreBuildCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.provider = () => new cangjie_pre_build_1.CangjiePreBuild(this.targetService);
        this.declareDepends = () => (0, hvigor_imports_1.hvigorOrToolChainsChanged)(this.targetService.getSdkInfo()) ?
            [CommonTask.CLEAN.name] : [];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.CANGJIE_PRE_BUILD;
        this.afterConfigure = () => {
            this.depends = this.declareDepends().map(depend => `${this.node.getName()}:${depend}`);
        };
    }
}
exports.CangjiePreBuildCA = CangjiePreBuildCA;
class GenerateCangjieResourceCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [hvigor_imports_1.PreBuild.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.GENERATE_CJ_RESOURCE;
        this.provider = () => new generate_cangjie_resource_1.GenerateCangjieResource(this.targetService);
    }
}
exports.GenerateCangjieResourceCA = GenerateCangjieResourceCA;
class PreviewGenerateCangjieResourceCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [hvigor_imports_1.PreBuild.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.PREVIEW_GENERATE_CJ_RESOURCE;
        this.provider = () => new preview_generate_cangjie_resource_1.PreviewGenerateCangjieResource(this.targetService);
    }
}
exports.PreviewGenerateCangjieResourceCA = PreviewGenerateCangjieResourceCA;
class CompileCangjieCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => {
            const depends = [generate_cangjie_resource_1.GenerateCangjieResource.name, hvigor_imports_1.TaskNames.Task.COMPILE_RESOURCE.name];
            getModuleDependencies(this.targetService, cangjie_task_names_1.CangjieTaskNames.COMPILE_CJ_NODE.name, depends);
            if (getCppDepends(this.targetService).length > 0) {
                depends.push(before_process_libs_1.BeforeProcessLibs.name);
            }
            return depends;
        };
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.COMPILE_CJ_NODE;
        this.provider = () => new compile_cangjie_1.CompileCangjie(this.targetService);
    }
}
exports.CompileCangjieCA = CompileCangjieCA;
class ProcessCangjieLibsCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [compile_cangjie_1.CompileCangjie.name, hvigor_imports_1.TaskNames.Task.PROCESS_LIB.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.PROCESS_CJ_LIBS;
        this.provider = () => new process_cangjie_libs_1.ProcessCangjieLibs(this.targetService);
    }
}
exports.ProcessCangjieLibsCA = ProcessCangjieLibsCA;
class AfterCompileCangjieCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [hvigor_imports_1.TaskNames.Task.DO_NATIVE_STRIP.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.AFTER_COMPILE_CANGJIE;
        this.provider = () => new after_compile_cangjie_1.AfterCompileCangjie(this.targetService);
    }
}
exports.AfterCompileCangjieCA = AfterCompileCangjieCA;
class MoveCangjieLibsCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [hvigor_imports_1.TaskNames.Task.PROCESS_LIB.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.MOVE_CANGJIE_LIBS;
        this.provider = () => new move_cangjie_libs_1.MoveCangjieLibs(this.targetService);
    }
}
exports.MoveCangjieLibsCA = MoveCangjieLibsCA;
class SyncCangjieResourceCA extends hvigor_imports_1.GlobalTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [generate_cangjie_resource_1.GenerateCangjieResource.name, generate_toml_dependencies_1.GenerateTomlDependencies.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.SYNC_CJ_RESOURCE;
        this.provider = () => new sync_cangjie_resource_1.SyncCangjieResource(this.service);
    }
}
exports.SyncCangjieResourceCA = SyncCangjieResourceCA;
class GenerateCangjieInteropApiCA extends hvigor_imports_1.GlobalTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [compile_cangjie_for_idl_1.CompileCangjieForIdl.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.GENERATE_CANGJIE_INTEROP_API;
        this.provider = () => new generate_cangjie_interop_api_1.GenerateCangjieInteropApi(this.service);
    }
}
exports.GenerateCangjieInteropApiCA = GenerateCangjieInteropApiCA;
class CompileCangjieForIdlCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => {
            const depends = [generate_cangjie_resource_1.GenerateCangjieResource.name, hvigor_imports_1.TaskNames.Task.COMPILE_RESOURCE.name];
            getModuleDependencies(this.targetService, cangjie_task_names_1.CangjieTaskNames.COMPILE_CANGJIE_FOR_IDL.name, depends);
            if (getCppDepends(this.targetService).length > 0) {
                depends.push(before_process_libs_1.BeforeProcessLibs.name);
            }
            return depends;
        };
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.COMPILE_CANGJIE_FOR_IDL;
        this.provider = () => new compile_cangjie_for_idl_1.CompileCangjieForIdl(this.targetService);
    }
}
exports.CompileCangjieForIdlCA = CompileCangjieForIdlCA;
class GenerateTomlDependenciesCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [hvigor_imports_1.PreBuild.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.GENERATE_TOML_DEPENDENCIES;
        this.provider = () => new generate_toml_dependencies_1.GenerateTomlDependencies(this.targetService);
    }
}
exports.GenerateTomlDependenciesCA = GenerateTomlDependenciesCA;
class BeforeProcessLibsCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [hvigor_imports_1.TaskNames.Task.BUILD_NATIVE_WITH_NINJA.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.BEFORE_PROCESS_LIBS;
        this.provider = () => new before_process_libs_1.BeforeProcessLibs(this.targetService);
    }
}
exports.BeforeProcessLibsCA = BeforeProcessLibsCA;
class AddApiDependenciesCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.ADD_API_DEPENDENCIES;
        this.provider = () => new add_api_dependencies_1.AddApiDependencies(this.targetService);
    }
}
exports.AddApiDependenciesCA = AddApiDependenciesCA;
class GenerateApiDependenciesCA extends hvigor_imports_1.GlobalTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [add_api_dependencies_1.AddApiDependencies.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.GENERATE_API_DEPENDENCIES;
        this.provider = () => new generate_api_dependencies_1.GenerateApiDependencies(this.service);
    }
}
exports.GenerateApiDependenciesCA = GenerateApiDependenciesCA;
class UnitTestCompileCangjieCA extends hvigor_imports_1.TargetTaskCreator {
    constructor() {
        super(...arguments);
        this.declareDepends = () => [hvigor_imports_1.TaskNames.Task.COMPILE_RESOURCE.name];
        this.declareTaskDetail = () => cangjie_task_names_1.CangjieTaskNames.UNIT_TEST_COMPILE_CJ_NODE;
        this.provider = () => new unit_test_compile_cangjie_1.UnitTestCompileCangjie(this.targetService);
    }
}
exports.UnitTestCompileCangjieCA = UnitTestCompileCangjieCA;
function getModuleDependencies(targetService, taskName, depends) {
    const moduleService = targetService.getModuleService();
    const projectModel = moduleService.getProjectModel();
    const depHarTargets = hvigor_imports_1.HarTargetUtil.calDepHarTargets(targetService);
    depHarTargets.forEach((targetName, harName) => {
        var _a, _b, _c;
        const targetTaskService = (_b = (_a = projectModel.getTarget(harName, targetName)) !== null && _a !== void 0 ? _a : projectModel.getTarget(harName, hvigor_imports_1.DefaultTargetConst.DEFAULT_TARGET)) !== null && _b !== void 0 ? _b : projectModel.getTarget(harName);
        if ((0, common_utils_1.checkIsValid)((_c = targetTaskService === null || targetTaskService === void 0 ? void 0 : targetTaskService.getBuildOption().cangjieOptions) === null || _c === void 0 ? void 0 : _c.path)) {
            depends.push(`${harName}:${targetName}@${taskName}`);
        }
    });
}
function getCppDepends(targetService) {
    var _a;
    const moduleModel = targetService.getModuleService().getModuleModel();
    const targetData = targetService.getTargetData();
    const buildOption = targetService.getBuildOption();
    const depends = [];
    if (moduleModel.getApiType() !== hvigor_imports_1.ApiType.STAGE ||
        !hvigor_imports_1.CmakeUtil.nativeTaskCondition(moduleModel, targetData, buildOption.externalNativeOptions)) {
        return depends;
    }
    const targetName = targetData.getTargetName();
    let tomlPath = (_a = buildOption.cangjieOptions) === null || _a === void 0 ? void 0 : _a.path;
    if (targetName === hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET || tomlPath === undefined) {
        return depends;
    }
    if (!path_1.default.isAbsolute(tomlPath)) {
        tomlPath = path_1.default.resolve(moduleModel.getProjectDir(), tomlPath);
    }
    if (!fs_1.default.existsSync(tomlPath)) {
        return depends;
    }
    const tomlData = (0, cangjie_file_util_1.readTomlContent)(tomlPath, logger);
    if (!Object.prototype.hasOwnProperty.call(tomlData, constants_1.FFI) || !Object.prototype.hasOwnProperty.call(tomlData[constants_1.FFI], constants_1.C)) {
        return depends;
    }
    const foreignRequires = tomlData[constants_1.FFI][constants_1.C];
    if (foreignRequires === undefined || Object.keys(foreignRequires).length <= 0) {
        return depends;
    }
    getFfiLibRequires(moduleModel.getProjectDir(), foreignRequires, tomlPath, depends);
    return depends;
}
exports.getCppDepends = getCppDepends;
function getFfiLibRequires(moduleDir, foreignRequires, tomlPath, depends) {
    const defaultLibPath = path_1.default.join(moduleDir, 'libs');
    Object.keys(foreignRequires).forEach((libFileName) => {
        let libFilePath = foreignRequires[libFileName][constants_1.PATH];
        if (!(0, common_utils_1.checkIsValid)(libFilePath) || tomlPath === undefined) {
            return;
        }
        if (!path_1.default.isAbsolute(libFilePath)) {
            libFilePath = path_1.default.resolve(path_1.default.dirname(tomlPath), libFilePath);
        }
        if (!libFilePath.startsWith(defaultLibPath)) {
            return;
        }
        depends.push(path_1.default.join(libFilePath, `lib${libFileName}.so`));
    });
}
//# sourceMappingURL=cangjie-task-initializer.js.map