"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CangjieModuleOptions = void 0;
const common_utils_1 = require("../utils/common-utils");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
/**
 * manage cangjie options config
 *
 * @since 2025/7/16
 */
class CangjieModuleOptions {
    constructor(cangjieOpt) {
        const configPath = cangjieOpt === null || cangjieOpt === void 0 ? void 0 : cangjieOpt.path;
        this._path = configPath === undefined ? '' : configPath;
        if (cangjieOpt === undefined) {
            this._abiFilters = [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A];
        }
        else {
            this._abiFilters = (0, common_utils_1.initAbiFilters)(cangjieOpt);
        }
        const configStrictCheckDependencies = cangjieOpt === null || cangjieOpt === void 0 ? void 0 : cangjieOpt.strictCheckDependencies;
        this._strictCheckDependencies =
            configStrictCheckDependencies === undefined ? true : configStrictCheckDependencies === true;
        const configArguments = cangjieOpt === null || cangjieOpt === void 0 ? void 0 : cangjieOpt.arguments;
        this._arguments = configArguments === undefined ? [] : (0, common_utils_1.getCustomCjpmArguments)(configArguments);
        const configFlattenLibs = cangjieOpt === null || cangjieOpt === void 0 ? void 0 : cangjieOpt.flattenLibs;
        this._flattenLibs = configFlattenLibs === undefined ? false : configFlattenLibs === true;
        this._collectSDKLibs = cangjieOpt === null || cangjieOpt === void 0 ? void 0 : cangjieOpt.collectSDKLibs;
    }
    get path() {
        return this._path;
    }
    get abiFilters() {
        return this._abiFilters;
    }
    get strictCheckDependencies() {
        return this._strictCheckDependencies;
    }
    get arguments() {
        return this._arguments;
    }
    get flattenLibs() {
        return this._flattenLibs;
    }
    get collectSDKLibs() {
        return this._collectSDKLibs;
    }
}
exports.CangjieModuleOptions = CangjieModuleOptions;
//# sourceMappingURL=cangjie-module-options.js.map