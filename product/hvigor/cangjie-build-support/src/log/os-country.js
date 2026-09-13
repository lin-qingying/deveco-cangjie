"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getOsLanguage = exports.countryEnum = void 0;
const child_process_1 = require("child_process");
const hvigor_imports_1 = require("../../types/hvigor-imports");
const WIN_CODE_CN = 2052;
var countryEnum;
(function (countryEnum) {
    countryEnum["CN"] = "cn";
    countryEnum["EN"] = "en";
})(countryEnum = exports.countryEnum || (exports.countryEnum = {}));
let countryCache;
/**
 * 获取系统语言
 */
function getOsLanguage() {
    if (countryCache) {
        return countryCache;
    }
    let local = countryEnum.CN;
    if ((0, hvigor_imports_1.isWindows)()) {
        local = getWinLocale();
    }
    else if ((0, hvigor_imports_1.isMac)()) {
        local = getMacLocale();
    }
    else {
        local = getLinuxLocale();
    }
    if (process.env['user.country']) {
        local = process.env['user.country'].toString() === 'CN' ? countryEnum.CN : countryEnum.EN;
    }
    countryCache = local;
    return local;
}
exports.getOsLanguage = getOsLanguage;
/**
 * windows系统执行 wmic os get locale
 */
function getWinLocale() {
    const result = (0, child_process_1.spawnSync)('wmic', ['os', 'get', 'locale']);
    if (result.status !== 0) {
        return countryEnum.CN;
    }
    const code = Number.parseInt(result.stdout.toString().replace('Locale', ''), 16);
    if (code === WIN_CODE_CN) {
        return countryEnum.CN;
    }
    return countryEnum.EN;
}
/**
 * mac系统执行 defaults read -globalDomain AppleLocale
 */
function getMacLocale() {
    const result = (0, child_process_1.spawnSync)('defaults', ['read', '-globalDomain', 'AppleLocale']);
    if (result.status !== 0) {
        return countryEnum.CN;
    }
    if (result.stdout.toString().indexOf('zh_CN') >= 0) {
        return countryEnum.CN;
    }
    return countryEnum.EN;
}
function getLinuxLocale() {
    var _a;
    const result = (0, child_process_1.spawnSync)('locale');
    if (result.status !== 0) {
        return countryEnum.CN;
    }
    const env = {};
    for (const definition of result.stdout.toString().split('\n')) {
        const [key, value] = definition.split('=');
        env[key] = (_a = value === null || value === void 0 ? void 0 : value.replace(/^"|"$/g, '')) !== null && _a !== void 0 ? _a : '';
    }
    const local = env.LC_ALL || env.LC_MESSAGES || env.LANG || env.LANGUAGE;
    if (local.indexOf('zh_CN') >= 0) {
        return countryEnum.CN;
    }
    return countryEnum.EN;
}
//# sourceMappingURL=os-country.js.map