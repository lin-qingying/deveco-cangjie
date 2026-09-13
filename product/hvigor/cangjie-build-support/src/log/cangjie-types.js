"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ErrorCodeDescription = exports.ErrorCode = exports.CountryEnum = exports.ERROR_NOT_MATCH = exports.DEFAULT_ERROR_CODE = exports.SPLIT_TAG = exports.UNDEFINED_POS = exports.UNDEFINED_CAUSE = exports.UNDEFINED_DESC = exports.UNDEFINED_CODE = void 0;
exports.UNDEFINED_CODE = '00000000';
exports.UNDEFINED_DESC = '';
exports.UNDEFINED_CAUSE = 'Unknown';
exports.UNDEFINED_POS = '';
exports.SPLIT_TAG = '<HVIGOR_ERROR_SPLIT>';
exports.DEFAULT_ERROR_CODE = '00000';
exports.ERROR_NOT_MATCH = 'The error information does not match.';
var CountryEnum;
(function (CountryEnum) {
    CountryEnum["CN"] = "cn";
    CountryEnum["EN"] = "en";
})(CountryEnum = exports.CountryEnum || (exports.CountryEnum = {}));
;
var ErrorCode;
(function (ErrorCode) {
    ErrorCode["ERROR_00"] = "00";
    ErrorCode["ERROR_01"] = "01";
    ErrorCode["ERROR_02"] = "02";
    ErrorCode["ERROR_03"] = "03";
    ErrorCode["ERROR_04"] = "04";
    ErrorCode["ERROR_05"] = "05";
    ErrorCode["ERROR_06"] = "06";
    ErrorCode["ERROR_07"] = "07";
    ErrorCode["ERROR_08"] = "08";
})(ErrorCode = exports.ErrorCode || (exports.ErrorCode = {}));
// 将错误码映射到描述信息
exports.ErrorCodeDescription = {
    [ErrorCode.ERROR_00]: 'Unknown Error',
    [ErrorCode.ERROR_01]: 'Dependency Error',
    [ErrorCode.ERROR_02]: 'Script Error',
    [ErrorCode.ERROR_03]: 'Configuration Error',
    [ErrorCode.ERROR_04]: 'Not Found',
    [ErrorCode.ERROR_05]: 'Syntax Error',
    [ErrorCode.ERROR_06]: 'Specification Limit Violation',
    [ErrorCode.ERROR_07]: 'Permissions Error',
    [ErrorCode.ERROR_08]: 'Operation Error',
};
//# sourceMappingURL=cangjie-types.js.map