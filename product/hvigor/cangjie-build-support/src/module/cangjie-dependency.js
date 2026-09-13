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
Object.defineProperty(exports, "__esModule", { value: true });
exports.CangjieDependency = void 0;
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const hvigor_imports_1 = require("../../types/hvigor-imports");
const constants_1 = require("../constants/constants");
const common_utils_1 = require("../utils/common-utils");
const toml_export_1 = require("../utils/toml/toml-export");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
const cangjie_build_dir_const_1 = require("../constants/cangjie-build-dir-const");
const cangjie_logger_1 = require("../log/cangjie-logger");
/**
 * cangjie dependent dynamic library collection
 *
 * @since 2024/1/6
 */
class CangjieDependency {
    constructor(abi, dependsEnv, targetTaskService) {
        this._log = cangjie_logger_1.CangjieLogger.getLogger(CangjieDependency.name);
        this.includedModules = [];
        this.existed = [];
        this._srcFilterHarPaths = [];
        this._binFilterHarPaths = [];
        this._packageName = '';
        this.dependsEnv = {};
        this.dependenciesMap = new Map();
        this.demandPackages = [];
        this.abi = abi;
        this.dependsEnv = dependsEnv;
        this.targetTaskService = targetTaskService;
        this.demandPackages = this.initDemandSrcPackages();
    }
    set binFilterHarPaths(value) {
        this._binFilterHarPaths = value;
    }
    set srcFilterHarPaths(value) {
        this._srcFilterHarPaths = value;
    }
    set packageName(value) {
        this._packageName = value;
    }
    getTargetRequires(moduleData, workspacePath, excludeFiles) {
        const targetPlatform = (0, cangjie_cpu_abi_enum_1.getTargetByAbi)(this.abi);
        if (!Object.prototype.hasOwnProperty.call(moduleData, constants_1.TARGET) ||
            !Object.prototype.hasOwnProperty.call(moduleData[constants_1.TARGET], targetPlatform)) {
            return;
        }
        if (Object.prototype.hasOwnProperty.call(moduleData[constants_1.TARGET][targetPlatform], constants_1.BIN_DEPENDENCIES)) {
            this.getRequires(moduleData[constants_1.TARGET][targetPlatform][constants_1.BIN_DEPENDENCIES], excludeFiles, workspacePath, moduleData);
        }
        this.getDependencies(moduleData[constants_1.TARGET][targetPlatform], workspacePath, excludeFiles);
    }
    getPackageRequires(moduleData, workspacePath, excludeFiles) {
        if (!Object.prototype.hasOwnProperty.call(moduleData, constants_1.PACKAGE_REQUIRES)) {
            return;
        }
        this.getRequires(moduleData[constants_1.PACKAGE_REQUIRES], excludeFiles, workspacePath, moduleData);
    }
    getForeignCRequires(moduleData, workspacePath) {
        if (!Object.prototype.hasOwnProperty.call(moduleData, constants_1.FFI) ||
            !Object.prototype.hasOwnProperty.call(moduleData[constants_1.FFI], constants_1.C)) {
            return;
        }
        const foreignRequires = moduleData[constants_1.FFI][constants_1.C];
        for (const requireItem in foreignRequires) {
            if (!Object.prototype.hasOwnProperty.call(foreignRequires, requireItem)) {
                continue;
            }
            const foreignRequireObj = foreignRequires[requireItem];
            if (!Object.prototype.hasOwnProperty.call(foreignRequireObj, constants_1.PATH)) {
                continue;
            }
            let pathModule = foreignRequireObj[constants_1.PATH];
            const normalizePath = path.normalize(pathModule);
            if (!path.isAbsolute(normalizePath)) {
                pathModule = path.join(workspacePath, normalizePath);
            }
            pathModule = path.normalize(pathModule);
            if (pathModule.toString().length === 0) {
                continue;
            }
            const libPath = path.join(pathModule, `lib${requireItem}.so`);
            if (fs.existsSync(libPath)) {
                this.addDependencies(path.join(moduleData[constants_1.PACKAGE][constants_1.NAME], constants_1.FFI), libPath);
            }
        }
    }
    getDependencies(moduleData, workspacePath, excludeFiles) {
        if (!Object.prototype.hasOwnProperty.call(moduleData, constants_1.DEPENDENCIES)) {
            return;
        }
        for (const requireItem in moduleData[constants_1.DEPENDENCIES]) {
            if (!Object.prototype.hasOwnProperty.call(moduleData[constants_1.DEPENDENCIES], requireItem)) {
                continue;
            }
            const requireItems = moduleData[constants_1.DEPENDENCIES][requireItem];
            if (Object.prototype.hasOwnProperty.call(requireItems, constants_1.PATH)) {
                let pathModule = requireItems[constants_1.PATH];
                pathModule = path.normalize(pathModule);
                if (!path.isAbsolute(pathModule)) {
                    pathModule = path.normalize(path.join(workspacePath, pathModule));
                }
                this.doFindAllDependencies(pathModule, excludeFiles);
            }
            else if (Object.prototype.hasOwnProperty.call(requireItems, constants_1.GIT)) {
                const pathModule = this.getPathByLockFile(workspacePath, requireItem);
                if ((0, common_utils_1.checkIsValid)(pathModule)) {
                    this.doFindAllDependencies(path.normalize(pathModule), excludeFiles);
                }
            }
            else {
                const repoVersion = requireItems[requireItem];
                const cjpmConfigPath = (0, common_utils_1.getCjpmConfigPath)('repository');
                const pathModule = path.join(cjpmConfigPath, `${requireItem}-${repoVersion}`);
                if ((0, common_utils_1.checkIsValid)(pathModule)) {
                    this.doFindAllDependencies(path.normalize(pathModule), excludeFiles);
                }
            }
        }
    }
    doFindAllDependencies(workspacePathUriParam, excludeFiles) {
        const workspacePathUri = path.normalize(workspacePathUriParam);
        if (!fs.existsSync(workspacePathUri)) {
            this._log.printErrorExit('TOML_DEPENDENCIES_PATH_NOT_EXIST', [workspacePathUri]);
        }
        if (this.existed.includes(workspacePathUri) || this._srcFilterHarPaths.includes(workspacePathUri)) {
            return;
        }
        this.existed.push(workspacePathUri);
        const tomlPath = path.join(workspacePathUri, constants_1.CJPM_TOML_NAME);
        if (!fs.existsSync(tomlPath)) {
            return;
        }
        const data = fs.readFileSync(tomlPath, 'utf8');
        let tomlData = {};
        try {
            const formatData = (0, common_utils_1.replaceWithEnv)(data, this.dependsEnv);
            tomlData = new toml_export_1.TOML().parse(formatData);
        }
        catch (e) {
            const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
            this._log.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${tomlPath}:${e.errorLine}:${e.errorColumn}`]);
        }
        this.includedModules.push(tomlData[constants_1.PACKAGE][constants_1.NAME]);
        this.getDependencies(tomlData, workspacePathUri, excludeFiles);
        if (!this._binFilterHarPaths.includes(workspacePathUri)) {
            this.getPackageRequires(tomlData, workspacePathUri, excludeFiles);
            this.getTargetRequires(tomlData, workspacePathUri, excludeFiles);
            this.getForeignCRequires(tomlData, workspacePathUri);
        }
    }
    getPathByLockFile(workspacePath, moduleName) {
        const cjpmConfigPath = (0, common_utils_1.getCjpmConfigPath)('git');
        const cjpmLockPath = path.join(workspacePath, 'cjpm.lock');
        try {
            fs.accessSync(cjpmLockPath, fs.constants.R_OK);
        }
        catch (err) {
            this._log.warn(`The ${cjpmLockPath} file does not exist.`);
            return '';
        }
        const data = (0, common_utils_1.replaceWithEnv)(fs.readFileSync(cjpmLockPath, 'utf8'), this.dependsEnv);
        let moduleLockData = {};
        try {
            moduleLockData = new toml_export_1.TOML().parse(data);
        }
        catch (e) {
            const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
            this._log.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${cjpmLockPath}:${e.errorLine}:${e.errorColumn}`]);
        }
        if (Object.prototype.hasOwnProperty.call(moduleLockData, constants_1.REQUIRES) &&
            Object.prototype.hasOwnProperty.call(moduleLockData[constants_1.REQUIRES], moduleName) &&
            (0, common_utils_1.checkIsValid)(moduleLockData[constants_1.REQUIRES][moduleName][constants_1.GIT_COMMIT_ID])) {
            return path.join(cjpmConfigPath, moduleName, moduleLockData[constants_1.REQUIRES][moduleName][constants_1.GIT_COMMIT_ID]);
        }
        return '';
    }
    async doCopyCompileLibs(folderPath, parentFolder, isFilter, destPath, isHar) {
        if (!(0, common_utils_1.checkIsValid)(folderPath) || !fs.existsSync(folderPath)) {
            return;
        }
        const files = fs.readdirSync(folderPath);
        for (const file of files) {
            const filePath = path.join(folderPath, file);
            const isDirectory = fs.statSync(filePath).isDirectory();
            if (isDirectory) {
                const isUnNeedCopy = (isFilter && !this.includedModules.includes(file)) || file === '.cached' ||
                    this.demandPackages.includes(file);
                if (isUnNeedCopy) {
                    continue;
                }
                await this.doCopyCompileLibs(filePath, path.join(parentFolder, file), false, destPath, isHar);
                continue;
            }
            const isNeedCopyHarSo = isHar && (file.endsWith('.so') || file.endsWith('.cjo'));
            if (isNeedCopyHarSo) {
                const fileDir = path.join(destPath, cangjie_build_dir_const_1.CjBuildDirConst.BIN_LIBS, parentFolder);
                await (0, cangjie_file_util_1.linkFile)(filePath, path.join(fileDir, file));
                continue;
            }
            if (file.endsWith('.so')) {
                await (0, cangjie_file_util_1.linkFile)(filePath, path.join(destPath, file));
            }
        }
    }
    async doCopyDependencies(buildOutputDir, isHarModule) {
        for (const [srcFile, files] of this.dependenciesMap) {
            (0, cangjie_file_util_1.createDir)(buildOutputDir);
            for (const file of files) {
                await this.copyLibFiles(file, buildOutputDir, path.basename(srcFile), isHarModule);
            }
        }
    }
    async doCopyMacroCjoForBinHar(folderPath, destPath) {
        if (!(0, common_utils_1.checkIsValid)(folderPath) || !fs.existsSync(folderPath)) {
            return;
        }
        const macroCjos = (0, cangjie_file_util_1.walkSyncWithFilter)(folderPath, '.cjo', this.demandPackages);
        await (0, cangjie_file_util_1.copySpecifiedFiles)(macroCjos, folderPath, destPath);
    }
    async copyLibFiles(file, buildOutputDir, dirName, isHarModule) {
        const fileName = path.basename(file);
        if (fs.statSync(file).isDirectory()) {
            const childFiles = fs.readdirSync(file);
            const soFilterLibs = childFiles.filter((childFile) => childFile.endsWith('.so'));
            for (const childFile1 of soFilterLibs) {
                await (0, cangjie_file_util_1.linkFile)(path.join(file, childFile1), path.join(buildOutputDir, path.basename(childFile1)));
            }
        }
        else {
            if (file.endsWith('.so')) {
                await (0, cangjie_file_util_1.linkFile)(file, path.join(buildOutputDir, fileName));
            }
            else if (isHarModule) {
                const fileDir = path.join(buildOutputDir, dirName);
                await (0, cangjie_file_util_1.linkFile)(file, path.join(fileDir, fileName));
            }
            else {
                // do nothing
            }
        }
    }
    addDependencies(key, value) {
        var _a;
        if (this.dependenciesMap.has(key)) {
            (_a = this.dependenciesMap.get(key)) === null || _a === void 0 ? void 0 : _a.push(value);
        }
        else {
            const libs = [];
            libs.push(value);
            this.dependenciesMap.set(key, libs);
        }
    }
    getRequires(packageRequires, excludeFiles, workspacePath, moduleData) {
        this.getPathOptions(packageRequires, excludeFiles, workspacePath, moduleData);
        this.getPackageOptions(packageRequires, workspacePath, moduleData);
    }
    getPackageOptions(packageRequires, workspacePath, moduleData) {
        if (Object.prototype.hasOwnProperty.call(packageRequires, constants_1.PACKAGE_OPTION)) {
            const packageOptions = packageRequires[constants_1.PACKAGE_OPTION];
            for (const requireItem in packageOptions) {
                if (!Object.prototype.hasOwnProperty.call(packageOptions, requireItem)) {
                    continue;
                }
                let packageOption = packageOptions[requireItem];
                const normalizePath = path.normalize(packageOption);
                if (!path.isAbsolute(normalizePath)) {
                    packageOption = path.join(workspacePath, normalizePath);
                }
                packageOption = path.normalize(packageOption);
                if (packageOption.toString().length === 0) {
                    continue;
                }
                const libPath = path.join(path.dirname(packageOption), `lib${requireItem}.so`);
                if (fs.existsSync(libPath)) {
                    this.addDependencies(path.join(moduleData[constants_1.PACKAGE][constants_1.NAME], constants_1.PATH_OPTION), libPath);
                    this.addDependencies(path.join(moduleData[constants_1.PACKAGE][constants_1.NAME], constants_1.PATH_OPTION, requireItem), packageOption);
                }
            }
        }
    }
    getPathOptions(packageRequires, excludeFiles, workspacePath, moduleData) {
        if (Object.prototype.hasOwnProperty.call(packageRequires, constants_1.PATH_OPTION)) {
            const pathOptions = packageRequires[constants_1.PATH_OPTION];
            for (let i = 0; i < pathOptions.length; i++) {
                let pathOption = pathOptions[i];
                if (this._binFilterHarPaths.includes(path.normalize(pathOption)) ||
                    excludeFiles.some(excludeFile => path.resolve(pathOption).startsWith(path.resolve(excludeFile)))) {
                    continue;
                }
                const normalizePath = path.normalize(pathOption);
                if (!path.isAbsolute(normalizePath)) {
                    pathOption = path.join(workspacePath, normalizePath);
                }
                if (pathOption[pathOption.length - 1] === path.sep) {
                    pathOption = pathOption.substring(0, pathOption.length - 1);
                }
                pathOption = path.normalize(pathOption);
                if (constants_1.DEMAND_BIN_PACKAGES.some(excludeFile => pathOption.endsWith(path.normalize(`/${excludeFile}`)))) {
                    continue;
                }
                if (fs.existsSync(pathOption)) {
                    this.addDependencies(path.join(moduleData[constants_1.PACKAGE][constants_1.NAME], constants_1.PATH_OPTION), pathOption);
                }
            }
        }
    }
    initDemandSrcPackages() {
        const rootTomlNames = new Set([this.packageName]);
        if (hvigor_imports_1.InjectUtil.isOhosTest()) {
            const moduleConfigTomlName = (0, cangjie_file_util_1.readModuleConfigTomlName)(this.targetTaskService, this._log);
            if ((0, common_utils_1.checkIsValid)(moduleConfigTomlName)) {
                rootTomlNames.add(moduleConfigTomlName);
            }
        }
        return (0, common_utils_1.getDemandSrcPackages)(rootTomlNames);
    }
}
exports.CangjieDependency = CangjieDependency;
//# sourceMappingURL=cangjie-dependency.js.map