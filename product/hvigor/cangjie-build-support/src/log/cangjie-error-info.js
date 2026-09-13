"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CangjieErrorDetail = void 0;
const cangjie_types_1 = require("./cangjie-types");
/**
 * cangjie的错误信息描述类。
 * 提供数据的输入、校验、获取。
 */
class CangjieErrorDetail {
    constructor(errorInfo) {
        this.solutions = [];
        if (errorInfo) {
            this.code = errorInfo.code;
            this.description = errorInfo.description;
            this.cause = errorInfo.cause;
            this.position = errorInfo.position;
            this.solutions = errorInfo.solutions;
            this.moreInfo = errorInfo.moreInfo;
        }
        else {
            this.code = cangjie_types_1.UNDEFINED_CODE;
            this.description = cangjie_types_1.UNDEFINED_DESC;
            this.cause = cangjie_types_1.UNDEFINED_CAUSE;
            this.position = cangjie_types_1.UNDEFINED_POS;
        }
    }
    getCode() {
        return this.code;
    }
    getDescription() {
        return this.description;
    }
    getCause() {
        return this.cause;
    }
    getPosition() {
        return this.position;
    }
    getSolutions() {
        return this.solutions;
    }
    getMoreInfo() {
        return this.moreInfo;
    }
    /**
     * 校验HvigorErrorInfo数据是否合法
     * @returns
     */
    checkInfo() {
        return this.checkCode() && this.checkCause();
    }
    /**
     * 校验错误码的8位数字组成的字符串
     * @returns
     */
    checkCode() {
        if (!this.code) {
            return false;
        }
        if (this.code.length !== 8) {
            return false;
        }
        const exp = /[0-9]{8}/g;
        if (exp.test(this.code)) {
            return true;
        }
        else {
            return false;
        }
    }
    /**
     * 校验错误原因是否存在
     * @returns
     */
    checkCause() {
        if (!this.cause) {
            return false;
        }
        if (this.code === cangjie_types_1.UNDEFINED_CODE) {
            return this.cause === cangjie_types_1.UNDEFINED_CAUSE;
        }
        return this.cause !== '' && this.cause !== undefined && this.cause !== null;
    }
}
exports.CangjieErrorDetail = CangjieErrorDetail;
//# sourceMappingURL=cangjie-error-info.js.map