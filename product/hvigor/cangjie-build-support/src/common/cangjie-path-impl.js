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
exports.CangjiePathImpl = void 0;
const common_utils_1 = require("../utils/common-utils");
const cangjie_common_path_1 = require("./cangjie-common-path");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
const fs_1 = __importDefault(require("fs"));
const cangjie_logger_1 = require("../log/cangjie-logger");
const path_1 = __importDefault(require("path"));
const cangjie_plugin_factory_1 = require("../plugin/cangjie-plugin-factory");
const constants_1 = require("../constants/constants");
/**
 * Cangjie Path Info
 *
 * @since 2024/8/1
 */
class CangjiePathImpl extends cangjie_common_path_1.CangjieCommonPath {
    constructor(targetName, modulePathInfo, abi, sdkComponent, customCjpmArguments) {
        super(targetName, modulePathInfo, abi, customCjpmArguments);
        this.implLogger = cangjie_logger_1.CangjieLogger.getLogger(CangjiePathImpl.name);
        this._sdkComponent = sdkComponent;
    }
    getBuildEnvByAbi(tpcPath) {
        const env = {
            CANGJIE_HOME: this._sdkComponent.buildToolsPath,
            LD_LIBRARY_PATH: `${this._sdkComponent.runtimeLibPath}:${this._sdkComponent.toolsLib}${(0, common_utils_1.checkIsValid)(process.env.LD_LIBRARY_PATH) ? `:${process.env.LD_LIBRARY_PATH}` : ''}`,
            DEVECO_CANGJIE_HOME: this._sdkComponent.sdkRoot,
            AARCH64_LIBS: this._sdkComponent.aarch64OhosLibPath,
            AARCH64_MACRO_LIBS: this._sdkComponent.macroLibPath,
            AARCH64_KIT_LIBS: fs_1.default.existsSync(this._sdkComponent.aarch64KitPath) ? this._sdkComponent.aarch64KitPath : '',
            X86_64_OHOS_LIBS: this._sdkComponent.x86OhosLibPath,
            X86_64_OHOS_MACRO_LIBS: this._sdkComponent.macroLibPath,
            X86_64_OHOS_KIT_LIBS: fs_1.default.existsSync(this._sdkComponent.x86KitPath) ? this._sdkComponent.x86KitPath : '',
        };
        const tpcEnv = this.getTpcEnvPathByAbi(tpcPath);
        const configEnvs = this.getOtherConfigEnvs();
        return { ...env, ...tpcEnv, ...configEnvs };
    }
    getTpcEnvPathByAbi(tpcPath) {
        var _a, _b, _c, _d, _e, _f, _g;
        if (!(0, common_utils_1.checkIsValid)(tpcPath)) {
            const processEnv = process.env;
            return {
                AARCH64_TPC_LIBS: (_a = processEnv.AARCH64_TPC_LIBS) !== null && _a !== void 0 ? _a : '',
                X86_TPC_LIBS: (_b = processEnv.X86_TPC_LIBS) !== null && _b !== void 0 ? _b : '',
                X86_64_WIN_TPC_MACRO_LIBS: (_c = processEnv.X86_64_WIN_TPC_MACRO_LIBS) !== null && _c !== void 0 ? _c : '',
                AARCH64_DARWIN_TPC_MACRO_LIBS: (_d = processEnv.AARCH64_DARWIN_TPC_MACRO_LIBS) !== null && _d !== void 0 ? _d : '',
                X86_64_DARWIN_TPC_MACRO_LIBS: (_e = processEnv.X86_64_DARWIN_TPC_MACRO_LIBS) !== null && _e !== void 0 ? _e : '',
                AARCH64_SYSTEM_LIBS: (_f = processEnv.AARCH64_SYSTEM_LIBS) !== null && _f !== void 0 ? _f : '',
                X86_64_LINUX_TPC_MACRO_LIBS: (_g = processEnv.X86_64_LINUX_TPC_MACRO_LIBS) !== null && _g !== void 0 ? _g : '',
            };
        }
        return {
            AARCH64_TPC_LIBS: path_1.default.resolve(tpcPath, 'runtime', 'linux_ohos_aarch64_llvm', 'tpc'),
            X86_TPC_LIBS: path_1.default.resolve(tpcPath, 'runtime', 'linux_ohos_x86_64_llvm', 'tpc'),
            X86_64_WIN_TPC_MACRO_LIBS: path_1.default.resolve(tpcPath, 'build', 'x86_64-w64-mingw32', 'tpc'),
            AARCH64_DARWIN_TPC_MACRO_LIBS: path_1.default.resolve(tpcPath, 'build', 'darwin_aarch64_llvm', 'tpc'),
            X86_64_DARWIN_TPC_MACRO_LIBS: path_1.default.resolve(tpcPath, 'build', 'darwin_x86_64_llvm', 'tpc'),
            AARCH64_SYSTEM_LIBS: tpcPath,
            X86_64_LINUX_TPC_MACRO_LIBS: path_1.default.resolve(tpcPath, 'build', 'linux_x86_64_llvm', 'tpc'),
        };
    }
    getOtherConfigEnvs() {
        if (!(0, common_utils_1.checkIsValid)(cangjie_plugin_factory_1.ideaConfigPath) || !fs_1.default.existsSync(cangjie_plugin_factory_1.ideaConfigPath)) {
            return {};
        }
        const envFilePath = path_1.default.resolve(cangjie_plugin_factory_1.ideaConfigPath, constants_1.CJ_PLUGIN_CACHE_DIR, constants_1.CJ_ENV_CACHE_FILE);
        if (!fs_1.default.existsSync(envFilePath)) {
            return {};
        }
        try {
            const envContext = JSON.parse(fs_1.default.readFileSync(envFilePath, 'utf8'));
            if (!envContext.env || typeof envContext.env !== 'object') {
                return {};
            }
            return envContext.env;
        }
        catch (e) {
            this.implLogger.debug('Failed to read the Cangjie environment variable json file.');
            return {};
        }
    }
    getRuntimeOhosPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64RuntimeOhosLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86RuntimeOhosLib',
        }, 'aarch64RuntimeOhosLib');
    }
    getOhosLibsPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64OhosLibPath',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86OhosLibPath',
        }, 'aarch64OhosLibPath');
    }
    getKitLibsPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64KitPath',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86KitPath',
        }, 'aarch64KitPath');
    }
    getAsanRuntimeLibsPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64AsanRuntimeOhosLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86AsanRuntimeOhosLib',
        }, 'aarch64AsanRuntimeOhosLib');
    }
    getWrapperMockPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64WrapperMockLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86WrapperMockLib',
        }, 'aarch64WrapperMockLib');
    }
    getWrapperDiffPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64WrapperDiffLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86WrapperDiffLib',
        }, 'aarch64WrapperDiffLib');
    }
    getApiMockPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64ApiMockLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86ApiMockLib',
        }, 'aarch64ApiMockLib');
    }
    getApiCompatibilityByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64ApiCompatibility',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86ApiCompatibility',
        }, 'aarch64ApiCompatibility');
    }
    getApiCompatiblePathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64ApiCompatibleLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86ApiCompatibleLib',
        }, 'aarch64ApiCompatibleLib');
    }
    getRuntimeCompatibilityPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64RuntimeCompatibilityLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86RuntimeCompatibilityLib',
        }, 'aarch64RuntimeCompatibilityLib');
    }
    getRuntimeMockPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'aarch64RuntimeMockLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'x86RuntimeMockLib',
        }, 'aarch64RuntimeMockLib');
    }
    getEscapeWrapperMockPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'escapeAarch64WrapperMockLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'escapeX86WrapperMockLib',
        }, 'escapeAarch64WrapperMockLib');
    }
    getEscapeWrapperDiffPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'escapeAarch64WrapperDiffLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'escapeX86WrapperDiffLib',
        }, 'escapeAarch64WrapperDiffLib');
    }
    getEscapeApiMockPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'escapeAarch64ApiMockLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'escapeX86ApiMockLib',
        }, 'escapeAarch64ApiMockLib');
    }
    getEscapeRuntimeMockPathByAbi() {
        return this.getPathByAbi({
            [cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A]: 'escapeAarch64RuntimeMockLib',
            [cangjie_cpu_abi_enum_1.AbiEnum.X86_64]: 'escapeX86RuntimeMockLib',
        }, 'escapeAarch64RuntimeMockLib');
    }
    /**
     * Get property path by ABI mapping.
     * @param propMap - ABI to property name mapping
     * @param fallbackProperty - fallback property name when ABI not found (typically ARM64)
     */
    getPathByAbi(propMap, fallbackProperty) {
        const propertyName = propMap[this._abi];
        if (!propertyName) {
            (0, cangjie_cpu_abi_enum_1.reportAbiError)(this.implLogger, this._abi);
            return this._sdkComponent[fallbackProperty];
        }
        return this._sdkComponent[propertyName];
    }
}
exports.CangjiePathImpl = CangjiePathImpl;
//# sourceMappingURL=cangjie-path-impl.js.map