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
exports.isMac = exports.isLinux = exports.isWindows = void 0;
const os_1 = __importDefault(require("os"));
const WINDOWS_OS_NAME = 'Windows_NT';
const LINUX_OS_NAME = 'Linux';
const MAC_OS_NAME = 'Darwin';
function isWindows() {
    return os_1.default.type() === WINDOWS_OS_NAME;
}
exports.isWindows = isWindows;
function isLinux() {
    return os_1.default.type() === LINUX_OS_NAME;
}
exports.isLinux = isLinux;
function isMac() {
    return os_1.default.type() === MAC_OS_NAME;
}
exports.isMac = isMac;
//# sourceMappingURL=system-util.js.map