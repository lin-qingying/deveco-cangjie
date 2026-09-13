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
exports.getSdkKey = exports.getSdkComponent = exports.initSdkInfo = exports.componentMap = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const constants_1 = require("../constants/constants");
const os_1 = __importDefault(require("os"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const cangjie_logger_1 = require("../log/cangjie-logger");
const common_utils_1 = require("../utils/common-utils");
exports.componentMap = new Map();
const _log = cangjie_logger_1.CangjieLogger.getLogger('CangjieSdkInfo');
/**
 * init sdk info
 * @param {TargetTaskService} taskService
 * @returns {Promise<void>}
 */
async function initSdkInfo(taskService) {
    const compileSdkVersion = taskService.getTargetData().getApiMeta().compileSdkVersion;
    const sdkVersion = compileSdkVersion.version;
    const isHarmonyOs = taskService.getTargetData().isHarmonyOS();
    if (isHarmonyOs) {
        if (getHarmonySdkPath(compileSdkVersion)) {
            return;
        }
        throwNotFoundException(constants_1.CANGJIE_NAME, sdkVersion);
        process.exit(-1);
    }
    else {
        if (await getOpenHarmonySdkPath(compileSdkVersion)) {
            return;
        }
        await throwNotFoundExceptionDelay(constants_1.CANGJIE_NAME, sdkVersion);
    }
}
exports.initSdkInfo = initSdkInfo;
function getSdkComponent(sdkPath, version) {
    const pathAndApi = getSdkKey(sdkPath, version);
    for (const [key, component] of exports.componentMap) {
        if (key === pathAndApi) {
            return component;
        }
    }
    return undefined;
}
exports.getSdkComponent = getSdkComponent;
async function getOpenHarmonySdkPath(sdkVersion) {
    var _a;
    const defaultPath = (_a = process.env.CANGJIE_OPEN_HARMONY_SDK_PATH) !== null && _a !== void 0 ? _a : process.env.DEVECO_CANGJIE_PATH;
    if (defaultPath !== undefined && defaultPath !== '') {
        const sdkUniJsonPath = getSdkUniJsonPath(defaultPath);
        if ((0, common_utils_1.checkIsValid)(sdkUniJsonPath)) {
            setCangjieSdk(defaultPath, sdkVersion.version);
            return true;
        }
    }
    else {
        const components = [hvigor_imports_1.SdkComponentType.ETS];
        const sdkComponents = await hvigor_imports_1.OhosSdkLoader.getInstance().getOhosSdkComponents(sdkVersion, components);
        let ohosEtsSdk;
        for (const [key, value] of sdkComponents) {
            if (key.getPath() === hvigor_imports_1.SdkComponentType.ETS && key.getFullApiVersion().getMajor() === sdkVersion.version) {
                ohosEtsSdk = value;
                break;
            }
        }
        const ohosEtsDir = ohosEtsSdk === null || ohosEtsSdk === void 0 ? void 0 : ohosEtsSdk.getLocation();
        if (ohosEtsDir !== undefined && fs_1.default.existsSync(ohosEtsDir)) {
            const cangjieSdkDir = path_1.default.join(path_1.default.dirname(ohosEtsDir), constants_1.CANGJIE_NAME);
            const sdkUniJsonPath = getSdkUniJsonPath(cangjieSdkDir);
            if ((0, common_utils_1.checkIsValid)(sdkUniJsonPath)) {
                setCangjieSdk(cangjieSdkDir, sdkVersion.version);
                return true;
            }
        }
    }
    return false;
}
function getHarmonySdkPath(sdkVersion) {
    var _a, _b, _c;
    let defaultPath = (_c = (_b = (_a = process.env.CANGJIE_COMPATIBLE_SDK_PATH) !== null && _a !== void 0 ? _a : process.env.CANGJIE_HARMONY_SDK_PATH) !== null && _b !== void 0 ? _b : process.env.DEVECO_CANGJIE_PATH) !== null && _c !== void 0 ? _c : process.env.DEVECO_CANGJIE_HOME;
    if (defaultPath !== undefined && defaultPath !== '') {
        const sdkUniJsonPath = getSdkUniJsonPath(defaultPath);
        if ((0, common_utils_1.checkIsValid)(sdkUniJsonPath)) {
            setCangjieSdk(defaultPath, sdkVersion.version);
            return true;
        }
    }
    const cangjieSdkDir = getCustomCangjieSdk();
    if ((0, common_utils_1.checkIsValid)(cangjieSdkDir) && (0, common_utils_1.checkIsValid)(getSdkUniJsonPath(cangjieSdkDir))) {
        setCangjieSdk(cangjieSdkDir, sdkVersion.version);
        return true;
    }
    if (!(0, common_utils_1.checkIsValid)(defaultPath)) {
        defaultPath = (0, hvigor_imports_1.isWindows)() ? process.env.USERPROFILE : process.env.HOME;
    }
    if (defaultPath !== undefined && defaultPath !== '') {
        const location = path_1.default.join(defaultPath, '.cangjie-sdk', constants_1.CURRENT_IDE_VERSION, constants_1.CANGJIE_NAME);
        if (fs_1.default.existsSync(location)) {
            setCangjieSdk(location, sdkVersion.version);
            return true;
        }
    }
    return false;
}
function throwNotFoundException(sdkPathName, apiVersion) {
    let msg = '';
    if (apiVersion === 0) {
        msg += `${os_1.default.EOL}\t\t${sdkPathName}`;
    }
    else {
        msg += `${os_1.default.EOL}\t\t${sdkPathName}:${apiVersion}`;
    }
    _log._buildError(`01103031 Configuration Error\nError Message: Unable to find the following components:${msg}\n
* Try the following:
  > Please verify the integrity of your SDK.`).
        _printError('root');
    process.exit(-1);
}
function getSdkKey(sdkPath, version) {
    return `path:${sdkPath},apiVersion:${version}`;
}
exports.getSdkKey = getSdkKey;
async function throwNotFoundExceptionDelay(sdkPathName, apiVersion) {
    throwNotFoundException(sdkPathName, apiVersion);
    await (0, common_utils_1.delay)(300);
    process.exit(-1);
}
function setCangjieSdk(cangjieDir, apiVersion) {
    const cangjieComponent = {
        location: cangjieDir,
        componentApiVersion: apiVersion,
    };
    exports.componentMap.set(getSdkKey(constants_1.CANGJIE_NAME, apiVersion), cangjieComponent);
}
function getSdkUniJsonPath(sdkLocation) {
    if (sdkLocation === undefined || sdkLocation === '' || !fs_1.default.existsSync(sdkLocation)) {
        return '';
    }
    let uniJsonPath = path_1.default.join(sdkLocation, 'uni-package.json');
    if (fs_1.default.existsSync(uniJsonPath)) {
        return uniJsonPath;
    }
    uniJsonPath = path_1.default.join(sdkLocation, 'oh-uni-package.json');
    if (fs_1.default.existsSync(uniJsonPath)) {
        return uniJsonPath;
    }
    return '';
}
function getCustomCangjieSdk() {
    const devecoCjSdkPath = process.env.DEVECO_CANGJIE_SDK_PATH;
    return (devecoCjSdkPath === undefined || devecoCjSdkPath === '') ? '' : path_1.default.normalize(devecoCjSdkPath);
}
//# sourceMappingURL=cangjie-sdk-info.js.map