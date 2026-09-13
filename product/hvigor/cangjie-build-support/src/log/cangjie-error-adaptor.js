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
exports.CangjieErrorAdaptor = void 0;
const cangjie_types_1 = require("./cangjie-types");
const path_1 = __importDefault(require("path"));
const cangjie_error_1 = require("./cangjie-error");
/**
 * hvigor的适配器
 */
class CangjieErrorAdaptor {
    constructor(value, field = 'id') {
        this._hvigorError = new cangjie_error_1.CangjieError(this.getErrorCodeJsonPath(), { field, value });
    }
    getErrorMessage() {
        var _a;
        return {
            timestamp: this._hvigorError.timestamp,
            id: this._hvigorError.id,
            code: this._hvigorError.code,
            originMessage: this._hvigorError.originMessage,
            originSolutions: this._hvigorError.originSolutions,
            moreInfo: this._hvigorError.moreInfo,
            stack: this._hvigorError.stack,
            message: (_a = this._hvigorError.message) !== null && _a !== void 0 ? _a : cangjie_types_1.ERROR_NOT_MATCH,
            solutions: this._hvigorError.solutions,
            checkMessage: this._hvigorError.checkMessage,
        };
    }
    getErrorCodeJsonPath() {
        return [path_1.default.resolve(__dirname, '../../res/error/cangjie-build-msg.json')];
    }
    formatMessage(...args) {
        this._hvigorError.formatMessage(...args);
        return this;
    }
    formatSolutions(index, ...args) {
        this._hvigorError.formatSolutions(index, ...args);
        return this;
    }
}
exports.CangjieErrorAdaptor = CangjieErrorAdaptor;
//# sourceMappingURL=cangjie-error-adaptor.js.map