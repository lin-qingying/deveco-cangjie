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
exports.compareVersionsUpTo = exports.compareVersionsPrefix = exports.getDevecoSdkLocation = exports.normalizeCjpmTomlPath = exports.getCustomCjpmArguments = exports.getCjpmConfigPath = exports.getDemandSrcPackages = exports.isCangjieModule = exports.initAbiFilters = exports.convertSdkPath = exports.getSeamlessPath = exports.retry = exports.formatEnvName = exports.dependToPlaceHolder = exports.delay = exports.matchPattern = exports.killProcessAndChildren = exports.replaceWithEnv = exports.formatPathEnv = exports.formatForwardSlashPath = exports.checkIsValid = void 0;
const path_1 = __importDefault(require("path"));
const child_process_1 = require("child_process");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
const hvigor_imports_1 = require("../../types/hvigor-imports");
const os_1 = __importDefault(require("os"));
const constants_1 = require("../constants/constants");
const fs_1 = __importDefault(require("fs"));
const cangjie_plugin_factory_1 = require("../plugin/cangjie-plugin-factory");
const cangjie_logger_1 = require("../log/cangjie-logger");
function checkIsValid(val) {
    if (val === null || val === undefined) {
        return false;
    }
    if (typeof val === 'string' && val === '') {
        return false;
    }
    if (typeof val === 'number' && val === 0) {
        return false;
    }
    if (typeof val === 'boolean') {
        return val;
    }
    return true;
}
exports.checkIsValid = checkIsValid;
function formatForwardSlashPath(filePath) {
    if (!checkIsValid(filePath)) {
        return '';
    }
    return path_1.default.normalize(filePath).split(path_1.default.sep).join('/');
}
exports.formatForwardSlashPath = formatForwardSlashPath;
function formatPathEnv(filePath) {
    if (!checkIsValid(filePath)) {
        return '';
    }
    return path_1.default.normalize(replaceWithEnv(filePath)).split(path_1.default.sep).join('/');
}
exports.formatPathEnv = formatPathEnv;
function replaceWithEnv(param, dependsEnv = {}) {
    if (!checkIsValid(param)) {
        return '';
    }
    const env = { ...process.env, ...dependsEnv };
    return param.replace(/\${(?<envVar>\w+)}/g, (match, envVar) => {
        var _a;
        const envPath = (_a = env[envVar]) === null || _a === void 0 ? void 0 : _a.replace(/\\/g, '/');
        return envPath === undefined ? '' : envPath;
    });
}
exports.replaceWithEnv = replaceWithEnv;
function killProcessAndChildren(pid) {
    // Obtains the PIDs of all child processes.
    let childPids = [];
    try {
        const stdout = (0, child_process_1.execSync)(`pgrep -P ${pid}`, { windowsHide: true, env: { PATH: `/bin/${path_1.default.delimiter}/usr/bin/` } }).
            toString();
        childPids = stdout.split('\n').filter(line => line !== '').map(Number);
    }
    catch (error) {
        // do nothing
    }
    // Recursively end all subprocesses.
    for (const childPid of childPids) {
        if (!checkIsValid(childPid)) {
            continue;
        }
        killProcessAndChildren(childPid);
    }
    // kill the current process
    try {
        (0, child_process_1.execSync)(`kill -9 ${pid}`, { windowsHide: true, env: { PATH: `/bin/${path_1.default.delimiter}/usr/bin/` } });
    }
    catch (error) {
        // do nothing
    }
}
exports.killProcessAndChildren = killProcessAndChildren;
function matchPattern(input, pattern) {
    const regex = new RegExp(`^${pattern.replace(/\*/g, '.*')}$`);
    return regex.test(input);
}
exports.matchPattern = matchPattern;
async function delay(ms) {
    await new Promise(resolve => {
        setTimeout(resolve, ms);
    });
}
exports.delay = delay;
function dependToPlaceHolder(dependName) {
    if (dependName === null || dependName === undefined) {
        return '';
    }
    return formatEnvName(dependName.split('/').join('_'));
}
exports.dependToPlaceHolder = dependToPlaceHolder;
function formatEnvName(envName) {
    if (envName === null || envName === undefined) {
        return '';
    }
    let rightEnvName = envName;
    if (rightEnvName.startsWith('@')) {
        rightEnvName = rightEnvName.substring(1);
    }
    return rightEnvName.replace(/[-+.]/g, '_');
}
exports.formatEnvName = formatEnvName;
const ccuLogger = cangjie_logger_1.CangjieLogger.getLogger('cangjie-common-utils');
async function retry(fn, retries = 1, delayMs = 500) {
    for (let i = 0; i < retries + 1; i++) {
        try {
            await fn();
            return;
        }
        catch (e) {
            if (i < retries) {
                await new Promise(res => setTimeout(res, delayMs));
                continue;
            }
            if (!(e instanceof Error)) {
                ccuLogger.printErrorExit('COPY_FILE_FAILED', ['Unknown error']);
                return;
            }
            if (e.name === 'AdaptorError') {
                throw e;
            }
            ccuLogger.printErrorExit('COPY_FILE_FAILED', [e.message]);
        }
    }
}
exports.retry = retry;
function getSeamlessPath(sdkVersion, projectPath) {
    // Path configured with environment variables
    const systemLibs = process.env.DEVECO_CANGJIE_TPC_LIBS;
    if (systemLibs !== undefined && systemLibs !== '') {
        return systemLibs;
    }
    const projectVersion = constants_1.CURRENT_IDE_VERSION;
    if (projectVersion === undefined) {
        return '';
    }
    // Path configured on the cangjie SDK GUI
    const devecoSdkLocation = getDevecoSdkLocation(projectVersion, projectPath);
    if (checkIsValid(devecoSdkLocation)) {
        return devecoSdkLocation;
    }
    // Path configured with environment variables
    const libraryPath = process.env.DEVECO_CANGJIE_PATH;
    if (libraryPath !== undefined && libraryPath !== null && libraryPath !== '') {
        const cjEnvPath = convertSdkPath(libraryPath, projectVersion);
        if (fs_1.default.existsSync(cjEnvPath)) {
            return cjEnvPath;
        }
    }
    // Default Path
    let defaultPath = (0, hvigor_imports_1.isWindows)() ? process.env.USERPROFILE : process.env.HOME;
    if (defaultPath !== undefined) {
        defaultPath = convertSdkPath(defaultPath, projectVersion);
        if (fs_1.default.existsSync(defaultPath)) {
            return defaultPath;
        }
    }
    return '';
}
exports.getSeamlessPath = getSeamlessPath;
function convertSdkPath(sdkPath, projectVersion) {
    return path_1.default.resolve(sdkPath, '.cangjie-sdk', 'tpc-hmos', projectVersion.replaceAll('.', ''), 'tpc');
}
exports.convertSdkPath = convertSdkPath;
function initAbiFilters(cangjieOptions) {
    const abiFilterArr = cangjieOptions === null || cangjieOptions === void 0 ? void 0 : cangjieOptions.abiFilters;
    let abiFilters = [];
    if (abiFilterArr === undefined || abiFilterArr === null) {
        abiFilters.push(cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A);
        return abiFilters;
    }
    if (!Array.isArray(abiFilterArr) || abiFilterArr.length === 0) {
        abiFilters.push(cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A);
        return abiFilters;
    }
    const abiValues = Object.values(cangjie_cpu_abi_enum_1.AbiEnum);
    for (const abi of abiFilterArr) {
        if (abiValues.includes(abi) && !abiFilters.includes(abi)) {
            abiFilters.push(abi);
        }
    }
    if ((0, hvigor_imports_1.isMac)() && os_1.default.arch() === 'arm64') {
        abiFilters = abiFilters.filter(item => item !== cangjie_cpu_abi_enum_1.AbiEnum.X86_64);
    }
    if (abiFilters.length === 0) {
        abiFilters.push(cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A);
    }
    return abiFilters;
}
exports.initAbiFilters = initAbiFilters;
function isCangjieModule(modulePlugin) {
    const needExecTargetServiceList = modulePlugin === null || modulePlugin === void 0 ? void 0 : modulePlugin.getNeedExecTargetServiceList();
    if (needExecTargetServiceList === undefined) {
        return false;
    }
    for (const target of needExecTargetServiceList) {
        if (Object.prototype.hasOwnProperty.call(target.getBuildOption(), constants_1.CANGJIE_OPTIONS)) {
            return true;
        }
    }
    return false;
}
exports.isCangjieModule = isCangjieModule;
function getDemandSrcPackages(rootTomlNames) {
    return constants_1.DEMAND_SRC_PACKAGES.filter(value => !rootTomlNames.has(value));
}
exports.getDemandSrcPackages = getDemandSrcPackages;
function getCjpmConfigPath(type) {
    const cjpmConfig = process.env.CJPM_CONFIG;
    if (cjpmConfig !== undefined && cjpmConfig !== null && cjpmConfig !== '') {
        return path_1.default.join(cjpmConfig, type);
    }
    const localAppData = (0, hvigor_imports_1.isWindows)() ? process.env.USERPROFILE : process.env.HOME;
    return localAppData === undefined ? path_1.default.join(constants_1.CJPM_DEFAULT_PATH, type) :
        path_1.default.join(localAppData, constants_1.CJPM_DEFAULT_PATH, type);
}
exports.getCjpmConfigPath = getCjpmConfigPath;
function getCustomCjpmArguments(args) {
    if (args === undefined) {
        return [];
    }
    if (typeof args === 'string') {
        const argsTrim = args.trim();
        if (argsTrim === '') {
            return [];
        }
        return [...argsTrim.split(/\s+/).filter(arg => arg !== '')];
    }
    return [...args].flatMap((arg) => String(arg).trim().split(/\s+/)).filter(arg => arg !== '');
}
exports.getCustomCjpmArguments = getCustomCjpmArguments;
function normalizeCjpmTomlPath(cangjieOptionPath, projectDir) {
    if (!cangjieOptionPath.endsWith(constants_1.CJPM_TOML_NAME)) {
        return '';
    }
    if (path_1.default.isAbsolute(cangjieOptionPath)) {
        return cangjieOptionPath;
    }
    else {
        return path_1.default.resolve(projectDir, cangjieOptionPath);
    }
}
exports.normalizeCjpmTomlPath = normalizeCjpmTomlPath;
function getDevecoSdkLocation(projectVersion, projectPath) {
    const otherXmlPath = path_1.default.join(cangjie_plugin_factory_1.ideaConfigPath, 'options', 'other.xml');
    if (!fs_1.default.existsSync(otherXmlPath)) {
        return '';
    }
    let fileContent = fs_1.default.readFileSync(otherXmlPath, 'utf-8');
    fileContent = fileContent.replaceAll('&quot;', '"');
    const lines = fileContent.split(/\r?\n/);
    const regex = /"cangjie\.seamless\.location"\s*:\s*"(?<location>[^"]+)"/;
    for (let i = 0; i < lines.length; i++) {
        const match = lines[i].match(regex);
        if (!match || !match.groups || !checkIsValid(match.groups.location)) {
            continue;
        }
        const seamlessLocation = path_1.default.join(match.groups.location, projectVersion.replaceAll('.', ''), 'tpc');
        if (!fs_1.default.existsSync(seamlessLocation)) {
            continue;
        }
        return seamlessLocation;
    }
    return '';
}
exports.getDevecoSdkLocation = getDevecoSdkLocation;
function compareVersionsPrefix(versionArrSrc, versionArrDest, prefixLength) {
    if (versionArrSrc.length < prefixLength || versionArrDest.length < prefixLength) {
        return false;
    }
    for (let i = 0; i < prefixLength; i++) {
        if (versionArrSrc[i] !== versionArrDest[i]) {
            return false;
        }
    }
    return true;
}
exports.compareVersionsPrefix = compareVersionsPrefix;
function compareVersionsUpTo(versionArrSrc, versionArrDest, length) {
    var _a, _b;
    for (let i = 0; i < length; i++) {
        const strSrc = (_a = versionArrSrc[i]) !== null && _a !== void 0 ? _a : '0';
        const strDest = (_b = versionArrDest[i]) !== null && _b !== void 0 ? _b : '0';
        let numSrc = parseInt(strSrc, 10);
        let numDest = parseInt(strDest, 10);
        if (isNaN(numSrc)) {
            numSrc = 0;
        }
        if (isNaN(numDest)) {
            numDest = 0;
        }
        if (numSrc > numDest) {
            return 1;
        }
        if (numSrc < numDest) {
            return -1;
        }
    }
    return 0;
}
exports.compareVersionsUpTo = compareVersionsUpTo;
//# sourceMappingURL=common-utils.js.map