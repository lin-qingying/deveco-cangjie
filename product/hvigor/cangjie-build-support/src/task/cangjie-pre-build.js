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
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CangjiePreBuild = void 0;
const fs_1 = __importDefault(require("fs"));
const path = __importStar(require("path"));
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_task_names_1 = require("./cangjie-task-names");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const constants_1 = require("../constants/constants");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
const cangjie_logger_1 = require("../log/cangjie-logger");
const cangjie_sdk_info_1 = require("../sdk/cangjie-sdk-info");
const sdk_cangjie_component_1 = require("../sdk/sdk-cangjie-component");
const common_utils_1 = require("../utils/common-utils");
const _log = cangjie_logger_1.CangjieLogger.getLogger('cangjie-preBuild');
/**
 * preBuild Task
 *
 * @since 2022/1/10
 */
class CangjiePreBuild extends hvigor_imports_1.PreBuild {
    constructor(taskService) {
        super(taskService, cangjie_task_names_1.CangjieTaskNames.CANGJIE_PRE_BUILD);
        this.supportDevices = ['default', 'phone', 'tablet'];
        this.versionPrefixLength = 3;
        this.checkCompatibleVersions = ['6', '0', '1'];
        // cangjie ui dir
        const cangjieOption = this.targetService.getBuildOption().cangjieOptions;
        const profileFile = path.resolve(this.moduleModel.getProjectDir(), hvigor_imports_1.CommonConst.PROFILE_JSON5);
        const cangjieOptionPath = cangjieOption === null || cangjieOption === void 0 ? void 0 : cangjieOption.path;
        if (!hvigor_imports_1.InjectUtil.isOhosTest() && cangjieOptionPath !== undefined) {
            if (cangjieOptionPath === '') {
                _log.printErrorExit('CANGJIE_TOML_PATH_NOT_EXIST', [constants_1.CJPM_TOML_NAME, profileFile], [[constants_1.CJPM_TOML_NAME]]);
                return;
            }
            this.checkCjSourceDir(cangjieOptionPath, profileFile);
        }
        this.checkCangjieDeviceTypes(hvigor_imports_1.InjectUtil.isOhosTest());
        this.checkVersions();
        this.checkAbiFilters();
        this.checkDependenciesMatches();
    }
    declareInputFiles() {
        const fileSet = super.declareInputFiles();
        const moduleConfigToml = (0, cangjie_file_util_1.readModuleConfigToml)(this.targetService);
        if (fs_1.default.existsSync(moduleConfigToml)) {
            fileSet.addEntry(moduleConfigToml, { isDirectory: false });
        }
        return fileSet;
    }
    /**
     * 检查所有srcEntry字段是否以相对路径的形式配置
     * @private
     */
    checkAllSrcEntry() {
        const obj2srcEntryListMap = new Map();
        const moduleJsonObj = hvigor_imports_1.resModelLoader.getModuleJson(this.targetJsonPath);
        // module.json5->module.srcEntry
        if (moduleJsonObj.module.srcEntry) {
            obj2srcEntryListMap.set(this.MODULE_SRC_ENTRY, [moduleJsonObj.module.srcEntry]);
        }
        // module.json5->module.abilityObj.srcEntry
        this.getConfigAbilities(moduleJsonObj, obj2srcEntryListMap);
        // module.json5->module.extensionAbilities.srcEntry
        this.getExtensionAbilities(moduleJsonObj, obj2srcEntryListMap);
        // insight_intent.json->insightIntentsObj.srcEntry
        this.getConfigSrcEntry(obj2srcEntryListMap);
        this.checkSrcEntry(obj2srcEntryListMap);
        this.checkCangjieHsp();
    }
    checkSrcEntry(obj2srcEntryListMap) {
        obj2srcEntryListMap.forEach((srcEntryList, objName) => {
            if (!(srcEntryList === null || srcEntryList === void 0 ? void 0 : srcEntryList.length)) {
                return;
            }
            const onlyCangjie = (0, cangjie_file_util_1.onlyCangjieModule)(this.moduleModel.getProjectDir());
            const jsonPath = objName === this.INSIGHT_INTENT_SRC_ENTRY ? this.insightIntentJsonPath : this.targetJsonPath;
            const rootPackage = this.getCangjieRootPackage(_log);
            srcEntryList === null || srcEntryList === void 0 ? void 0 : srcEntryList.forEach(srcEntry => {
                const isInvalid = onlyCangjie ? (0, cangjie_file_util_1.validateCangjieEntry)(rootPackage, srcEntry) :
                    hvigor_imports_1.ValidateRegExp.RELATIVE_PATH_REG_EXP.test(srcEntry);
                if (!isInvalid) {
                    onlyCangjie ?
                        _log.printErrorExit('ABILITIES_SRC_ENTRY_IS_INCORRECT', [srcEntry, jsonPath]) :
                        _log.printErrorExit('MODULE_SRC_ENTRY_PACKAGE_IS_INCORRECT', [objName, jsonPath]);
                }
            });
        });
    }
    validateModuleSrcEntry(logger, moduleJsonObj) {
        const srcEntry = moduleJsonObj.module.srcEntry || moduleJsonObj.module.srcEntrance;
        if (srcEntry === undefined) {
            return;
        }
        const sourceSetModel = this.moduleModel.getSourceSetByTargetName(this.targetData.getTargetName());
        if (moduleJsonObj.module.srcEntry === undefined) {
            _log.warn(`Field "module.srcEntrance" has been deprecated. Use "module.srcEntry" instead.       
      at ${sourceSetModel.getModuleTargetRes().getJsonPath()}`);
        }
        this.checkCangjieEntry(srcEntry, sourceSetModel, _log);
    }
    checkVersions() {
        if (this.targetSdkVersion !== undefined && this.targetSdkVersion < 12) {
            _log.printErrorExit('LOW_API_VERSION_ERROR', [this.projectModel.getProfilePath()]);
        }
        if (this.compatibleApiVersion < 12) {
            _log.printErrorExit('COMPATIBLE_SDK_VERSION_ERROR', [this.projectModel.getProfilePath()]);
        }
        const component = (0, cangjie_sdk_info_1.getSdkComponent)(constants_1.CANGJIE_NAME, this.targetData.getApiMeta().compileSdkVersion.version);
        if (component === undefined) {
            return;
        }
        const sdkCangjieComponent = new sdk_cangjie_component_1.SdkCangjieComponent(component);
        const isNotCompatible = this.compileApiVersion >= 22 && !sdkCangjieComponent.isEscapeSdk &&
            this.compatibleApiVersion < 22;
        if (isNotCompatible) {
            _log.printErrorExit('COMPATIBLE_SDK_LOWER_THAN_22_VERSION_ERROR', [this.projectModel.getProfilePath()]);
        }
        const isUnSupportCompatible = this.compileApiVersion >= 22 && sdkCangjieComponent.isEscapeSdk &&
            this.compatibleApiVersion < 20;
        if (isUnSupportCompatible) {
            _log.printErrorExit('COMPATIBLE_SDK_LOWER_THAN_20_VERSION_ERROR', [this.projectModel.getProfilePath()]);
        }
    }
    checkCangjieDeviceTypes(isOhosTest) {
        var _a, _b, _c;
        const checkDeviceTypes = (_b = (_a = this.targetService.getBuildOption()) === null || _a === void 0 ? void 0 : _a.cangjieOptions) === null || _b === void 0 ? void 0 : _b.checkDeviceTypes;
        if (checkDeviceTypes === undefined || checkDeviceTypes === true) {
            const moduleJson5 = path.resolve(this.moduleModel.getProjectDir(), 'src', isOhosTest ? hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET : 'main', 'module.json5');
            if (this.moduleModel.getDeviceTypes().some(item => !this.supportDevices.includes(item))) {
                _log.printErrorExit('SUPPORT_DEVICE_TYPES_CONFIG_ERROR', [moduleJson5]);
            }
        }
        if (!(0, cangjie_file_util_1.onlyCangjieModule)(this.moduleModel.getProjectDir())) {
            return;
        }
        const hspDependencies = this.service.getHspDependencies();
        const moduleDeviceTypes = this.targetService.getTargetData().getTargetDeviceType();
        const deviceTypeDefault = 'default';
        const deviceTypePhone = 'phone';
        for (let index = 0; index < hspDependencies.length; index++) {
            const dependency = hspDependencies[index];
            const moduleJsonObj = dependency.getModuleJsonObj();
            const moduleObj = moduleJsonObj === null || moduleJsonObj === void 0 ? void 0 : moduleJsonObj.module;
            if (moduleObj === undefined) {
                continue;
            }
            const hspDeviceTypes = (_c = moduleObj.deviceTypes) !== null && _c !== void 0 ? _c : [];
            // 目前default和phone等价
            if (hspDeviceTypes.includes(deviceTypeDefault) || hspDeviceTypes.includes(deviceTypePhone)) {
                hspDeviceTypes.push(deviceTypePhone);
                hspDeviceTypes.push(deviceTypeDefault);
            }
            const diffDeviceTypes = moduleDeviceTypes.filter((deviceType) => {
                return !hspDeviceTypes.includes(deviceType);
            });
            if (diffDeviceTypes.length > 0) {
                _log.printErrorExit('CURRENT_MODULE_NOT_SUPPORT_THE_DEVICE_TYPE', [moduleObj.type, moduleObj.name, this.moduleName, diffDeviceTypes.join(', ')]);
            }
        }
    }
    checkAbiFilters() {
        var _a, _b;
        const abiFilterArr = (_b = (_a = this.targetService.getBuildOption()) === null || _a === void 0 ? void 0 : _a.cangjieOptions) === null || _b === void 0 ? void 0 : _b.abiFilters;
        if (abiFilterArr === undefined || abiFilterArr === null) {
            return;
        }
        if (!Array.isArray(abiFilterArr) || abiFilterArr.length === 0) {
            return;
        }
        const abiValues = Object.values(cangjie_cpu_abi_enum_1.AbiEnum);
        for (const abi of abiFilterArr) {
            if (!abiValues.includes(abi)) {
                _log.printErrorExit('ABI_FILTERS_NOT_SUPPORTED', [abi, hvigor_imports_1.buildOptionPath.getTargetBuildOptPath(this.moduleModel, this.targetName, 'abiFilters')], [[cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A, cangjie_cpu_abi_enum_1.AbiEnum.X86_64]]);
            }
        }
    }
    checkCjSourceDir(cangjieOptionPath, profileFile) {
        if (!cangjieOptionPath.endsWith(constants_1.CJPM_TOML_NAME)) {
            _log.printErrorExit('CANGJIE_TOML_PATH_CONFIG_ERROR', [constants_1.CJPM_TOML_NAME, profileFile], [[constants_1.CJPM_TOML_NAME]]);
        }
        let cjpmTomlPath = '';
        if (path.isAbsolute(cangjieOptionPath)) {
            cjpmTomlPath = cangjieOptionPath;
        }
        else {
            cjpmTomlPath = path.resolve(this.service.getModuleModel().getProjectDir(), cangjieOptionPath);
        }
        // cjpm config json
        if (!fs_1.default.existsSync(cjpmTomlPath)) {
            _log.printErrorExit('CANGJIE_TOML_PATH_CONFIG_ERROR', [constants_1.CJPM_TOML_NAME, profileFile], [[constants_1.CJPM_TOML_NAME]]);
        }
    }
    getCangjieRootPackage(logger) {
        if (hvigor_imports_1.InjectUtil.isOhosTest() && !this.moduleModel.isHapModule()) {
            const testTomlPath = path.resolve(this.moduleModel.getProjectDir(), 'src', hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET, 'cangjie', constants_1.CJPM_TOML_NAME);
            if (fs_1.default.existsSync(testTomlPath)) {
                return (0, cangjie_file_util_1.readPackageName)(testTomlPath, logger);
            }
        }
        return (0, cangjie_file_util_1.readModuleConfigTomlName)(this.targetService, logger);
    }
    getExtensionAbilities(moduleJsonObj, obj2srcEntryListMap) {
        const extensionAbilities = moduleJsonObj.module.extensionAbilities;
        const extensionAbilityObjSrcEntryList = [];
        if (extensionAbilities) {
            for (const orgExtensionAbilityObj of extensionAbilities) {
                if (orgExtensionAbilityObj.srcEntry) {
                    extensionAbilityObjSrcEntryList.push(orgExtensionAbilityObj.srcEntry);
                }
            }
            obj2srcEntryListMap.set(this.MODULE_EXTENSION_ABILITIES_SRC_ENTRY, extensionAbilityObjSrcEntryList);
        }
    }
    getConfigAbilities(moduleJsonObj, obj2srcEntryListMap) {
        const moduleAbilities = moduleJsonObj.module.abilities;
        const abilityObjSrcEntryList = [];
        if (moduleAbilities === null || moduleAbilities === void 0 ? void 0 : moduleAbilities.length) {
            for (const abilityItem of moduleAbilities) {
                if (abilityItem.srcEntry) {
                    abilityObjSrcEntryList.push(abilityItem.srcEntry);
                }
            }
            obj2srcEntryListMap.set(this.MODULE_ABILITIES_SRC_ENTRY, abilityObjSrcEntryList);
        }
    }
    getConfigSrcEntry(obj2srcEntryListMap) {
        const insightIntentObjSrcEntryList = [];
        if (fs_1.default.existsSync(this.insightIntentJsonPath)) {
            const insightIntentDataJson = hvigor_imports_1.JsonUtil.getJson5Obj(this.insightIntentJsonPath);
            for (const intent of insightIntentDataJson.insightIntents) {
                if (intent.srcEntry) {
                    insightIntentObjSrcEntryList.push(intent.srcEntry);
                }
            }
            obj2srcEntryListMap.set(this.INSIGHT_INTENT_SRC_ENTRY, insightIntentObjSrcEntryList);
        }
    }
    checkCangjieEntry(srcEntry, sourceSetModel, logger) {
        const srcEntryPath = path.isAbsolute(srcEntry) ? srcEntry :
            path.resolve(sourceSetModel.getSourceSetRoot(), srcEntry);
        if ((0, cangjie_file_util_1.onlyCangjieModule)(this.moduleModel.getProjectDir())) {
            const rootPackage = this.getCangjieRootPackage(logger);
            if ((0, cangjie_file_util_1.validateCangjieEntry)(rootPackage, srcEntry)) {
                return;
            }
            const targetSourceSet = sourceSetModel;
            logger.printErrorExit('MODULE_SRC_ENTRY_IS_NOT_ROOT_PACKAGE', [srcEntry, targetSourceSet.getModuleTargetRes().getJsonPath()]);
        }
        else if (!hvigor_imports_1.FileUtilOhos.fileExists(srcEntryPath)) {
            const targetSourceSet = sourceSetModel;
            logger.printErrorExit('MODULE_SRC_ENTRY_IS_NOT_FOUND', [srcEntry, targetSourceSet.getModuleTargetRes().getJsonPath()], [[], [srcEntry]]);
        }
    }
    checkCangjieHsp() {
        if (this.moduleModel.isHspModule() && (0, cangjie_file_util_1.onlyCangjieModule)(this.moduleModel.getProjectDir())) {
            _log.printErrorExit('ONLY_CANGJIE_HSP_NOT_SUPPORTED_ERROR', [this.moduleModel.getName()]);
        }
    }
    checkDependenciesMatches() {
        const component = (0, cangjie_sdk_info_1.getSdkComponent)(constants_1.CANGJIE_NAME, this.targetData.getApiMeta().compileSdkVersion.version);
        if (component === undefined) {
            return;
        }
        const cangjieComponent = new sdk_cangjie_component_1.SdkCangjieComponent(component);
        let needExit = false;
        const packageJson = this.isOhpmDependency() ? hvigor_imports_1.CommonConst.OH_PACKAGE_JSON5 : hvigor_imports_1.CommonConst.PACKAGE_JSON;
        if (cangjieComponent.isEscapeSdk) {
            needExit = this.checkEscapeDepends(packageJson);
        }
        else {
            const componentVersion = this.sdkInfo.getToolchainsComponentVersion();
            if (componentVersion === undefined) {
                return;
            }
            const componentVersionArr = componentVersion.split('.');
            if (componentVersionArr.length < this.versionPrefixLength) {
                return;
            }
            needExit = this.checkDefaultDepends(packageJson, componentVersionArr);
        }
        if (needExit) {
            _log._printAllExit();
        }
    }
    checkDefaultDepends(packageJson, componentVersionArr) {
        var _a, _b;
        let needExit = false;
        const directDependencies = this.service.getDirectDependencies();
        const ohModulePath = path.resolve(this.projectModel.getProjectDir(), hvigor_imports_1.CommonConst.OH_MODULES).normalize();
        for (const dependency of directDependencies) {
            const dependencyRootPath = dependency.getDependencyRootPath();
            const isNotRemoteCjDepend = dependency.isLocal() || dependency.isSODependency() ||
                !(0, cangjie_file_util_1.isCangjieHar)(dependencyRootPath) || !dependency.isModuleDependency() ||
                !dependencyRootPath.normalize().startsWith(ohModulePath);
            if (isNotRemoteCjDepend) {
                continue;
            }
            if (fs_1.default.existsSync(path.join(dependencyRootPath, 'libs', 'compile-info.json'))) {
                needExit = true;
                _log._buildError('The currently used default Cangjie SDK cannot depend on the dependency ' +
                    `'${dependency.getDependencyName()}' compiled by the compatible Cangjie SDK at its ${packageJson}.`).
                    _record();
            }
            const compileSdkVersion = (_b = (_a = dependency.getModuleJsonObj()) === null || _a === void 0 ? void 0 : _a.app) === null || _b === void 0 ? void 0 : _b.compileSdkVersion;
            if (compileSdkVersion === undefined) {
                continue;
            }
            const compileSdkVersionArr = compileSdkVersion.split('.');
            if (compileSdkVersionArr.length < this.versionPrefixLength) {
                continue;
            }
            if ((0, common_utils_1.compareVersionsUpTo)(compileSdkVersionArr, this.checkCompatibleVersions, this.versionPrefixLength) < 0) {
                needExit = true;
                const devecoVersion = componentVersionArr.slice(0, this.versionPrefixLength).join('.');
                _log._buildError(`The current version of DevEco Studio is ${devecoVersion}, and the dependency ` +
                    `'${dependency.getDependencyName()}' is required to be compiled with 6.0.1 or later.`).
                    _record();
            }
        }
        return needExit;
    }
    checkEscapeDepends(packageJson) {
        var _a, _b;
        let needExit = false;
        const directDependencies = this.service.getDirectDependencies();
        const ohModulePath = path.resolve(this.projectModel.getProjectDir(), hvigor_imports_1.CommonConst.OH_MODULES).normalize();
        for (const dependency of directDependencies) {
            const dependencyRootPath = dependency.getDependencyRootPath();
            const isNotRemoteCjDepend = !(0, cangjie_file_util_1.isCangjieHar)(dependencyRootPath) || dependency.isLocal() ||
                dependency.isSODependency() || !dependencyRootPath.normalize().startsWith(ohModulePath);
            if (isNotRemoteCjDepend) {
                continue;
            }
            const compileSdkVersion = (_b = (_a = dependency.getModuleJsonObj()) === null || _a === void 0 ? void 0 : _a.app) === null || _b === void 0 ? void 0 : _b.compileSdkVersion;
            if (compileSdkVersion === undefined) {
                continue;
            }
            const compileSdkVersionArr = compileSdkVersion.split('.');
            if (compileSdkVersionArr.length < this.versionPrefixLength) {
                continue;
            }
            if ((0, common_utils_1.compareVersionsUpTo)(compileSdkVersionArr, this.checkCompatibleVersions, this.versionPrefixLength) < 0) {
                continue;
            }
            if (!fs_1.default.existsSync(path.join(dependencyRootPath, 'libs', 'compile-info.json'))) {
                needExit = true;
                _log._buildError('The currently used compatible Cangjie SDK cannot depend on the dependency ' +
                    `'${dependency.getDependencyName()}' compiled by the default Cangjie SDK at its ${packageJson}.`).
                    _record();
            }
        }
        return needExit;
    }
    isOhpmDependency() {
        return this.projectModel ? this.projectModel.isOhpmProject() : this.moduleModel.isOhpmProject();
    }
}
exports.CangjiePreBuild = CangjiePreBuild;
//# sourceMappingURL=cangjie-pre-build.js.map