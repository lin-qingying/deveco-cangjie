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
exports.DependencyManager = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const cangjie_logger_1 = require("../log/cangjie-logger");
const log = cangjie_logger_1.CangjieLogger.getLogger('dependency-manager');
const ohosLogger = hvigor_imports_1.OhosLogger.getLogger('dependency-manager');
const json5Map = new Map();
function getJson5Obj(filePath) {
    var _a;
    const timeStamp = fs_1.default.statSync(filePath).mtime.getTime();
    if (((_a = json5Map.get(filePath)) === null || _a === void 0 ? void 0 : _a.timeStamp) !== timeStamp) {
        json5Map.set(filePath, {
            timeStamp: timeStamp,
            fileContent: hvigor_imports_1.Json5Reader.getJson5Obj(filePath),
        });
    }
    // Safety: 上面已经保证curPkgJsonPath对应的value非空
    const fileInfo = json5Map.get(filePath);
    return fileInfo === undefined ? {} : fileInfo.fileContent;
}
/**
 * 管理har的依赖，提供获取当前模块依赖的数据信息
 *
 * @since 2024/6/26
 */
class DependencyManager {
    constructor(isFaMode, model, project) {
        this._allDependency = new Set();
        this._model = model;
        this._projectModel = project;
        this._moduleName = model.getName();
        this._isFaMode = isFaMode;
        this._isOhpmDependency = this.isOhpmDependency();
    }
    checkModelDependencyInfo() {
        this._allDependency.clear();
        const packagePath = this._isOhpmDependency ?
            this._model.getOhPackageJson5Path() : this._model.getPackageJsonPath();
        const modulePkgObj = { moduleName: this._moduleName, modulePkgJsonPath: packagePath };
        this.collectHarDependency(modulePkgObj, true, true, true);
    }
    isOhpmDependency() {
        return this._projectModel ? this._projectModel.isOhpmProject() : this._model.isOhpmProject();
    }
    collectHarDependency(modulePkgObj, collectLocalModules = true, ifCollectHsp = false, ifCollectDevDependenciesParam = false) {
        const pkgQueue = [modulePkgObj];
        let ifCollectDevDependencies = ifCollectDevDependenciesParam;
        while (pkgQueue.length > 0) {
            // queue中存放依赖中package.json的路径和模块名称
            const curModulePkgObj = pkgQueue.shift();
            if (curModulePkgObj === undefined || !fs_1.default.existsSync(curModulePkgObj.modulePkgJsonPath)) {
                continue;
            }
            log.debug(`modulePkgJsonPath: ${curModulePkgObj.modulePkgJsonPath}`);
            const curPkgObj = getJson5Obj(curModulePkgObj.modulePkgJsonPath);
            if (curPkgObj === null || curPkgObj === undefined) {
                continue;
            }
            // pkgName 代表package.json中dependency中的依赖key
            for (const pkgName in curPkgObj.dependencies) {
                if (!Object.prototype.hasOwnProperty.call(curPkgObj.dependencies, pkgName)) {
                    continue;
                }
                this._allDependency.add(`${curModulePkgObj.modulePkgJsonPath}@${pkgName}`);
                this.collectDependency(pkgName, curModulePkgObj, pkgQueue, collectLocalModules, ifCollectHsp);
            }
            for (const pkgName in curPkgObj.dynamicDependencies) {
                if (!Object.prototype.hasOwnProperty.call(curPkgObj.dynamicDependencies, pkgName)) {
                    continue;
                }
                this._allDependency.add(`${curModulePkgObj.modulePkgJsonPath}@${pkgName}`);
                this.collectDependency(pkgName, curModulePkgObj, pkgQueue, collectLocalModules, ifCollectHsp);
            }
            // 语境信息表也要收集直接依赖的devDependencies和devDependencies包中的dependencies和dynamicDependencies
            if (!ifCollectDevDependencies) {
                continue;
            }
            for (const pkgName in curPkgObj.devDependencies) {
                if (!Object.prototype.hasOwnProperty.call(curPkgObj.devDependencies, pkgName)) {
                    continue;
                }
                this._allDependency.add(`${curModulePkgObj.modulePkgJsonPath}@${pkgName}`);
                this.collectDependency(pkgName, curModulePkgObj, pkgQueue, collectLocalModules, ifCollectHsp);
            }
            ifCollectDevDependencies = false;
        }
    }
    collectDependency(pkgName, curModulePkgObj, pkgQueue, collectLocalModules, ifCollectHsp) {
        var _a, _b, _c;
        // 该依赖npm包的package.json路径
        const packageResolver = this._isOhpmDependency ?
            new hvigor_imports_1.OhpmPackageResolver() : new hvigor_imports_1.NpmPackageResolver();
        const devPkgJsonPath = packageResolver.resolvePackagePath(pkgName, path_1.default.dirname(curModulePkgObj.modulePkgJsonPath), ohosLogger);
        if (devPkgJsonPath === undefined || !fs_1.default.existsSync(devPkgJsonPath)) {
            log.printErrorExit('DEPENDENCY_NOT_INSTALLED_ERROR', [this._moduleName, this._isOhpmDependency ? hvigor_imports_1.CommonConst.OH_PACKAGE_JSON5 : hvigor_imports_1.CommonConst.PACKAGE_JSON]);
            return;
        }
        const devPkgJsonObj = getJson5Obj(devPkgJsonPath);
        const dependencyType = (_b = (_a = this.getHarmonyDependencyType(devPkgJsonPath, devPkgJsonObj, curModulePkgObj.modulePkgJsonPath, pkgName)) !== null && _a !== void 0 ? _a : this.getSODependencyType(devPkgJsonObj.name)) !== null && _b !== void 0 ? _b : (this._allDependency.has(`${devPkgJsonPath}@${pkgName}`) ? undefined : hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_OTHER);
        if (dependencyType === undefined || this.isDynamicDepend(dependencyType)) {
            return;
        }
        const pkgPath = path_1.default.dirname(devPkgJsonPath);
        this._allDependency.add(`${devPkgJsonPath}@${pkgName}`);
        // 这里由于时序问题不能用ModuleModel来获取所有的子模块,只需要HvigorNode路径可以使用project对象获取
        const modules = (_c = hvigor_imports_1.hvigorCore.getProject()) === null || _c === void 0 ? void 0 : _c.getAllSubModules();
        if (!modules) {
            return;
        }
        // 收集项目中所有模块的srcPath，跟pkgPath进行比对,识别出本地依赖于远程依赖，
        // 判断依赖的路径与模块的路径是否相同，硬链接方案已废弃，不再判断ino值
        const moduleObj = { moduleName: '', modulePkgJsonPath: devPkgJsonPath };
        for (const module of modules) {
            if (module.getNodeDir() !== pkgPath) {
                continue;
            }
            if (!collectLocalModules) {
                return;
            }
            moduleObj.moduleName = module.getName();
            break;
        }
        // hsp直接剪枝，不收集依赖的hsp的依赖，har和npm、ohpm包都需要继续向下收集
        if (this.isNeedCollect(dependencyType, ifCollectHsp)) {
            pkgQueue.push(moduleObj);
        }
    }
    isDynamicDepend(dependencyType) {
        return dependencyType === hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_HAP || dependencyType ===
            hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_SO;
    }
    isNeedCollect(dependencyType, ifCollectHsp) {
        return dependencyType === hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_HAR ||
            dependencyType === hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_OTHER || ifCollectHsp;
    }
    /**
     * 通过config.json/module.json5判断当前模块是否为鸿蒙依赖（har/hsp）
     *
     * @param {string} pkgPath 当前模块的路径
     * @returns {boolean}
     * @private
     */
    getDependencyTypeByProfile(pkgPath) {
        const module5File = path_1.default.resolve(pkgPath, 'src', 'main', hvigor_imports_1.CommonConst.MODULE_JSON5);
        const moduleFile = path_1.default.resolve(pkgPath, 'src', 'main', hvigor_imports_1.CommonConst.MODULE_JSON);
        const configFile = path_1.default.resolve(pkgPath, 'src', 'main', hvigor_imports_1.CommonConst.CONFIG_JSON);
        return this.checkHarOrHspStatus(module5File, false) ||
            this.checkHarOrHspStatus(moduleFile, false) ||
            this.checkHarOrHspStatus(configFile, true);
    }
    /**
     * 检查当前模块的moduleType是否标记为har或hsp，且model与hap是否一致
     *
     * @param {string} runtimeJson config.json/module.json5
     * @param {boolean} harIsFAMode har包是否为FA model
     * @returns {boolean}
     * @private
     */
    checkHarOrHspStatus(runtimeJson, harIsFAMode) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k;
        if (!fs_1.default.existsSync(runtimeJson)) {
            return undefined;
        }
        const profileJson = getJson5Obj(runtimeJson);
        // hsp只支持stage模型
        const isHsp = ((_a = profileJson.module) === null || _a === void 0 ? void 0 : _a.type) === hvigor_imports_1.ModuleType.Shared;
        const isHar = ((_b = profileJson.module) === null || _b === void 0 ? void 0 : _b.type) === hvigor_imports_1.ModuleType.Har ||
            ((_d = (_c = profileJson.module) === null || _c === void 0 ? void 0 : _c.distro) === null || _d === void 0 ? void 0 : _d.moduleType) === hvigor_imports_1.ModuleType.Har;
        const isHap = ((_e = profileJson.module) === null || _e === void 0 ? void 0 : _e.type) === hvigor_imports_1.ModuleType.Entry ||
            ((_f = profileJson.module) === null || _f === void 0 ? void 0 : _f.type) === hvigor_imports_1.ModuleType.Feature ||
            ((_h = (_g = profileJson.module) === null || _g === void 0 ? void 0 : _g.distro) === null || _h === void 0 ? void 0 : _h.moduleType) === hvigor_imports_1.ModuleType.Entry ||
            ((_k = (_j = profileJson.module) === null || _j === void 0 ? void 0 : _j.distro) === null || _k === void 0 ? void 0 : _k.moduleType) === hvigor_imports_1.ModuleType.Feature;
        return this.getDependencyType(isHar, isHsp, harIsFAMode, isHap);
    }
    getDependencyType(isHar, isHsp, harIsFAMode, isHap) {
        // 发现har或hsp包的模型与hap不同
        if ((isHar || isHsp) && (this._isFaMode !== harIsFAMode)) {
            return undefined;
        }
        if (isHsp) {
            return hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_HSP;
        }
        if (isHar) {
            return hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_HAR;
        }
        if (isHap) {
            return hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_HAP;
        }
        return undefined;
    }
    /**
     * 1. 根据config.json/module.json5判断是不是鸿蒙依赖（har/hsp）
     * 2. 根据包管理的关键特征判断是否是har报
     * 3. 考虑循环依赖，用set过滤重复项，向queue中添加package.json路径
     *
     * @param {string} pkgJsonPath 当前模块依赖的npm的package.json/oh-package.json5路径
     * @param {OhosPackageJson} devPkgJsonObj 当前模块依赖的package.json对象
     * @param curPkgJsonPath
     * @param pkgName
     * @returns {boolean}
     * @private
     */
    getHarmonyDependencyType(pkgJsonPath, devPkgJsonObj, curPkgJsonPath, pkgName) {
        // package.json/oh-package.json5不存在时,说明不是har包
        if (!pkgJsonPath || devPkgJsonObj === null) {
            return undefined;
        }
        const pkgPath = path_1.default.dirname(pkgJsonPath);
        const isHarPack = this.isHarForDiffPackManagement(pkgPath, devPkgJsonObj);
        const dependencyTypeByProfile = this.getDependencyTypeByProfile(pkgPath);
        const checkType = isHarPack && this._allDependency.has(`${pkgJsonPath}@${pkgName}`) && pkgJsonPath ===
            curPkgJsonPath && dependencyTypeByProfile === hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_HSP;
        if (checkType) {
            return undefined;
        }
        if (!isHarPack || !devPkgJsonObj.name || this._allDependency.has(`${pkgJsonPath}@${pkgName}`)) {
            return undefined;
        }
        return dependencyTypeByProfile;
    }
    /**
     * npm和ohpm的不同包管理机制下,判断一个依赖是否为har包
     * 1.ohpm只需要判断依赖中是否包含oh-package.json5
     * 2.npm需要判断package.json5中是否包含ohos字段
     *
     * @param {string} pkgPath
     * @param {OhosPackageJson} devPkgJsonPathObj
     * @returns {boolean}
     * @private
     */
    isHarForDiffPackManagement(pkgPath, devPkgJsonPathObj) {
        if (this._isOhpmDependency) {
            return fs_1.default.existsSync(pkgPath);
        }
        else {
            return fs_1.default.existsSync(pkgPath) && devPkgJsonPathObj.ohos !== undefined;
        }
    }
    getSODependencyType(pkgName) {
        return (pkgName === null || pkgName === void 0 ? void 0 : pkgName.includes('.so')) ? hvigor_imports_1.DependencyType.DEPENDENCY_TYPE_SO : undefined;
    }
}
exports.DependencyManager = DependencyManager;
//# sourceMappingURL=dependency-manager.js.map