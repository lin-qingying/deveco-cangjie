"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidateRegExp = exports.DefaultTargetConst = exports.CommonConst = void 0;
class CommonConst {
}
exports.CommonConst = CommonConst;
CommonConst.PACKAGE_JSON = 'package.json';
CommonConst.OH_PACKAGE_JSON5 = 'oh-package.json5';
CommonConst.OH_MODULES = 'oh_modules';
CommonConst.PROFILE_JSON5 = 'build-profile.json5';
CommonConst.MODULE_JSON = 'module.json';
CommonConst.MODULE_JSON5 = 'module.json5';
CommonConst.CONFIG_JSON = 'config.json';
CommonConst.APP_CONFIG = 'app.json5';
CommonConst.APP_SCOPE = 'AppScope';
class DefaultTargetConst {
}
exports.DefaultTargetConst = DefaultTargetConst;
DefaultTargetConst.DEFAULT_TARGET = 'default';
DefaultTargetConst.OHOS_TEST_TARGET = 'ohosTest';
class ValidateRegExp {
}
exports.ValidateRegExp = ValidateRegExp;
ValidateRegExp.RELATIVE_PATH_REG_EXP = /\.{1,2}\/.*$/;
ValidateRegExp.STARTUP_TASK_SRC_ENTRY_REG_EXP = /^.(ets|ts|js)$/;
//# sourceMappingURL=common-const.js.map