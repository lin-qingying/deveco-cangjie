"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportModuleTypeError = exports.getModuleType = exports.ModuleTypeEnum = void 0;
const cangjie_logger_1 = require("../log/cangjie-logger");
var ModuleTypeEnum;
(function (ModuleTypeEnum) {
    ModuleTypeEnum["HAP"] = "hap";
    ModuleTypeEnum["HSP"] = "hsp";
    ModuleTypeEnum["HAR"] = "har";
})(ModuleTypeEnum = exports.ModuleTypeEnum || (exports.ModuleTypeEnum = {}));
const cangjieModuleTypesLogger = cangjie_logger_1.CangjieLogger.getLogger('cangjieModuleTypesEnum');
function getModuleType(moduleModel) {
    if (moduleModel.isHapModule()) {
        return ModuleTypeEnum.HAP;
    }
    else if (moduleModel.isHarModule()) {
        return ModuleTypeEnum.HAR;
    }
    else if (moduleModel.isHspModule()) {
        return ModuleTypeEnum.HSP;
    }
    else {
        reportModuleTypeError(cangjieModuleTypesLogger);
        return ModuleTypeEnum.HAP;
    }
}
exports.getModuleType = getModuleType;
function reportModuleTypeError(logger) {
    logger.printErrorExit('MODULE_TYPE_ERROR');
}
exports.reportModuleTypeError = reportModuleTypeError;
//# sourceMappingURL=module-types-enum.js.map