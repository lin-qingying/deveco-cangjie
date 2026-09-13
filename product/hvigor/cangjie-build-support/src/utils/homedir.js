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
var _a, _b, _c;
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHomedir = void 0;
const os_1 = __importDefault(require("os"));
const home = process.env.HOME;
const user = (_c = (_b = (_a = process.env.LOGNAME) !== null && _a !== void 0 ? _a : process.env.USER) !== null && _b !== void 0 ? _b : process.env.LNAME) !== null && _c !== void 0 ? _c : process.env.USERNAME;
function getHomedir() {
    if (os_1.default.homedir) {
        return os_1.default.homedir();
    }
    if (process.platform === 'win32') {
        return win32HomeDir();
    }
    if (process.platform === 'darwin') {
        return darwinHomeDir();
    }
    if (process.platform === 'linux') {
        return linuxHomeDir();
    }
    return home !== null && home !== void 0 ? home : null;
}
exports.getHomedir = getHomedir;
function win32HomeDir() {
    var _a, _b, _c;
    let candidate;
    if (process.env.HOMEDRIVE && process.env.HOMEPATH) {
        candidate = process.env.HOMEDRIVE + process.env.HOMEPATH;
    }
    return (_c = (_b = (_a = process.env.USERPROFILE) !== null && _a !== void 0 ? _a : candidate) !== null && _b !== void 0 ? _b : home) !== null && _c !== void 0 ? _c : null;
}
function darwinHomeDir() {
    return home !== null && home !== void 0 ? home : (user ? `/Users/${user}` : null);
}
function linuxHomeDir() {
    const userDirTemp = user ? `/home/${user}` : null;
    return home !== null && home !== void 0 ? home : (process.getuid() === 0 ? '/root' : userDirTemp);
}
//# sourceMappingURL=homedir.js.map