"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CangjieAdaptorError = void 0;
class CangjieAdaptorError extends Error {
    constructor(message) {
        super(message);
        this.name = CangjieAdaptorError.NAME;
    }
}
exports.CangjieAdaptorError = CangjieAdaptorError;
CangjieAdaptorError.NAME = 'AdaptorError';
//# sourceMappingURL=cangjie-adaptor-error.js.map