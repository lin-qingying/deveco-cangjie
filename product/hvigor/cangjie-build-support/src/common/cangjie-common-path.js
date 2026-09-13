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
exports.CangjieCommonPath = void 0;
const path_1 = __importDefault(require("path"));
const cangjie_build_dir_const_1 = require("../constants/cangjie-build-dir-const");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
const constants_1 = require("../constants/constants");
/**
 * Cangjie Common Path
 *
 * @since 2024/8/1
 */
class CangjieCommonPath {
    constructor(targetName, modulePathInfo, abi = cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A, customCjpmArgs = []) {
        this._buildMode = cangjie_build_dir_const_1.CjBuildDirConst.RELEASE;
        this._mockPath = '';
        this._targetName = targetName;
        this._modulePathInfo = modulePathInfo;
        this._abi = abi;
        this._buildMode = customCjpmArgs.includes(constants_1.CJPM_DEBUG_ARGUMENT) ? cangjie_build_dir_const_1.CjBuildDirConst.DEBUG : cangjie_build_dir_const_1.CjBuildDirConst.RELEASE;
    }
    get abi() {
        return this._abi;
    }
    get buildMode() {
        return this._buildMode;
    }
    get mockPath() {
        return this._mockPath;
    }
    set mockPath(value) {
        this._mockPath = value;
    }
    getIntermediatesCjBuild() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_BUILD, this._targetName);
    }
    getIntermediatesCjpmHistory() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_BUILD, this._targetName, cangjie_build_dir_const_1.CjBuildDirConst.CJPM_HISTORY);
    }
    getIntermediatesCjBuildTarget() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_BUILD, this._targetName, (0, cangjie_cpu_abi_enum_1.getTargetByAbi)(this._abi));
    }
    getIntermediatesCjBuildMacroRelease() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_BUILD, this._targetName, this._buildMode);
    }
    getIntermediatesCjBuildRelease() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_BUILD, this._targetName, (0, cangjie_cpu_abi_enum_1.getTargetByAbi)(this._abi), this._mockPath, this._buildMode);
    }
    getIntermediatesCjBuildLogRelease() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_BUILD, this._targetName, (0, cangjie_cpu_abi_enum_1.getTargetByAbi)(this._abi), this._mockPath, this._buildMode, cangjie_build_dir_const_1.CjBuildDirConst.BUILD_LOG);
    }
    getIntermediatesUnitTestBin() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_BUILD, this._targetName, (0, cangjie_cpu_abi_enum_1.getTargetByAbi)(this._abi), this._mockPath, this._buildMode, cangjie_build_dir_const_1.CjBuildDirConst.UNIT_TEST_BIN);
    }
    getIntermediatesCjLibsRoot() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS);
    }
    getIntermediatesCjLibs() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS, this._targetName);
    }
    getIntermediatesCjLibsAbi() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS, this._targetName, this._abi);
    }
    getIntermediatesCjCompileLibs() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS, this._targetName, this._abi, cangjie_build_dir_const_1.CjBuildDirConst.COMPILELIBS);
    }
    getIntermediatesCjUnitLibs() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS, this._targetName, this._abi, cangjie_build_dir_const_1.CjBuildDirConst.UNIT_TEST_BIN);
    }
    getIntermediatesCjOhosLibs() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS, this._targetName, this._abi, cangjie_build_dir_const_1.CjBuildDirConst.OHOS);
    }
    getIntermediatesCjRuntimeLibs() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS, this._targetName, this._abi, cangjie_build_dir_const_1.CjBuildDirConst.RUNTIME);
    }
    getIntermediatesCjBinLibs() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS, this._targetName, this._abi, cangjie_build_dir_const_1.CjBuildDirConst.BIN_LIBS);
    }
    getIntermediatesCjAsanLibs() {
        return path_1.default.join(this._modulePathInfo.getModuleBuildIntermediates(), cangjie_build_dir_const_1.CjBuildDirConst.CJ, cangjie_build_dir_const_1.CjBuildDirConst.CJ_LIBS, this._targetName, this._abi, cangjie_build_dir_const_1.CjBuildDirConst.ASAN);
    }
    getIntermediatesProcessLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesProcessLibs(), this._abi);
    }
    getIntermediatesProcessCompileLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesProcessLibs(), this._abi, cangjie_build_dir_const_1.CjBuildDirConst.COMPILELIBS);
    }
    getIntermediatesProcessBinLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesProcessLibs(), this._abi, cangjie_build_dir_const_1.CjBuildDirConst.BIN_LIBS);
    }
    getIntermediatesProcessOhosLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesProcessLibs(), this._abi, cangjie_build_dir_const_1.CjBuildDirConst.OHOS);
    }
    getIntermediatesProcessRuntimeLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesProcessLibs(), this._abi, cangjie_build_dir_const_1.CjBuildDirConst.RUNTIME);
    }
    getIntermediatesProcessAsanLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesProcessLibs(), this._abi, cangjie_build_dir_const_1.CjBuildDirConst.ASAN);
    }
    getIntermediatesStrippedLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesStrippedLibsDir(), this._abi);
    }
    getIntermediatesStrippedOhosLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesStrippedLibsDir(), this._abi, cangjie_build_dir_const_1.CjBuildDirConst.OHOS);
    }
    getIntermediatesStrippedRuntimeLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesStrippedLibsDir(), this._abi, cangjie_build_dir_const_1.CjBuildDirConst.RUNTIME);
    }
    getIntermediatesStrippedBinLibs() {
        return path_1.default.join(this._modulePathInfo.getIntermediatesStrippedLibsDir(), this._abi, cangjie_build_dir_const_1.CjBuildDirConst.BIN_LIBS);
    }
    getExtendLibPath(isHarModule) {
        return isHarModule ? this.getIntermediatesCjLibsAbi() : this.getIntermediatesCjBinLibs();
    }
    getRuntimeOutLibPath(asanEnabled, isHarModule) {
        if (asanEnabled) {
            return this.getIntermediatesCjRuntimeLibs();
        }
        return isHarModule ? this.getIntermediatesCjLibsAbi() : this.getIntermediatesCjCompileLibs();
    }
}
exports.CangjieCommonPath = CangjieCommonPath;
//# sourceMappingURL=cangjie-common-path.js.map