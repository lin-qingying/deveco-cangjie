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
exports.MoveCangjieLibs = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const path_1 = __importDefault(require("path"));
const cangjie_task_names_1 = require("./cangjie-task-names");
const fs_1 = __importDefault(require("fs"));
const common_utils_1 = require("../utils/common-utils");
const cangjie_common_path_1 = require("../common/cangjie-common-path");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
const cangjie_logger_1 = require("../log/cangjie-logger");
/**
 * move cangjie libs
 *
 * @since 2024/4/13
 */
class MoveCangjieLibs extends hvigor_imports_1.OhosHapTask {
    constructor(taskService) {
        super(taskService, cangjie_task_names_1.CangjieTaskNames.MOVE_CANGJIE_LIBS);
        this.logger = cangjie_logger_1.CangjieLogger.getLogger(MoveCangjieLibs.name);
    }
    declareInputFiles() {
        return new hvigor_imports_1.FileSet();
    }
    declareOutputFiles() {
        if (!this.pathInfo.getIntermediatesProcessLibs()) {
            return new hvigor_imports_1.FileSet();
        }
        return new hvigor_imports_1.FileSet().addEntry(this.pathInfo.getIntermediatesProcessLibs(), { isDirectory: true });
    }
    taskShouldDo() {
        return this.moduleModel !== undefined && this.moduleModel.getApiType() === hvigor_imports_1.ApiType.STAGE;
    }
    initTaskDepends() {
        this.declareDepends(hvigor_imports_1.TaskNames.Task.PROCESS_LIB.name);
    }
    async doTaskAction() {
        if (this.moduleModel.isHarModule() && !hvigor_imports_1.InjectUtil.isOhosTest()) {
            return;
        }
        for (const key in cangjie_cpu_abi_enum_1.AbiEnum) {
            if (!Object.prototype.hasOwnProperty.call(cangjie_cpu_abi_enum_1.AbiEnum, key)) {
                continue;
            }
            const abiFilter = cangjie_cpu_abi_enum_1.AbiEnum[key];
            const cangjiePathImpl = new cangjie_common_path_1.CangjieCommonPath(this.targetName, this.pathInfo, abiFilter);
            await (0, common_utils_1.retry)(() => this.moveHarBinLibs(cangjiePathImpl));
        }
    }
    async moveHarBinLibs(cangjieCommonPath) {
        const processBinLibs = cangjieCommonPath.getIntermediatesProcessBinLibs();
        if (!fs_1.default.existsSync(processBinLibs)) {
            return;
        }
        const processLibs = cangjieCommonPath.getIntermediatesProcessLibs();
        const files = fs_1.default.readdirSync(processBinLibs);
        for (const file of files) {
            const filePath = path_1.default.join(processBinLibs, file);
            if (fs_1.default.statSync(filePath).isDirectory()) {
                await (0, cangjie_file_util_1.copyLibsCommon)(filePath, processLibs);
            }
        }
        for (const file of files) {
            const filePath = path_1.default.join(processBinLibs, file);
            if (!fs_1.default.statSync(filePath).isDirectory()) {
                await (0, cangjie_file_util_1.linkFile)(filePath, path_1.default.resolve(processLibs, file));
            }
        }
        fs_1.default.rmSync(processBinLibs, { recursive: true, force: true, maxRetries: 3 });
    }
}
exports.MoveCangjieLibs = MoveCangjieLibs;
//# sourceMappingURL=move-cangjie-libs.js.map