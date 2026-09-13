"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CangjieLogger = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_adaptor_error_1 = require("./cangjie-adaptor-error");
const cangjie_types_1 = require("./cangjie-types");
const cangjie_error_info_1 = require("./cangjie-error-info");
const cangjie_error_common_adapter_1 = require("./cangjie-error-common-adapter");
const cangjie_error_adaptor_1 = require("./cangjie-error-adaptor");
/**
 * cangjie日志的适配器
 *
 * @since 2025-03-15
 */
class CangjieLogger extends hvigor_imports_1.OhosLogger {
    constructor(category) {
        super(category);
    }
    /**
     * 获取对于类别的HvigorLogger实例
     *
     * @param {string} category 默认是default
     * @return {HvigorLogger}
     */
    static getLogger(category) {
        return new CangjieLogger(category);
    }
    /**
     * 三段式打印错误信息(阻塞构建)
     * @param errorId 错误码表文件(如：hvigor.json)中的key
     * @param messages message格式化字符串
     * @param solutions solutions格式化字符串，二维数组，每一行对应solution中的一行
     */
    printErrorExit(errorId, messages, solutions) {
        const errorAdaptor = this.formatCjErrorAdaptor(errorId, messages, solutions);
        const errorMessage = this.combinePhase(errorAdaptor.getErrorMessage());
        throw new cangjie_adaptor_error_1.CangjieAdaptorError(errorMessage);
    }
    /**
     * 将传入的object对象 实例化成三段是
     * @param adaptorErrorMessage 不传description时，错误码描述信息按类别展示
     * @returns {string}
     */
    combinePhase(adaptorErrorMessage) {
        if (adaptorErrorMessage.solutions) {
            const error = {
                code: adaptorErrorMessage.code,
                cause: adaptorErrorMessage.message,
                position: '',
                solutions: adaptorErrorMessage.solutions,
                moreInfo: adaptorErrorMessage.moreInfo,
                description: '',
            };
            let errorTypeCode;
            if (error.code !== undefined) {
                errorTypeCode = this.getErrorTypeCodeFromErrorCode(error.code);
            }
            if (errorTypeCode) {
                const errorCodeDescription = cangjie_types_1.ErrorCodeDescription[errorTypeCode];
                error.description = errorCodeDescription !== null && errorCodeDescription !== void 0 ? errorCodeDescription : error.description;
            }
            const errorInfo = this.getRealError(error);
            const hvigorErrorCommonAdapter = new cangjie_error_common_adapter_1.CangjieErrorCommonAdapter();
            return hvigorErrorCommonAdapter.combinePhase(errorInfo);
        }
        return adaptorErrorMessage.message;
    }
    /**
     * 从错误码截取错误归属码
     * @param {string} errorCode
     * @returns {string}
     */
    getErrorTypeCodeFromErrorCode(errorCode) {
        if (!errorCode || errorCode.length < 5) {
            return '';
        }
        return errorCode.slice(3, 5);
    }
    /**
     * 将传入的object对象 实例化成HvigorErrorInfo
     * @param error
     * @returns
     */
    getRealError(error) {
        if (error instanceof cangjie_error_info_1.CangjieErrorDetail) {
            return error;
        }
        else {
            return new cangjie_error_info_1.CangjieErrorDetail({
                code: (error === null || error === void 0 ? void 0 : error.code) || cangjie_types_1.UNDEFINED_CODE,
                cause: (error === null || error === void 0 ? void 0 : error.cause) || cangjie_types_1.UNDEFINED_CAUSE,
                description: (error === null || error === void 0 ? void 0 : error.description) || cangjie_types_1.UNDEFINED_DESC,
                position: (error === null || error === void 0 ? void 0 : error.position) || cangjie_types_1.UNDEFINED_POS,
                solutions: (error === null || error === void 0 ? void 0 : error.solutions) || [],
                moreInfo: error === null || error === void 0 ? void 0 : error.moreInfo,
            });
        }
    }
    getCjAdaptor(errorId) {
        return new cangjie_error_adaptor_1.CangjieErrorAdaptor(errorId);
    }
    formatCjErrorAdaptor(errorId, messages, solutions) {
        let errorAdaptor = this.getCjAdaptor(errorId);
        if (messages) {
            errorAdaptor = errorAdaptor.formatMessage(...messages);
        }
        if (solutions) {
            solutions.forEach((args, index) => {
                errorAdaptor = errorAdaptor.formatSolutions(index, ...args);
            });
        }
        return errorAdaptor;
    }
}
exports.CangjieLogger = CangjieLogger;
//# sourceMappingURL=cangjie-logger.js.map