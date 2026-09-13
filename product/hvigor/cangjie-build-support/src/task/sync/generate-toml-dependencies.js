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
exports.DependType = exports.GenerateTomlDependencies = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const base_cangjie_task_1 = require("../base-cangjie-task");
const hvigor_imports_1 = require("../../../types/hvigor-imports");
const common_utils_1 = require("../../utils/common-utils");
const constants_1 = require("../../constants/constants");
const toml_export_1 = require("../../utils/toml/toml-export");
const cangjie_task_names_1 = require("../cangjie-task-names");
const cangjie_file_util_1 = require("../../utils/cangjie-file-util");
const cangjie_cpu_abi_enum_1 = require("../../enums/cangjie-cpu-abi-enum");
const cangjie_build_dir_const_1 = require("../../constants/cangjie-build-dir-const");
const cangjie_logger_1 = require("../../log/cangjie-logger");
const bit_update_flag_1 = require("../../enums/bit-update-flag");
/**
 * generate toml dependencies
 * No comparison is performed. The original dependency is deleted, and the new dependency is added.
 * Analyze whether it is source code dependency or SO dependency.
 * Use the existing interface of the Hvigor to obtain the local dependency and determine whether the dependency is the
 * source code folder or so+cjo.
 *
 * @since 2024/7/29
 */
class GenerateTomlDependencies extends base_cangjie_task_1.BaseCangjieTask {
    constructor(taskService) {
        super(taskService, { ...cangjie_task_names_1.CangjieTaskNames.GENERATE_TOML_DEPENDENCIES, name: `${cangjie_task_names_1.CangjieTaskNames.GENERATE_TOML_DEPENDENCIES.name}` });
        this.gtdLogger = cangjie_logger_1.CangjieLogger.getLogger(GenerateTomlDependencies.name);
        this.oldDependencies = new Map();
        this.newDependencies = new Map();
        this._isOhpmDependency = this.isOhpmDependency();
    }
    initTaskDepends() {
        this.declareDepends(hvigor_imports_1.TaskNames.Task.PRE_BUILD.name);
    }
    async doTaskAction() {
        this.analyzedDependencies();
        await this.updateSysCapApiConfigs();
    }
    /**
     * 将oh-package.json5的依赖解析成key、依赖模式（本地、har/远程）、路径[]格式
     * har/远程要识别是arm64-v8a(aarch64-linux-ohos)、x86_64(待确认)
     * 判断依赖是否仓颉：源码文件夹、so+cjo
     */
    analyzedDependencies() {
        const harDependencies = this.service.getDirectDependencies();
        for (const dependency of harDependencies) {
            const isUnNeedAnalyzed = dependency.getDependencyType() !== hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_HAR ||
                !(0, common_utils_1.checkIsValid)(dependency.getLastDependencyName()) || !dependency.isModuleDependency() ||
                this.newDependencies.has(dependency.getDependencyName());
            if (isUnNeedAnalyzed) {
                continue;
            }
            if (dependency.isByteCodeHarDependency()) {
                this.analyzedPackDepends(dependency);
            }
            else {
                this.analyzedSourceDepends(dependency);
            }
        }
        this.analyzedPackDependsDepends();
        const data = fs_1.default.readFileSync(this.cjpmTomlPath, 'utf8');
        let tomlData = {};
        const hapToml = new toml_export_1.TOML();
        try {
            tomlData = hapToml.parse(data);
        }
        catch (e) {
            const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
            this.gtdLogger.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${this.cjpmTomlPath}:${e.errorLine}:${e.errorColumn}`]);
        }
        const sourceDepends = Object.prototype.hasOwnProperty.call(tomlData, constants_1.DEPENDENCIES) ? tomlData[constants_1.DEPENDENCIES] : {};
        const targetDepends = Object.prototype.hasOwnProperty.call(tomlData, constants_1.TARGET) ? tomlData[constants_1.TARGET] : {};
        const oldDependPath = path_1.default.join(this.projectModel.getProjectDir(), (0, cangjie_file_util_1.buildLogRelatePath)(), `${this.moduleName}Dependencies.json`);
        if (fs_1.default.existsSync(oldDependPath)) {
            this.jsonToMap(fs_1.default.readFileSync(oldDependPath).toString());
        }
        const bitUpdateFlag = this.updateDepends(sourceDepends, targetDepends);
        if (bit_update_flag_1.BitUpdateFlagUtils.has(bitUpdateFlag, bit_update_flag_1.BitUpdateFlag.FIRST)) {
            tomlData[constants_1.DEPENDENCIES] = sourceDepends;
        }
        if (bit_update_flag_1.BitUpdateFlagUtils.has(bitUpdateFlag, bit_update_flag_1.BitUpdateFlag.SECOND)) {
            tomlData[constants_1.TARGET] = targetDepends;
        }
        if (bitUpdateFlag !== 0) {
            fs_1.default.writeFileSync(this.cjpmTomlPath, hapToml.stringify(tomlData));
        }
        this.writeOldDependFile();
    }
    analyzedPackDependsDepends() {
        const harDependencies = this.service.getRemoteHarDependencies();
        const dependencyMap = new Map(harDependencies.filter((dependItem) => dependItem.isByteCodeHarDependency()).
            map((dependItem) => [dependItem.getDependencyName(), dependItem]));
        for (const dependency of harDependencies) {
            if (!dependency.isByteCodeHarDependency()) {
                continue;
            }
            const dependencies = dependency.getDependencies();
            if (!(0, common_utils_1.checkIsValid)(dependencies)) {
                continue;
            }
            for (const [dependencyName, dependencyPath] of Object.entries(dependencies)) {
                if (!(0, common_utils_1.checkIsValid)(dependencyName) || !(0, common_utils_1.checkIsValid)(dependencyPath)) {
                    continue;
                }
                const childDependency = dependencyMap.get(dependencyName);
                if (childDependency === undefined) {
                    continue;
                }
                this.analyzedPackDepends(childDependency);
            }
        }
    }
    writeOldDependFile() {
        const cangjieLogPath = path_1.default.join(this.projectModel.getProjectDir(), '.idea', '.deveco', 'cangjie', 'build-logs');
        (0, cangjie_file_util_1.createDir)(cangjieLogPath);
        const bakJsonPath = path_1.default.join(cangjieLogPath, `${this.moduleName}Dependencies.json`);
        const obj = {};
        this.newDependencies.forEach((value, key) => {
            obj[key] = value;
        });
        fs_1.default.writeFileSync(bakJsonPath, JSON.stringify(obj));
    }
    addNewDepends(dependency, sourceDepends, targetDepends) {
        let updateFlag = bit_update_flag_1.BitUpdateFlag.NONE;
        if (dependency.dependType === DependType.LOCAL_SOURCE) {
            if (!Object.prototype.hasOwnProperty.call(sourceDepends, dependency.tomlName)) {
                sourceDepends[dependency.tomlName] = { path: `${dependency.localDependPaths[0]}` };
                updateFlag = bit_update_flag_1.BitUpdateFlagUtils.set(updateFlag, bit_update_flag_1.BitUpdateFlag.FIRST);
            }
        }
        else {
            const newTargetDepends = dependency.targetDepends;
            if (newTargetDepends === null || newTargetDepends === undefined || newTargetDepends.length === 0) {
                return updateFlag;
            }
            if (this.doAddNewDepends(newTargetDepends, targetDepends)) {
                updateFlag = bit_update_flag_1.BitUpdateFlagUtils.set(updateFlag, bit_update_flag_1.BitUpdateFlag.SECOND);
            }
        }
        return updateFlag;
    }
    doAddNewDepends(newTargetDepends, targetDepends) {
        let isUpdate = false;
        for (let i = 0; i < newTargetDepends.length; i++) {
            const newTargetDepend = newTargetDepends[i];
            if (!Object.prototype.hasOwnProperty.call(newTargetDepend, 'targetOs') ||
                !Object.prototype.hasOwnProperty.call(newTargetDepend, 'dependPaths')) {
                continue;
            }
            const targetOs = newTargetDepend.targetOs;
            const newDependPaths = newTargetDepend.dependPaths;
            if (newDependPaths === null || newDependPaths === undefined || newDependPaths.length === 0) {
                continue;
            }
            if (!Object.prototype.hasOwnProperty.call(targetDepends, targetOs)) {
                targetDepends[targetOs] = {};
            }
            if (!Object.prototype.hasOwnProperty.call(targetDepends[targetOs], constants_1.BIN_DEPENDENCIES)) {
                targetDepends[targetOs][constants_1.BIN_DEPENDENCIES] = {};
            }
            if (!Object.prototype.hasOwnProperty.call(targetDepends[targetOs][constants_1.BIN_DEPENDENCIES], constants_1.PATH_OPTION)) {
                targetDepends[targetOs][constants_1.BIN_DEPENDENCIES][constants_1.PATH_OPTION] = [];
            }
            const pathOptions = targetDepends[targetOs][constants_1.BIN_DEPENDENCIES][constants_1.PATH_OPTION];
            newDependPaths.filter(newDependPath => !this.hasSamePaths(pathOptions, newDependPath)).
                forEach(newDependPath => {
                pathOptions.push(newDependPath);
                isUpdate = true;
            });
        }
        return isUpdate;
    }
    removeOldDepends(dependency, sourceDepends, targetDepends) {
        let updateFlag = bit_update_flag_1.BitUpdateFlag.NONE;
        if (dependency.dependType === DependType.LOCAL_SOURCE) {
            if (Object.prototype.hasOwnProperty.call(sourceDepends, dependency.tomlName)) {
                Reflect.deleteProperty(sourceDepends, dependency.tomlName);
                updateFlag = bit_update_flag_1.BitUpdateFlagUtils.set(updateFlag, bit_update_flag_1.BitUpdateFlag.FIRST);
            }
        }
        else {
            const oldTargetDepends = dependency.targetDepends;
            if (oldTargetDepends === null || oldTargetDepends === undefined || oldTargetDepends.length === 0) {
                return updateFlag;
            }
            if (this.doRemoveOldDepends(oldTargetDepends, targetDepends)) {
                updateFlag = bit_update_flag_1.BitUpdateFlagUtils.set(updateFlag, bit_update_flag_1.BitUpdateFlag.FIRST);
            }
        }
        return updateFlag;
    }
    doRemoveOldDepends(oldTargetDepends, targetDepends) {
        let isUpdate = false;
        for (let i = 0; i < oldTargetDepends.length; i++) {
            const oldTargetDepend = oldTargetDepends[i];
            if (!Object.prototype.hasOwnProperty.call(targetDepends, oldTargetDepend.targetOs) ||
                !Object.prototype.hasOwnProperty.call(targetDepends[oldTargetDepend.targetOs], constants_1.BIN_DEPENDENCIES) ||
                !Object.prototype.hasOwnProperty.call(targetDepends[oldTargetDepend.targetOs][constants_1.BIN_DEPENDENCIES], constants_1.PATH_OPTION)) {
                continue;
            }
            const pathOptions = targetDepends[oldTargetDepend.targetOs][constants_1.BIN_DEPENDENCIES][constants_1.PATH_OPTION];
            if (!Array.isArray(pathOptions) || !Object.prototype.hasOwnProperty.call(oldTargetDepend, 'dependPaths')) {
                continue;
            }
            for (const oldDependPath of oldTargetDepend.dependPaths) {
                if (this.removeSamePaths(pathOptions, oldDependPath)) {
                    isUpdate = true;
                }
            }
        }
        return isUpdate;
    }
    analyzedPackDepends(dependency) {
        const dependencyName = dependency.getDependencyName();
        const dependencyRootPath = dependency.getDependencyRootPath();
        if (!fs_1.default.existsSync(dependencyRootPath)) {
            return;
        }
        const libDir = path_1.default.resolve(dependencyRootPath, 'libs');
        if (!fs_1.default.existsSync(libDir)) {
            return;
        }
        const files = fs_1.default.readdirSync(libDir);
        const targetDepends = [];
        for (const file of files) {
            const harDependPaths = new Set();
            if (!(0, cangjie_cpu_abi_enum_1.isValueInAbiEnum)(file, cangjie_cpu_abi_enum_1.AbiEnum)) {
                continue;
            }
            this.collectPathOptions(path_1.default.resolve(libDir, file, cangjie_build_dir_const_1.CjBuildDirConst.BIN_LIBS), path_1.default.join('libs', file, cangjie_build_dir_const_1.CjBuildDirConst.BIN_LIBS), harDependPaths);
            if (harDependPaths.size === 0) {
                continue;
            }
            const dependPaths = Array.from(harDependPaths, itemPath => (0, common_utils_1.formatForwardSlashPath)(path_1.default.join(`$\{${(0, common_utils_1.dependToPlaceHolder)(dependencyName)}}`, itemPath)));
            targetDepends.push({
                targetOs: (0, cangjie_cpu_abi_enum_1.getTargetByAbi)(file),
                dependPaths: dependPaths,
            });
        }
        const newDependency = {
            name: dependencyName,
            tomlName: '',
            version: '',
            dependType: DependType.HAR_PACK,
            localDependPaths: [],
            targetDepends: targetDepends,
        };
        this.newDependencies.set(dependencyName, newDependency);
    }
    analyzedSourceDepends(dependency) {
        const dependencyName = dependency.getDependencyName();
        const dependencyRootPath = dependency.getDependencyRootPath();
        if (!(0, cangjie_file_util_1.hasCangjieModule)(dependencyRootPath)) {
            return;
        }
        let srcPath = '';
        let harTomlPath = path_1.default.resolve(dependencyRootPath, srcPath, constants_1.CJPM_TOML_NAME);
        if (!fs_1.default.existsSync(harTomlPath)) {
            srcPath = (0, cangjie_file_util_1.cangjieSrcRelatePath)();
            harTomlPath = path_1.default.resolve(dependencyRootPath, srcPath, constants_1.CJPM_TOML_NAME);
            if (!fs_1.default.existsSync(harTomlPath)) {
                return;
            }
        }
        const data = fs_1.default.readFileSync(harTomlPath, 'utf8');
        let tomlData = {};
        try {
            tomlData = new toml_export_1.TOML().parse(data);
        }
        catch (e) {
            const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
            this.gtdLogger.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${harTomlPath}:${e.errorLine}:${e.errorColumn}`]);
        }
        const sourceDependPath = path_1.default.join(`$\{${(0, common_utils_1.dependToPlaceHolder)(dependencyName)}}`, srcPath);
        const newDependency = {
            name: dependencyName,
            tomlName: tomlData[constants_1.PACKAGE][constants_1.NAME],
            version: tomlData[constants_1.PACKAGE][constants_1.VERSION],
            dependType: DependType.LOCAL_SOURCE,
            localDependPaths: [(0, common_utils_1.formatForwardSlashPath)(sourceDependPath)],
            targetDepends: [],
        };
        this.newDependencies.set(dependencyName, newDependency);
    }
    collectPathOptions(dirPath, relativePath, cjoPathSet) {
        if (!fs_1.default.existsSync(dirPath) || !fs_1.default.statSync(dirPath).isDirectory()) {
            return;
        }
        const files = fs_1.default.readdirSync(dirPath);
        let hasCjo = false;
        let hasSo = false;
        for (const file of files) {
            const curPath = path_1.default.resolve(dirPath, file);
            if (fs_1.default.lstatSync(curPath).isDirectory()) {
                this.collectPathOptions(curPath, path_1.default.join(relativePath, file), cjoPathSet);
            }
            else if (file.endsWith('.cjo')) {
                hasCjo = true;
            }
            else if (file.endsWith('.so')) {
                hasSo = true;
            }
            else {
                // do nothing
            }
        }
        if (hasCjo && hasSo) {
            cjoPathSet.add(relativePath);
        }
    }
    jsonToMap(jsonStr) {
        const obj = JSON.parse(jsonStr);
        if (typeof obj !== 'object' || obj === null) {
            return;
        }
        Object.keys(obj).forEach((key) => {
            const objElement = obj[key];
            this.oldDependencies.set(key, objElement === undefined ? {} : objElement);
        });
    }
    isOhpmDependency() {
        return this.projectModel ? this.projectModel.isOhpmProject() : this.moduleModel.isOhpmProject();
    }
    removeSamePaths(pathOptions, removePath) {
        let isUpdate = false;
        for (let index = pathOptions.length - 1; index >= 0; index--) {
            if (this.areSamePath(pathOptions[index], removePath)) {
                pathOptions.splice(index, 1);
                isUpdate = true;
            }
        }
        return isUpdate;
    }
    hasSamePaths(pathOptions, srcPath) {
        for (const pathOption of pathOptions) {
            if (this.areSamePath(pathOption, srcPath)) {
                return true;
            }
        }
        return false;
    }
    areSamePath(path1, path2) {
        const normalizedPath1 = path_1.default.normalize(path1);
        const normalizedPath2 = path_1.default.normalize(path2);
        const absolutePath1 = path_1.default.resolve(normalizedPath1);
        const absolutePath2 = path_1.default.resolve(normalizedPath2);
        return absolutePath1 === absolutePath2;
    }
    /**
     * 在工程sync的时候，在.idea/.deveco/cangjie目录下生成syscap_api_config.json文件，
     * 编译时透传给cjc，用于对APILevel和Syscap检查
     */
    async updateSysCapApiConfigs() {
        const sdkVersion = this.targetData.getApiMeta().compileSdkVersion;
        const components = [hvigor_imports_1.SdkComponentType.ETS];
        let hmsDeviceApi = '';
        let ohosDeviceApi = '';
        if (this.sdkInfo.isOhos) {
            ohosDeviceApi = await this.getOhosDeviceApi(sdkVersion, components);
        }
        else {
            const hosSdkComponents = await hvigor_imports_1.HmosSdkLoader.getInstance().getHmsSdkComponents(sdkVersion, components);
            const hmsEtsSdk = hosSdkComponents.get(hvigor_imports_1.SdkComponentType.ETS);
            const hmsEtsDir = hmsEtsSdk === null || hmsEtsSdk === void 0 ? void 0 : hmsEtsSdk.getLocation();
            if (hmsEtsDir === undefined) {
                return;
            }
            hmsDeviceApi = path_1.default.join(hmsEtsDir, 'api', 'device-define');
            const ohosSdkComponents = await hvigor_imports_1.HmosSdkLoader.getInstance().getHmosSdkComponents(sdkVersion, components);
            const ohosEtsSdk = ohosSdkComponents.get(hvigor_imports_1.SdkComponentType.ETS);
            const ohosEtsDir = ohosEtsSdk === null || ohosEtsSdk === void 0 ? void 0 : ohosEtsSdk.getLocation();
            if (ohosEtsDir === undefined) {
                return;
            }
            ohosDeviceApi = path_1.default.join(ohosEtsDir, 'api', 'device-define');
        }
        this.initCangjieSdk();
        if (this.sdkCangjieComponent === undefined) {
            return;
        }
        const modules = this.moduleModel.getAllModules();
        const apiJsonPath = path_1.default.join(this.projectModel.getProjectDir(), (0, cangjie_file_util_1.syscapApiConfigPath)());
        const data = new Map();
        const modulesMap = new Map();
        modules.forEach(module => {
            const moduleMap = new Map();
            const deviceSysCapMap = new Map();
            const deviceTypes = module.getDeviceTypes();
            deviceTypes.forEach(async (deviceType) => {
                const deviceSysCap = this.getDeviceSysCap(hmsDeviceApi, ohosDeviceApi, deviceType);
                deviceSysCapMap.set(deviceType, deviceSysCap);
            });
            const deviceSysCapObj = Object.fromEntries(deviceSysCapMap);
            moduleMap.set('deviceSysCap', deviceSysCapObj);
            const moduleObj = Object.fromEntries(moduleMap);
            modulesMap.set(module.getName(), moduleObj);
            const moduleDir = module.getProjectDir();
            const ohosTestCangjieDir = path_1.default.resolve(moduleDir, 'src', hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET, 'cangjie');
            const ohosTestTomlPath = path_1.default.resolve(ohosTestCangjieDir, constants_1.CJPM_TOML_NAME);
            const ohosTestPackageName = (0, cangjie_file_util_1.readPackageName)(ohosTestTomlPath, this.gtdLogger).replace(/^ohos_app_cangjie_/, '');
            if (ohosTestPackageName !== '') {
                modulesMap.set(ohosTestPackageName, moduleObj);
            }
            const localTestCangjieDir = path_1.default.resolve(moduleDir, 'src', 'test', 'cangjie');
            const localTestTomlPath = path_1.default.resolve(localTestCangjieDir, constants_1.CJPM_TOML_NAME);
            const localTestPackageName = (0, cangjie_file_util_1.readPackageName)(localTestTomlPath, this.gtdLogger).replace(/^ohos_app_cangjie_/, '');
            if (localTestPackageName !== '') {
                modulesMap.set(localTestPackageName, moduleObj);
            }
        });
        const modulesObj = Object.fromEntries(modulesMap);
        data.set('Modules', modulesObj);
        data.set('apiLevel', this.targetData.getApiMeta().compatibleSdkVersion.fullVersion);
        const dataObj = Object.fromEntries(data);
        (0, cangjie_file_util_1.createDir)(path_1.default.dirname(apiJsonPath));
        fs_1.default.writeFileSync(apiJsonPath, JSON.stringify(dataObj, null, 2));
    }
    async getOhosDeviceApi(sdkVersion, components) {
        const sdkComponents = await hvigor_imports_1.OhosSdkLoader.getInstance().getOhosSdkComponents(sdkVersion, components);
        let ohosEtsSdk;
        for (const [key, value] of sdkComponents) {
            if (key.getPath() === hvigor_imports_1.SdkComponentType.ETS && key.getFullApiVersion().getMajor() === sdkVersion.version) {
                ohosEtsSdk = value;
                break;
            }
        }
        const ohosEtsDir = ohosEtsSdk === null || ohosEtsSdk === void 0 ? void 0 : ohosEtsSdk.getLocation();
        return ohosEtsDir === undefined ? '' : path_1.default.join(ohosEtsDir, 'api', 'device-define');
    }
    getDeviceSysCap(hmsDeviceApi, ohosDeviceApi, deviceName) {
        const deviceSysCap = [];
        if (fs_1.default.existsSync(hmsDeviceApi)) {
            const hmsEntries = fs_1.default.readdirSync(hmsDeviceApi, { withFileTypes: true });
            hmsEntries.forEach(file => {
                if (!file.isDirectory() && file.name.includes(deviceName)) {
                    deviceSysCap.push(path_1.default.join(hmsDeviceApi, file.name));
                }
            });
        }
        if (fs_1.default.existsSync(ohosDeviceApi)) {
            const ohosEntries = fs_1.default.readdirSync(ohosDeviceApi, { withFileTypes: true });
            ohosEntries.forEach(file => {
                if (!file.isDirectory() && file.name.includes(deviceName)) {
                    deviceSysCap.push(path_1.default.join(ohosDeviceApi, file.name));
                }
            });
        }
        return deviceSysCap;
    }
    updateDepends(sourceDepends, targetDepends) {
        let updateFlag = bit_update_flag_1.BitUpdateFlag.NONE;
        for (const [moduleName, oldDependency] of this.oldDependencies) {
            const newDependency = this.newDependencies.get(moduleName);
            if (newDependency === undefined) {
                updateFlag |= this.removeOldDepends(oldDependency, sourceDepends, targetDepends);
            }
            else {
                if (oldDependency.tomlName !== newDependency.tomlName || oldDependency.dependType !==
                    newDependency.dependType) {
                    updateFlag |= this.removeOldDepends(oldDependency, sourceDepends, targetDepends);
                    updateFlag |= this.addNewDepends(newDependency, sourceDepends, targetDepends);
                }
                else if (oldDependency.dependType === DependType.LOCAL_SOURCE) {
                    updateFlag |= this.updateLocalDepends(oldDependency, newDependency, sourceDepends, targetDepends);
                }
                else if (oldDependency.dependType === DependType.HAR_PACK) {
                    updateFlag |= this.updateTargetDepends(oldDependency, newDependency, sourceDepends, targetDepends);
                }
                else {
                    // do nothing
                }
            }
        }
        for (const [moduleName, newDependency] of this.newDependencies) {
            if (!this.oldDependencies.has(moduleName)) {
                updateFlag |= this.addNewDepends(newDependency, sourceDepends, targetDepends);
            }
        }
        return updateFlag;
    }
    updateLocalDepends(oldDependency, newDependency, sourceDepends, targetDepends) {
        var _a, _b;
        let updateFlag = bit_update_flag_1.BitUpdateFlag.NONE;
        const oldDependPaths = (_a = oldDependency.localDependPaths) !== null && _a !== void 0 ? _a : [];
        const newDependPaths = (_b = newDependency.localDependPaths) !== null && _b !== void 0 ? _b : [];
        if (!this.isSameArr(oldDependPaths, newDependPaths)) {
            updateFlag |= this.removeOldDepends(oldDependency, sourceDepends, targetDepends);
            updateFlag |= this.addNewDepends(newDependency, sourceDepends, targetDepends);
        }
        return updateFlag;
    }
    updateTargetDepends(oldDependency, newDependency, sourceDepends, targetDepends) {
        var _a, _b;
        let updateFlag = bit_update_flag_1.BitUpdateFlag.NONE;
        const oldTargetDependMap = new Map(((_a = oldDependency.targetDepends) !== null && _a !== void 0 ? _a : []).map(td => { var _a; return [td.targetOs, (_a = td.dependPaths) !== null && _a !== void 0 ? _a : []]; }));
        const newTargetDependMap = new Map(((_b = newDependency.targetDepends) !== null && _b !== void 0 ? _b : []).map(td => { var _a; return [td.targetOs, (_a = td.dependPaths) !== null && _a !== void 0 ? _a : []]; }));
        if (oldTargetDependMap.size === newTargetDependMap.size) {
            for (const [targetOs, oldTargetDependPaths] of oldTargetDependMap) {
                const newTargetDependPaths = newTargetDependMap.get(targetOs);
                if (newTargetDependPaths === undefined) {
                    updateFlag |= this.removeOldDepends(oldDependency, sourceDepends, targetDepends);
                    updateFlag |= this.addNewDepends(newDependency, sourceDepends, targetDepends);
                    break;
                }
                if (!this.isSameArr(oldTargetDependPaths, newTargetDependPaths)) {
                    updateFlag |= this.removeOldDepends(oldDependency, sourceDepends, targetDepends);
                    updateFlag |= this.addNewDepends(newDependency, sourceDepends, targetDepends);
                    break;
                }
            }
        }
        else {
            updateFlag |= this.removeOldDepends(oldDependency, sourceDepends, targetDepends);
            updateFlag |= this.addNewDepends(newDependency, sourceDepends, targetDepends);
        }
        return updateFlag;
    }
    isSameArr(subDependPaths, dependPaths) {
        return subDependPaths.length === dependPaths.length &&
            subDependPaths.every(dependPath => dependPaths.includes(dependPath));
    }
}
exports.GenerateTomlDependencies = GenerateTomlDependencies;
var DependType;
(function (DependType) {
    DependType["LOCAL_SOURCE"] = "local_source";
    DependType["HAR_PACK"] = "har_pack";
})(DependType = exports.DependType || (exports.DependType = {}));
//# sourceMappingURL=generate-toml-dependencies.js.map