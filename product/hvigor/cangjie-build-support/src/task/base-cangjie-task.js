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
exports.BaseCangjieTask = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const common_utils_1 = require("../utils/common-utils");
const path_1 = __importDefault(require("path"));
const constants_1 = require("../constants/constants");
const fs_1 = __importDefault(require("fs"));
const cangjie_sdk_info_1 = require("../sdk/cangjie-sdk-info");
const sdk_cangjie_component_1 = require("../sdk/sdk-cangjie-component");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const cangjie_logger_1 = require("../log/cangjie-logger");
const compile_app_type_enum_1 = require("../enums/compile-app-type-enum");
const cangjie_module_options_1 = require("../module/cangjie-module-options");
const compile_node_graph_match_1 = require("../utils/compile-node-graph-match");
/**
 * cangjie task base class
 *
 * @since 2024/1/6
 */
class BaseCangjieTask extends hvigor_imports_1.OhosHapTask {
    constructor(targetService, taskDetails) {
        var _a;
        super(targetService, taskDetails);
        this.cjSource = '';
        this.cjpmTomlPath = '';
        this.abiFilters = [];
        this.customCjpmArguments = [];
        this.baseLogger = cangjie_logger_1.CangjieLogger.getLogger(BaseCangjieTask.name);
        this.cangjieOption = (_a = this.targetService.getBuildOption()) === null || _a === void 0 ? void 0 : _a.cangjieOptions;
        this.cjModuleOptions = new cangjie_module_options_1.CangjieModuleOptions(this.cangjieOption);
        this.abiFilters = this.cjModuleOptions.abiFilters;
        this.customCjpmArguments = this.cjModuleOptions.arguments;
        // cangjie ui dir
        const moduleDir = this.moduleModel.getProjectDir();
        const ohosTestCangjieDir = path_1.default.resolve(moduleDir, 'src', hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET, 'cangjie');
        const ohosTestTomlPath = path_1.default.resolve(ohosTestCangjieDir, constants_1.CJPM_TOML_NAME);
        const localTestCangjieDir = path_1.default.resolve(moduleDir, 'src', 'test', 'cangjie');
        const localTestTomlPath = path_1.default.resolve(localTestCangjieDir, constants_1.CJPM_TOML_NAME);
        const unNeedCompile = ((!(0, common_utils_1.checkIsValid)(this.cangjieOption) ||
            !Object.prototype.hasOwnProperty.call(this.cangjieOption, 'path'))) &&
            (hvigor_imports_1.InjectUtil.isOhosTest() && (!fs_1.default.existsSync(ohosTestCangjieDir) || !fs_1.default.existsSync(ohosTestTomlPath))) &&
            (hvigor_imports_1.InjectUtil.isLocalTest() && (!fs_1.default.existsSync(localTestCangjieDir) || !fs_1.default.existsSync(localTestTomlPath)));
        if (unNeedCompile) {
            return;
        }
        this.initCangjieTomlPath(moduleDir, localTestCangjieDir, localTestTomlPath, ohosTestCangjieDir, ohosTestTomlPath);
    }
    taskShouldDo() {
        return this.moduleModel !== undefined && this.moduleModel.getApiType() === hvigor_imports_1.ApiType.STAGE &&
            (0, common_utils_1.checkIsValid)(this.cjpmTomlPath);
    }
    /**
     * Initializing the Cangjie SDK Path
     * @protected
     */
    initCangjieSdk() {
        const component = (0, cangjie_sdk_info_1.getSdkComponent)(constants_1.CANGJIE_NAME, this.targetData.getApiMeta().compileSdkVersion.version);
        if (component !== undefined) {
            this.sdkCangjieComponent = new sdk_cangjie_component_1.SdkCangjieComponent(component);
        }
    }
    async processCjos(srcPath, destPath) {
        if (!fs_1.default.existsSync(srcPath)) {
            return;
        }
        const regex = /^.*\.cjo\d*$/;
        const paths = (0, cangjie_file_util_1.matchFiles)(srcPath, regex);
        for (const cjoFile of paths) {
            const filePath = path_1.default.resolve(destPath, path_1.default.basename(path_1.default.dirname(cjoFile)));
            await (0, cangjie_file_util_1.linkFile)(cjoFile, path_1.default.resolve(filePath, path_1.default.basename(cjoFile)));
        }
    }
    initCjSourceDir(cangjieOptionPath) {
        if (!cangjieOptionPath.endsWith(constants_1.CJPM_TOML_NAME)) {
            return;
        }
        if (path_1.default.isAbsolute(cangjieOptionPath)) {
            this.cjSource = path_1.default.dirname(cangjieOptionPath);
            this.cjpmTomlPath = cangjieOptionPath;
        }
        else {
            const tomlPath = path_1.default.resolve(this.service.getModuleModel().getProjectDir(), cangjieOptionPath);
            this.cjSource = path_1.default.dirname(tomlPath);
            this.cjpmTomlPath = tomlPath;
        }
    }
    async copyUnitTests(ohosLibPath, destPath, unitTestPackageName) {
        if (!hvigor_imports_1.InjectUtil.isOhosTest() || ohosLibPath === undefined || !fs_1.default.existsSync(ohosLibPath)) {
            return;
        }
        const libFiles = fs_1.default.readdirSync(ohosLibPath);
        for (const file of libFiles) {
            const isUnNeedCopy = !file.startsWith(unitTestPackageName) || file.endsWith('.cj') || file.endsWith('.cjo') ||
                file.endsWith('.bchir2') || file.endsWith('.flag');
            if (isUnNeedCopy) {
                continue;
            }
            const destFile = path_1.default.resolve(destPath, file);
            await (0, cangjie_file_util_1.linkFile)(path_1.default.resolve(ohosLibPath, file), destFile);
        }
    }
    getAppJson5Path() {
        return path_1.default.join(this.projectModel.getProjectDir(), hvigor_imports_1.CommonConst.APP_SCOPE, hvigor_imports_1.CommonConst.APP_CONFIG);
    }
    getCompileAppType() {
        const compileSdkVersion = this.targetData.getApiMeta().compileSdkVersion.version;
        if (compileSdkVersion <= 21) {
            return compile_app_type_enum_1.CompileAppTypeEnum.COMPILE_SDK_VER_LTE_21;
        }
        const compatibleSdkVersion = this.targetData.getApiMeta().compatibleSdkVersion.version;
        if (compatibleSdkVersion < 23) {
            return compile_app_type_enum_1.CompileAppTypeEnum.COMPATIBLE_SDK_VER_LT_23;
        }
        return compile_app_type_enum_1.CompileAppTypeEnum.COMPATIBLE_SDK_VER_EQ_22;
    }
    isCjLocalTest() {
        return hvigor_imports_1.InjectUtil.isLocalTest() && hvigor_imports_1.hvigorCore.getExtraConfig().get('isCangjie') === 'true';
    }
    needCallCjpmBuild() {
        const closeSmartCjAppBuild = process.env.SMART_CJ_APP_BUILD === 'false';
        const openSmartCjHapBuild = process.env.SMART_CJ_HAP_BUILD === 'true';
        const compileNodeGraphMatch = compile_node_graph_match_1.CompileNodeGraphMatch.getInstance();
        if (compileNodeGraphMatch.mode === 'project') {
            if (closeSmartCjAppBuild) {
                return true;
            }
        }
        else {
            if (!openSmartCjHapBuild) {
                return true;
            }
        }
        const moduleTomlNameMap = compileNodeGraphMatch.moduleTomlNameMap;
        const moduleName = this.moduleModel.getName();
        const tomlName = moduleTomlNameMap.get(moduleName);
        if (tomlName === undefined) {
            return true;
        }
        const ancestorNodes = compileNodeGraphMatch.collectParentModuleTargets(tomlName);
        if (ancestorNodes.size === 0) {
            return true;
        }
        const tomlTreeMap = compileNodeGraphMatch.tomlTreeMap;
        const rootTomlNameSet = compileNodeGraphMatch.roots;
        if (!tomlTreeMap.has(tomlName) || rootTomlNameSet.has(tomlName)) {
            return true;
        }
        const startPackageTasks = compileNodeGraphMatch.startPackageTasks;
        if (startPackageTasks.size === 0) {
            return true;
        }
        const currentTask = `${moduleName}:${this.targetName}@CompileCangjie`;
        for (const startTask of startPackageTasks) {
            const hasPathToNode = compileNodeGraphMatch.hasPathToNode(startTask, currentTask, ancestorNodes);
            if (!hasPathToNode) {
                return true;
            }
        }
        return false;
    }
    initCangjieTomlPath(moduleDir, localTestCangjieDir, localTestTomlPath, ohosTestCangjieDir, ohosTestTomlPath) {
        var _a;
        const cangjieOptionPath = (_a = this.cangjieOption) === null || _a === void 0 ? void 0 : _a.path;
        const isTargetOhosTest = this.targetName === hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET;
        const isBuildTest = hvigor_imports_1.InjectUtil.isOhosTest() && ((isTargetOhosTest && (0, cangjie_file_util_1.hasEtsModule)(moduleDir)) ||
            (0, cangjie_file_util_1.onlyCangjieModule)(moduleDir));
        if (hvigor_imports_1.InjectUtil.isLocalTest()) {
            this.cjSource = fs_1.default.existsSync(localTestCangjieDir) ? localTestCangjieDir : '';
            this.cjpmTomlPath = fs_1.default.existsSync(localTestTomlPath) ? localTestTomlPath : '';
        }
        else if (isBuildTest) {
            this.cjSource = fs_1.default.existsSync(ohosTestCangjieDir) ? ohosTestCangjieDir : '';
            this.cjpmTomlPath = fs_1.default.existsSync(ohosTestTomlPath) ? ohosTestTomlPath : '';
        }
        else {
            // do nothing
        }
        if (!(0, common_utils_1.checkIsValid)(this.cjpmTomlPath)) {
            if (cangjieOptionPath === undefined || cangjieOptionPath === null || cangjieOptionPath === '') {
                return;
            }
            this.initCjSourceDir(cangjieOptionPath);
        }
    }
}
exports.BaseCangjieTask = BaseCangjieTask;
//# sourceMappingURL=base-cangjie-task.js.map