"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BitUpdateFlagUtils = exports.BitUpdateFlag = void 0;
var BitUpdateFlag;
(function (BitUpdateFlag) {
    BitUpdateFlag[BitUpdateFlag["NONE"] = 0] = "NONE";
    BitUpdateFlag[BitUpdateFlag["FIRST"] = 1] = "FIRST";
    BitUpdateFlag[BitUpdateFlag["SECOND"] = 2] = "SECOND";
    BitUpdateFlag[BitUpdateFlag["THIRD"] = 4] = "THIRD";
})(BitUpdateFlag = exports.BitUpdateFlag || (exports.BitUpdateFlag = {}));
/**
 * 通用工具函数
 */
class BitUpdateFlagUtils {
    /**
     * 设置（可以一次设置多位）
     * @param {BitUpdateFlag} src
     * @param {BitUpdateFlag} flags
     * @returns {BitUpdateFlag}
     */
    static set(src, ...flags) {
        return flags.reduce((acc, f) => acc | f, src);
    }
    /**
     * 清除（可以一次清除多位）
     * @param {BitUpdateFlag} src
     * @param {BitUpdateFlag} flags
     * @returns {BitUpdateFlag}
     */
    static clear(src, ...flags) {
        return flags.reduce((acc, f) => acc & ~f, src);
    }
    /**
     *  取反（toggle）
     * @param {BitUpdateFlag} src
     * @param {BitUpdateFlag} flags
     * @returns {BitUpdateFlag}
     */
    static toggle(src, ...flags) {
        return flags.reduce((acc, f) => acc ^ f, src);
    }
    /**
     * 判断是否全部包含（AND 检测）
     * @param {BitUpdateFlag} src
     * @param {BitUpdateFlag} flag
     * @returns {boolean}
     */
    static has(src, flag) {
        return (src & flag) === flag;
    }
}
exports.BitUpdateFlagUtils = BitUpdateFlagUtils;
//# sourceMappingURL=bit-update-flag.js.map