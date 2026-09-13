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
exports.CangjieHapDependency = void 0;
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const hvigor_imports_1 = require("../../types/hvigor-imports");
const constants_1 = require("../constants/constants");
const common_utils_1 = require("../utils/common-utils");
const toml_export_1 = require("../utils/toml/toml-export");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
/**
 * cangjie dependent dynamic library collection
 *
 * @since 2024/1/6
 */
class CangjieHapDependency {
    constructor(abi, dependsEnv) {
        this._log = hvigor_imports_1.OhosLogger.getLogger(CangjieHapDependency.name);
        this.includedModules = [];
        this.existed = [];
        this.dependenciesMap = new Map();
        this.dependsEnv = {};
        this.abi = abi;
        this.dependsEnv = dependsEnv;
    }
    getTargetRequires(moduleTomlData, workspacePath, excludeFiles) {
        const targetPlatform = (0, cangjie_cpu_abi_enum_1.getTargetByAbi)(this.abi);
        if (!Object.prototype.hasOwnProperty.call(moduleTomlData, constants_1.TARGET) ||
            !Object.prototype.hasOwnProperty.call(moduleTomlData[constants_1.TARGET], targetPlatform)) {
            return;
        }
        if (Object.prototype.hasOwnProperty.call(moduleTomlData[constants_1.TARGET][targetPlatform], constants_1.BIN_DEPENDENCIES)) {
            this.getRequires(moduleTomlData[constants_1.TARGET][targetPlatform][constants_1.BIN_DEPENDENCIES], excludeFiles, workspacePath, moduleTomlData);
        }
        this.getDependencies(moduleTomlData[constants_1.TARGET][targetPlatform], workspacePath, excludeFiles);
    }
    getPackageRequires(moduleData, workspacePath, excludeFiles) {
        if (!Object.prototype.hasOwnProperty.call(moduleData, constants_1.PACKAGE_REQUIRES)) {
            return;
        }
        this.getRequires(moduleData[constants_1.PACKAGE_REQUIRES], excludeFiles, workspacePath, moduleData);
    }
    getForeignCRequires(moduleTomlData, workspacePath) {
        if (!Object.prototype.hasOwnProperty.call(moduleTomlData, constants_1.FFI) ||
            !Object.prototype.hasOwnProperty.call(moduleTomlData[constants_1.FFI], constants_1.C)) {
            return;
        }
        const fficRequires = moduleTomlData[constants_1.FFI][constants_1.C];
        for (const requireItem in fficRequires) {
            if (!Object.prototype.hasOwnProperty.call(fficRequires, requireItem)) {
                continue;
            }
            const fficRequireObj = fficRequires[requireItem];
            if (!Object.prototype.hasOwnProperty.call(fficRequireObj, constants_1.PATH)) {
                continue;
            }
            let fficPath = fficRequireObj[constants_1.PATH];
            const normalizePath = path.normalize(fficPath);
            if (!path.isAbsolute(normalizePath)) {
                fficPath = path.join(workspacePath, normalizePath);
            }
            fficPath = path.normalize(fficPath);
            if (fficPath.toString().length === 0) {
                continue;
            }
            const libPath = path.join(fficPath, `lib${requireItem}.so`);
            if (fs.existsSync(libPath)) {
                this.addDependencies(path.join(moduleTomlData[constants_1.PACKAGE][constants_1.NAME], constants_1.FFI), libPath);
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
            this.includedModules.push(requireItem);
            const dependsItems = moduleData[constants_1.DEPENDENCIES][requireItem];
            if (Object.prototype.hasOwnProperty.call(dependsItems, constants_1.PATH)) {
                let pathModule = dependsItems[constants_1.PATH];
                pathModule = path.normalize(pathModule);
                if (!path.isAbsolute(pathModule)) {
                    pathModule = path.normalize(path.join(workspacePath, pathModule));
                }
                this.doFindAllDependencies(pathModule, excludeFiles);
            }
            else if (Object.prototype.hasOwnProperty.call(dependsItems, constants_1.GIT)) {
                const pathModule = this.getPathByLockFile(workspacePath, requireItem);
                if ((0, common_utils_1.checkIsValid)(pathModule)) {
                    this.doFindAllDependencies(path.normalize(pathModule), excludeFiles);
                }
            }
            else {
                const repoVersion = dependsItems[requireItem];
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
        if (this.existed.includes(workspacePathUri)) {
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
        this.getPackageRequires(tomlData, workspacePathUri, excludeFiles);
        this.getTargetRequires(tomlData, workspacePathUri, excludeFiles);
        this.getForeignCRequires(tomlData, workspacePathUri);
    }
    getPathByLockFile(workspacePath, moduleName) {
        const cjpmLockPath = path.join(workspacePath, 'cjpm.lock');
        try {
            fs.accessSync(cjpmLockPath, fs.constants.R_OK);
        }
        catch (err) {
            this._log.warn(`The ${cjpmLockPath} file does not exist.`);
            return '';
        }
        const data = (0, common_utils_1.replaceWithEnv)(fs.readFileSync(cjpmLockPath, 'utf8'), this.dependsEnv);
        let cjpmLockData = {};
        try {
            cjpmLockData = new toml_export_1.TOML().parse(data);
        }
        catch (e) {
            const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
            this._log.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${cjpmLockPath}:${e.errorLine}:${e.errorColumn}`]);
        }
        if (Object.prototype.hasOwnProperty.call(cjpmLockData, constants_1.REQUIRES) &&
            Object.prototype.hasOwnProperty.call(cjpmLockData[constants_1.REQUIRES], moduleName) &&
            (0, common_utils_1.checkIsValid)(cjpmLockData[constants_1.REQUIRES][moduleName][constants_1.GIT_COMMIT_ID])) {
            const gitConfigPath = (0, common_utils_1.getCjpmConfigPath)('git');
            return path.join(gitConfigPath, moduleName, cjpmLockData[constants_1.REQUIRES][moduleName][constants_1.GIT_COMMIT_ID]);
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
                if ((isFilter && !this.includedModules.includes(file)) || file === '.cached') {
                    continue;
                }
                await this.doCopyCompileLibs(filePath, path.join(parentFolder, file), false, destPath, isHar);
            }
            else if (isHar && (file.endsWith('.so') || file.endsWith('.cjo'))) {
                const fileDir = path.join(destPath, parentFolder);
                await (0, cangjie_file_util_1.linkFile)(filePath, path.join(fileDir, file));
            }
            else if (file.endsWith('.so')) {
                await (0, cangjie_file_util_1.linkFile)(filePath, path.join(destPath, file));
            }
            else {
                // do nothing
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
    async copyLibFiles(file, buildOutputDir, dirName, isHarModule) {
        const fileName = path.basename(file);
        if (fs.statSync(file).isDirectory()) {
            const childFiles = fs.readdirSync(file);
            for (const childFile1 of childFiles.filter((childFile) => childFile.endsWith('.so') || childFile.endsWith('.cjo'))) {
                if (childFile1.endsWith('.so')) {
                    await (0, cangjie_file_util_1.linkFile)(path.join(file, childFile1), path.join(buildOutputDir, path.basename(childFile1)));
                }
                else if (isHarModule) {
                    const fileDir = path.join(buildOutputDir, fileName);
                    await (0, cangjie_file_util_1.linkFile)(path.join(file, childFile1), path.join(fileDir, path.basename(childFile1)));
                }
                else {
                    // do nothing
                }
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
        if (Object.prototype.hasOwnProperty.call(packageRequires, constants_1.PATH_OPTION)) {
            const pathOptions = packageRequires[constants_1.PATH_OPTION];
            for (let i = 0; i < pathOptions.length; i++) {
                let pathOptionItem = pathOptions[i];
                if (excludeFiles.some(excludeFile => path.resolve(pathOptionItem).startsWith(path.resolve(excludeFile)))) {
                    continue;
                }
                const normalizePath = path.normalize(pathOptionItem);
                if (!path.isAbsolute(normalizePath)) {
                    pathOptionItem = path.join(workspacePath, normalizePath);
                }
                if (pathOptionItem[pathOptionItem.length - 1] === path.sep) {
                    pathOptionItem = pathOptionItem.substring(0, pathOptionItem.length - 1);
                }
                pathOptionItem = path.normalize(pathOptionItem);
                if (constants_1.DEMAND_BIN_PACKAGES.some(excludeFile => pathOptionItem.endsWith(path.normalize(`/${excludeFile}`)))) {
                    continue;
                }
                if (fs.existsSync(pathOptionItem)) {
                    this.addDependencies(path.join(moduleData[constants_1.PACKAGE][constants_1.NAME], constants_1.PATH_OPTION), pathOptionItem);
                }
            }
        }
        if (Object.prototype.hasOwnProperty.call(packageRequires, constants_1.PACKAGE_OPTION)) {
            const packageOptions = packageRequires[constants_1.PACKAGE_OPTION];
            for (const packageItem in packageOptions) {
                if (!Object.prototype.hasOwnProperty.call(packageOptions, packageItem)) {
                    continue;
                }
                let packageOption = packageOptions[packageItem];
                const normalizePath = path.normalize(packageOption);
                if (!path.isAbsolute(normalizePath)) {
                    packageOption = path.join(workspacePath, normalizePath);
                }
                packageOption = path.normalize(packageOption);
                if (packageOption.toString().length === 0) {
                    continue;
                }
                const libPath = path.join(path.dirname(packageOption), `lib${packageItem}.so`);
                if (fs.existsSync(libPath)) {
                    this.addDependencies(path.join(moduleData[constants_1.PACKAGE][constants_1.NAME], constants_1.PATH_OPTION), libPath);
                    this.addDependencies(path.join(moduleData[constants_1.PACKAGE][constants_1.NAME], constants_1.PATH_OPTION, packageItem), packageOption);
                }
            }
        }
    }
}
exports.CangjieHapDependency = CangjieHapDependency;
//# sourceMappingURL=cangjie-hap-dependency.js.map