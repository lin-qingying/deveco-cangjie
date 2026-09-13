"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValueInAbiEnum = exports.reportAbiError = exports.getTargetByAbi = exports.AbiTargetEnum = exports.AbiEnum = void 0;
const cangjie_logger_1 = require("../log/cangjie-logger");
var AbiEnum;
(function (AbiEnum) {
    AbiEnum["ARM64_V8A"] = "arm64-v8a";
    AbiEnum["X86_64"] = "x86_64";
})(AbiEnum = exports.AbiEnum || (exports.AbiEnum = {}));
var AbiTargetEnum;
(function (AbiTargetEnum) {
    AbiTargetEnum["ARM64_V8A"] = "aarch64-linux-ohos";
    AbiTargetEnum["X86_64"] = "x86_64-linux-ohos";
})(AbiTargetEnum = exports.AbiTargetEnum || (exports.AbiTargetEnum = {}));
const cangjieCpuAbiLogger = cangjie_logger_1.CangjieLogger.getLogger('cangjieCpuAbiEnum');
function getTargetByAbi(abi) {
    switch (abi) {
        case AbiEnum.ARM64_V8A:
            return AbiTargetEnum.ARM64_V8A;
        case AbiEnum.X86_64:
            return AbiTargetEnum.X86_64;
        default:
            reportAbiError(cangjieCpuAbiLogger, abi);
            return AbiTargetEnum.ARM64_V8A;
    }
}
exports.getTargetByAbi = getTargetByAbi;
function reportAbiError(logger, abi) {
    logger.printErrorExit('CANGJIE_ABI_FILTERS_ERROR', [abi]);
}
exports.reportAbiError = reportAbiError;
function isValueInAbiEnum(value, enumObj) {
    return Object.values(enumObj).includes(value);
}
exports.isValueInAbiEnum = isValueInAbiEnum;
//# sourceMappingURL=cangjie-cpu-abi-enum.js.map