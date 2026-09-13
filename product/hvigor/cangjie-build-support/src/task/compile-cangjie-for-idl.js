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
exports.CompileCangjieForIdl = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_task_names_1 = require("./cangjie-task-names");
const abstract_compile_cangjie_1 = require("./abstract-compile-cangjie");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const cangjie_common_path_1 = require("../common/cangjie-common-path");
const cangjie_logger_1 = require("../log/cangjie-logger");
/**
 * compile cangjie for idl task
 *
 * @since 2024/1/6
 */
class CompileCangjieForIdl extends abstract_compile_cangjie_1.AbstractCompileCangjie {
    constructor(taskService) {
        super(taskService, { ...cangjie_task_names_1.CangjieTaskNames.COMPILE_CANGJIE_FOR_IDL, name: `${cangjie_task_names_1.CangjieTaskNames.COMPILE_CANGJIE_FOR_IDL.name}` });
        this.ccfiLogger = cangjie_logger_1.CangjieLogger.getLogger(CompileCangjieForIdl.name);
    }
    async doTaskAction() {
        this.initCangjieSdk();
        const abiFilter = this.abiFilters[0];
        const cangjieCommonPath = new cangjie_common_path_1.CangjieCommonPath(this.targetName, this.pathInfo, abiFilter, this.customCjpmArguments);
        this.clearIdlFiles(cangjieCommonPath);
        this.abiFilters = [abiFilter];
        await this.executeCangjieCompile(true);
    }
    clearIdlFiles(cangjieCommonPath) {
        if (this.sdkCangjieComponent === undefined) {
            return;
        }
        // delete d.ts
        const libIdlPath = path_1.default.resolve(this.cjSource, (0, cangjie_file_util_1.readTomlSrcDir)((0, cangjie_file_util_1.readTomlContent)(this.cjpmTomlPath, this.ccfiLogger)), 'ark_interop_api');
        if (fs_1.default.existsSync(libIdlPath)) {
            (0, cangjie_file_util_1.deleteExtensionFiles)(libIdlPath, '.d.ts');
        }
        // delete cangjie build
        hvigor_imports_1.FileUtilOhos.deleteFile(cangjieCommonPath.getIntermediatesCjBuildTarget());
    }
    /**
     * Copying Cangjie Compiled Products to the Target Directory
     * @protected
     */
    async copyResultFile(cangjiePathImpl, dependsEnv, tomlName) {
        // do nothing
    }
    async copyDemandLibsCommon(cangjiePathImpl, tomlName, moduleConfigTomlName) {
        // do nothing
    }
}
exports.CompileCangjieForIdl = CompileCangjieForIdl;
//# sourceMappingURL=compile-cangjie-for-idl.js.map