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
exports.getDefaultProfdataFile = exports.getProjectOption = exports.getCangjieOptimizationConfig = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const common_utils_1 = require("./common-utils");
const hvigor_imports_1 = require("../../types/hvigor-imports");
const rcLogger = hvigor_imports_1.OhosLogger.getLogger('read-config');
/**
 * 读取 Cangjie 优化配置
 * @param configPath
 */
function getCangjieOptimizationConfig(configPath) {
    var _a, _b;
    // 定义默认值
    const defaultConfig = {
        debugUseProfile: false,
        releaseUseProfile: false,
    };
    if (!(0, common_utils_1.checkIsValid)(configPath)) {
        return defaultConfig;
    }
    const xmlFilePath = path.join(configPath, 'options', 'cangjie_optimization_profile_settings.xml');
    if (!fs.existsSync(xmlFilePath)) {
        rcLogger.debug(`Config file not found at ${xmlFilePath}, using defaults.`);
        return defaultConfig;
    }
    try {
        const xmlContent = fs.readFileSync(xmlFilePath, 'utf-8');
        const debugRegex = /<option\s+name="debugUseProfile"\s+value="(?<value>true|false)"\s*\/>/;
        const releaseRegex = /<option\s+name="releaseUseProfile"\s+value="(?<value>true|false)"\s*\/>/;
        const debugMatch = xmlContent.match(debugRegex);
        const releaseMatch = xmlContent.match(releaseRegex);
        return {
            debugUseProfile: debugMatch ? ((_a = debugMatch.groups) === null || _a === void 0 ? void 0 : _a.value) === 'true' : defaultConfig.debugUseProfile,
            releaseUseProfile: releaseMatch ? ((_b = releaseMatch.groups) === null || _b === void 0 ? void 0 : _b.value) === 'true' : defaultConfig.releaseUseProfile,
        };
    }
    catch (error) {
        rcLogger.debug(`Failed to read or parse Cangjie config: ${error}`);
        return defaultConfig;
    }
}
exports.getCangjieOptimizationConfig = getCangjieOptimizationConfig;
function getProjectOption(projectRoot, keyName, defaultValue) {
    var _a;
    const xmlFilePath = path.join(projectRoot, '.idea', 'projectOptimizationSettings.xml');
    if (!fs.existsSync(xmlFilePath)) {
        return defaultValue;
    }
    const xmlContent = fs.readFileSync(xmlFilePath, 'utf-8');
    const regex = new RegExp(`<option name="${keyName}" value="([^"]+)"\\s*/>`);
    const match = xmlContent.match(regex);
    if ((_a = match === null || match === void 0 ? void 0 : match[1]) === null || _a === void 0 ? void 0 : _a.trim()) {
        return match[1].trim();
    }
    return defaultValue;
}
exports.getProjectOption = getProjectOption;
function getDefaultProfdataFile(projectRoot, moduleName) {
    return path.join(projectRoot, '.idea', '.deveco', 'cangjie', 'cjpgos', moduleName, 'merged.profdata');
}
exports.getDefaultProfdataFile = getDefaultProfdataFile;
//# sourceMappingURL=read-config.js.map