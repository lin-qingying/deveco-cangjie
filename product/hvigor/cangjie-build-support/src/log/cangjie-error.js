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
exports.CangjieError = void 0;
const util_1 = __importDefault(require("util"));
const cangjie_types_1 = require("./cangjie-types");
const fs_1 = __importDefault(require("fs"));
/**
 * cangjie的报错
 */
class CangjieError {
    constructor(errorJsonPaths, matchOptions) {
        this._timestamp = new Date();
        this._errorJsonPaths = errorJsonPaths;
        this._matchOptions = matchOptions;
        this._errorInfo = this.findErrorInfo();
        if (this._errorInfo) {
            this._id = this._errorInfo.id;
            this._code = this._errorInfo.code;
            this._moreInfo = this._errorInfo.moreInfo;
            this._checkMessage = this._errorInfo.checkMessage;
            this._solutions = this._errorInfo.solutions;
            this._originMessage = this._errorInfo.message;
            this._message = this._errorInfo.message;
            this._originSolutions = this._errorInfo.solutions;
        }
        else {
            this._code = cangjie_types_1.DEFAULT_ERROR_CODE;
        }
    }
    get originMessage() {
        return this._originMessage;
    }
    get originSolutions() {
        return this._originSolutions;
    }
    get timestamp() {
        return this._timestamp;
    }
    get errorJsonPaths() {
        return this._errorJsonPaths;
    }
    get id() {
        return this._id;
    }
    get message() {
        return this._message;
    }
    get solutions() {
        return this._solutions;
    }
    get moreInfo() {
        return this._moreInfo;
    }
    get code() {
        return this._code;
    }
    get stack() {
        return this._stack;
    }
    get checkMessage() {
        return this._checkMessage;
    }
    get errorInfo() {
        return this._errorInfo;
    }
    set id(value) {
        this._id = value;
    }
    set message(value) {
        this._message = value;
    }
    set solutions(value) {
        this._solutions = value;
    }
    set moreInfo(value) {
        this._moreInfo = value;
    }
    set code(value) {
        this._code = value;
    }
    set stack(value) {
        this._stack = value;
    }
    set checkMessage(value) {
        this._checkMessage = value;
    }
    formatMessage(...args) {
        if (this.originMessage) {
            this._message = util_1.default.format(this._originMessage, ...args);
        }
    }
    formatSolutions(index, ...args) {
        var _a;
        if (((_a = this._originSolutions) === null || _a === void 0 ? void 0 : _a[index]) && this._solutions) {
            this._solutions[index] = util_1.default.format(this._originSolutions[index], ...args);
        }
    }
    /**
     * 是否从json文件中匹配到错误信息
     * @returns {boolean}
     */
    isMatchSuccess() {
        return !!this._errorInfo;
    }
    findErrorInfo() {
        return this.match(this._matchOptions);
    }
    /**
     * 查找错误信息
     */
    match(matchOptions) {
        if (!CangjieError.validFields.includes(matchOptions.field) || !matchOptions.value) {
            return undefined;
        }
        if (matchOptions.field === 'id') {
            return this.matchById(matchOptions.value);
        }
        return this.matchByField(matchOptions);
    }
    /**
     * 通过field字段匹配错误信息
     */
    matchByField(matchOptions) {
        const errorInfoJson = this.getErrorInfoJson();
        if (!errorInfoJson) {
            return undefined;
        }
        for (const key of Object.keys(errorInfoJson)) {
            const errorInfo = errorInfoJson[key];
            // 通过checkMessage匹配错误信息时，value是完整的错误信息
            if (matchOptions.field === 'checkMessage') {
                if (errorInfo.checkMessage && matchOptions.value.includes(errorInfo.checkMessage)) {
                    return this.putIdIntoErrorInfo(key, errorInfoJson[key]);
                }
            }
            else if (matchOptions.value === errorInfo[matchOptions.field]) {
                return this.putIdIntoErrorInfo(key, errorInfoJson[key]);
            }
        }
        return undefined;
    }
    /**
     * 通过标识匹配错误信息
     */
    matchById(id) {
        const errorInfoJson = this.getErrorInfoJson();
        return this.putIdIntoErrorInfo(id, errorInfoJson === null || errorInfoJson === void 0 ? void 0 : errorInfoJson[id]);
    }
    putIdIntoErrorInfo(id, errorInfo) {
        if (errorInfo) {
            return { ...errorInfo, id };
        }
        return undefined;
    }
    /**
     * 获取json文件对象
     */
    getErrorInfoJson() {
        if (this._errorJsonPaths.length) {
            return this._errorJsonPaths.reduce((pre, path) => ({ ...pre, ...this.getJsonObj(path) }), {});
        }
        else {
            return undefined;
        }
    }
    getJsonObj(jsonPath, encodingStr = 'utf-8') {
        if (!fs_1.default.existsSync(jsonPath)) {
            return undefined;
        }
        const text = fs_1.default.readFileSync(jsonPath, { encoding: encodingStr });
        try {
            return JSON.parse(text);
        }
        catch (e) {
            return undefined;
        }
    }
}
exports.CangjieError = CangjieError;
CangjieError.validFields = ['id', 'checkMessage', 'code']; // 匹配错误信息支持的字段
//# sourceMappingURL=cangjie-error.js.map