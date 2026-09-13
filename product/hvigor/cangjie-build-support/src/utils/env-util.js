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
exports.configLocalModulesEnv = exports.configOhModulesEnv = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const common_utils_1 = require("./common-utils");
const cangjie_file_util_1 = require("./cangjie-file-util");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
function configOhModulesEnv(projectModel, env) {
    const ohpmPath = path_1.default.join(projectModel.getProjectDir(), 'oh_modules', '.ohpm');
    if (!fs_1.default.existsSync(ohpmPath)) {
        return;
    }
    const childAllFiles = fs_1.default.readdirSync(ohpmPath);
    if (childAllFiles.length === 0) {
        return;
    }
    for (const childFile of childAllFiles) {
        if (!fs_1.default.lstatSync(path_1.default.join(ohpmPath, childFile)).isDirectory() || childFile === 'oh_modules') {
            continue;
        }
        const splitIndex = childFile.startsWith('@') ? childFile.indexOf('@', 1) : childFile.indexOf('@');
        if (splitIndex === -1) {
            continue;
        }
        let dependName = childFile.substring(0, splitIndex);
        const dependNameArr = dependName.split('+');
        dependName = (0, common_utils_1.formatEnvName)(dependName);
        const dependPath = path_1.default.join(ohpmPath, childFile, 'oh_modules', ...dependNameArr);
        if (!fs_1.default.existsSync(path_1.default.join(dependPath, (0, cangjie_file_util_1.cangjieSrcRelatePath)())) && !hasLibs(dependPath)) {
            continue;
        }
        env[dependName] = dependPath;
    }
    configLocalModulesEnv(projectModel, env);
}
exports.configOhModulesEnv = configOhModulesEnv;
function hasLibs(dependPath) {
    for (const key in cangjie_cpu_abi_enum_1.AbiEnum) {
        if (Object.prototype.hasOwnProperty.call(cangjie_cpu_abi_enum_1.AbiEnum, key)) {
            const abi = cangjie_cpu_abi_enum_1.AbiEnum[key];
            if (fs_1.default.existsSync(path_1.default.join(dependPath, 'libs', abi))) {
                return true;
            }
        }
    }
    return false;
}
function configLocalModulesEnv(projectModel, env) {
    const allModules = projectModel.getAllModules();
    for (const moduleItem of allModules) {
        if (moduleItem.isHapModule()) {
            continue;
        }
        const ohPackageJson5Path = moduleItem.isOhpmProject() ? moduleItem.getOhPackageJson5Path() :
            moduleItem.getPackageJsonPath();
        if (!fs_1.default.existsSync(ohPackageJson5Path)) {
            continue;
        }
        const json = hvigor_imports_1.Json5Reader.getJson5Obj(ohPackageJson5Path);
        const packageName = json === null || json === void 0 ? void 0 : json.name;
        if (packageName === undefined || packageName === '') {
            continue;
        }
        const packageEnvName = (0, common_utils_1.dependToPlaceHolder)(packageName);
        if (Object.prototype.hasOwnProperty.call(env, packageEnvName)) {
            continue;
        }
        env[packageEnvName] = moduleItem.getProjectDir();
    }
}
exports.configLocalModulesEnv = configLocalModulesEnv;
//# sourceMappingURL=env-util.js.map