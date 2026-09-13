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
exports.SdkCangjieComponent = void 0;
const path_1 = __importDefault(require("path"));
const hvigor_imports_1 = require("../../types/hvigor-imports");
const os_1 = __importDefault(require("os"));
const fs_1 = __importDefault(require("fs"));
/**
 * cangjie sdk instance
 *
 * @since 2024-01-14
 */
class SdkCangjieComponent {
    constructor(component) {
        this._sdkRoot = component.location;
        // api
        this._apiPath = path_1.default.resolve(this._sdkRoot, 'api');
        const apiLibPath = path_1.default.resolve(this._apiPath, 'lib');
        // aarch64
        const apiLibAarch64Path = path_1.default.join(apiLibPath, 'linux_ohos_aarch64_cjnative');
        this._aarch64OhosLibPath = path_1.default.join(apiLibAarch64Path, 'ohos');
        this._aarch64KitPath = path_1.default.join(apiLibAarch64Path, 'kit');
        // x86
        const apiLibX86Path = path_1.default.join(apiLibPath, 'linux_ohos_x86_64_cjnative');
        this._x86OhosLibPath = path_1.default.join(apiLibX86Path, 'ohos');
        this._x86KitPath = path_1.default.join(apiLibX86Path, 'kit');
        this._macroLibPath = path_1.default.join(this._apiPath, 'macro', 'ohos');
        // build-tools
        this._buildToolsPath = path_1.default.resolve(this._sdkRoot, 'build-tools');
        this._cjcPath = path_1.default.resolve(this._buildToolsPath, 'bin');
        this._toolsBin = path_1.default.resolve(this._buildToolsPath, 'tools', 'bin');
        this._toolsLib = path_1.default.resolve(this._buildToolsPath, 'tools', 'lib');
        // runtime
        this._runtimeLibPath = path_1.default.resolve(this._buildToolsPath, 'runtime', 'lib', this.getRuntimeLib());
        this._aarch64RuntimeOhosLib = path_1.default.resolve(this._buildToolsPath, 'runtime', 'lib', 'linux_ohos_aarch64_cjnative');
        this._x86RuntimeOhosLib = path_1.default.resolve(this._buildToolsPath, 'runtime', 'lib', 'linux_ohos_x86_64_cjnative');
        // asan
        this._aarch64AsanRuntimeOhosLib = path_1.default.resolve(this._aarch64RuntimeOhosLib, 'asan');
        this._x86AsanRuntimeOhosLib = path_1.default.resolve(this._x86RuntimeOhosLib, 'asan');
        // 6.0.0 api compatibility
        const compatibilityPath = path_1.default.resolve(this._sdkRoot, 'compatibility');
        const apiCompatibilityPath = path_1.default.resolve(compatibilityPath, 'api');
        this._aarch64ApiCompatibility = path_1.default.resolve(apiCompatibilityPath, 'linux_ohos_aarch64_cjnative');
        this._aarch64WrapperMockLib = path_1.default.resolve(this._aarch64ApiCompatibility, 'c_wrapper_mock');
        this._aarch64WrapperDiffLib = path_1.default.resolve(this._aarch64ApiCompatibility, 'c_wrapper_diff');
        this._aarch64ApiMockLib = path_1.default.resolve(this._aarch64ApiCompatibility, 'api_mock');
        this._aarch64ApiCompatibleLib = path_1.default.resolve(this._aarch64ApiCompatibility, 'api_compatible');
        this._x86ApiCompatibility = path_1.default.resolve(apiCompatibilityPath, 'linux_ohos_x86_64_cjnative');
        this._x86WrapperMockLib = path_1.default.resolve(this._x86ApiCompatibility, 'c_wrapper_mock');
        this._x86WrapperDiffLib = path_1.default.resolve(this._x86ApiCompatibility, 'c_wrapper_diff');
        this._x86ApiMockLib = path_1.default.resolve(this._x86ApiCompatibility, 'api_mock');
        this._x86ApiCompatibleLib = path_1.default.resolve(this._x86ApiCompatibility, 'api_compatible');
        //  6.0.0 std compatibility
        const runtimeCompatibilityPath = path_1.default.resolve(compatibilityPath, 'runtime');
        this._aarch64RuntimeCompatibilityLib = path_1.default.resolve(runtimeCompatibilityPath, 'linux_ohos_aarch64_cjnative');
        this._x86RuntimeCompatibilityLib = path_1.default.resolve(runtimeCompatibilityPath, 'linux_ohos_x86_64_cjnative');
        const runtimeLibCompatibilityPath = path_1.default.resolve(compatibilityPath, 'runtime', 'lib');
        this._aarch64RuntimeMockLib =
            path_1.default.resolve(runtimeLibCompatibilityPath, 'linux_ohos_aarch64_cjnative', 'runtime_mock');
        this._x86RuntimeMockLib = path_1.default.resolve(runtimeLibCompatibilityPath, 'linux_ohos_x86_64_cjnative', 'runtime_mock');
        // compatible sdk
        this._escapeAarch64WrapperMockLib = path_1.default.resolve(apiLibAarch64Path, 'c_wrapper_mock');
        this._escapeAarch64WrapperDiffLib = path_1.default.resolve(apiLibAarch64Path, 'c_wrapper_diff');
        this._escapeAarch64ApiMockLib = path_1.default.resolve(apiLibAarch64Path, 'api_mock');
        this._escapeX86WrapperMockLib = path_1.default.resolve(apiLibX86Path, 'c_wrapper_mock');
        this._escapeX86WrapperDiffLib = path_1.default.resolve(apiLibX86Path, 'c_wrapper_diff');
        this._escapeX86ApiMockLib = path_1.default.resolve(apiLibX86Path, 'api_mock');
        this._escapeAarch64RuntimeMockLib = path_1.default.resolve(this._aarch64RuntimeOhosLib, 'runtime_mock');
        this._escapeX86RuntimeMockLib = path_1.default.resolve(this._x86RuntimeOhosLib, 'runtime_mock');
        this._diffDependsJsonPath = path_1.default.resolve(apiLibPath, 'so_dependencies.json');
        this._isEscapeSdk = fs_1.default.existsSync(this._escapeAarch64WrapperMockLib);
    }
    get buildToolsPath() {
        return this._buildToolsPath;
    }
    get toolsBin() {
        return this._toolsBin;
    }
    get toolsLib() {
        return this._toolsLib;
    }
    get apiPath() {
        return this._apiPath;
    }
    get sdkRoot() {
        return this._sdkRoot;
    }
    get runtimeLibPath() {
        return this._runtimeLibPath;
    }
    get aarch64RuntimeOhosLib() {
        return this._aarch64RuntimeOhosLib;
    }
    get x86RuntimeOhosLib() {
        return this._x86RuntimeOhosLib;
    }
    get aarch64AsanRuntimeOhosLib() {
        return this._aarch64AsanRuntimeOhosLib;
    }
    get x86AsanRuntimeOhosLib() {
        return this._x86AsanRuntimeOhosLib;
    }
    get cjcPath() {
        return this._cjcPath;
    }
    get aarch64OhosLibPath() {
        return this._aarch64OhosLibPath;
    }
    get aarch64KitPath() {
        return this._aarch64KitPath;
    }
    get x86OhosLibPath() {
        return this._x86OhosLibPath;
    }
    get x86KitPath() {
        return this._x86KitPath;
    }
    get macroLibPath() {
        return this._macroLibPath;
    }
    get aarch64ApiCompatibility() {
        return this._aarch64ApiCompatibility;
    }
    get x86ApiCompatibility() {
        return this._x86ApiCompatibility;
    }
    get aarch64WrapperMockLib() {
        return this._aarch64WrapperMockLib;
    }
    get x86WrapperMockLib() {
        return this._x86WrapperMockLib;
    }
    get aarch64WrapperDiffLib() {
        return this._aarch64WrapperDiffLib;
    }
    get x86WrapperDiffLib() {
        return this._x86WrapperDiffLib;
    }
    get aarch64ApiMockLib() {
        return this._aarch64ApiMockLib;
    }
    get x86ApiMockLib() {
        return this._x86ApiMockLib;
    }
    get aarch64ApiCompatibleLib() {
        return this._aarch64ApiCompatibleLib;
    }
    get x86ApiCompatibleLib() {
        return this._x86ApiCompatibleLib;
    }
    get aarch64RuntimeCompatibilityLib() {
        return this._aarch64RuntimeCompatibilityLib;
    }
    get x86RuntimeCompatibilityLib() {
        return this._x86RuntimeCompatibilityLib;
    }
    get aarch64RuntimeMockLib() {
        return this._aarch64RuntimeMockLib;
    }
    get x86RuntimeMockLib() {
        return this._x86RuntimeMockLib;
    }
    get escapeAarch64WrapperMockLib() {
        return this._escapeAarch64WrapperMockLib;
    }
    get escapeAarch64WrapperDiffLib() {
        return this._escapeAarch64WrapperDiffLib;
    }
    get escapeAarch64ApiMockLib() {
        return this._escapeAarch64ApiMockLib;
    }
    get escapeX86WrapperMockLib() {
        return this._escapeX86WrapperMockLib;
    }
    get escapeX86WrapperDiffLib() {
        return this._escapeX86WrapperDiffLib;
    }
    get escapeX86ApiMockLib() {
        return this._escapeX86ApiMockLib;
    }
    get escapeAarch64RuntimeMockLib() {
        return this._escapeAarch64RuntimeMockLib;
    }
    get escapeX86RuntimeMockLib() {
        return this._escapeX86RuntimeMockLib;
    }
    get diffDependsJsonPath() {
        return this._diffDependsJsonPath;
    }
    get isEscapeSdk() {
        return this._isEscapeSdk;
    }
    getRuntimeLib() {
        if ((0, hvigor_imports_1.isWindows)()) {
            return 'windows_x86_64_cjnative';
        }
        else if ((0, hvigor_imports_1.isLinux)()) {
            if (os_1.default.arch() === 'arm64') {
                return 'linux_aarch64_cjnative';
            }
            else {
                return 'linux_x86_64_cjnative';
            }
        }
        else if ((0, hvigor_imports_1.isMac)()) {
            if (os_1.default.arch() === 'arm64') {
                return 'darwin_aarch64_cjnative';
            }
            else {
                return 'darwin_x86_64_cjnative';
            }
        }
        else {
            return '';
        }
    }
}
exports.SdkCangjieComponent = SdkCangjieComponent;
//# sourceMappingURL=sdk-cangjie-component.js.map