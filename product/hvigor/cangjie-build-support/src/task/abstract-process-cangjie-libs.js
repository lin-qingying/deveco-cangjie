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
exports.AbstractProcessCangjieLibs = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const base_cangjie_task_1 = require("./base-cangjie-task");
const fs_1 = __importDefault(require("fs"));
const cangjie_common_path_1 = require("../common/cangjie-common-path");
const cangjie_logger_1 = require("../log/cangjie-logger");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
/**
 * process cangjie libs task
 *
 * @since 2024/5/6
 */
class AbstractProcessCangjieLibs extends base_cangjie_task_1.BaseCangjieTask {
    constructor(taskService, taskDetails) {
        super(taskService, taskDetails);
        this.apclLogger = cangjie_logger_1.CangjieLogger.getLogger(AbstractProcessCangjieLibs.name);
    }
    async doTaskAction() {
        const isHarModule = this.moduleModel.isHarModule() && !hvigor_imports_1.InjectUtil.isOhosTest();
        if (!isHarModule) {
            return;
        }
        for (const abiFilter of this.abiFilters) {
            const cangjiePathImpl = new cangjie_common_path_1.CangjieCommonPath(this.targetName, this.pathInfo, abiFilter, this.customCjpmArguments);
            await this.processCjos(cangjiePathImpl.getIntermediatesCjBinLibs(), cangjiePathImpl.getIntermediatesProcessBinLibs());
        }
    }
    async copyProcessCangjieLibs(libsPath, destPath, unTile) {
        if (libsPath === undefined || !fs_1.default.existsSync(libsPath)) {
            return;
        }
        if (unTile) {
            await (0, cangjie_file_util_1.copyAllSubFilesWithDir)(libsPath, destPath);
        }
        else {
            await (0, cangjie_file_util_1.copyAllSubFilesNoDir)(libsPath, destPath);
        }
        this.apclLogger.debug(`Succeeded in copying cangjie libs to ${destPath}.`);
    }
}
exports.AbstractProcessCangjieLibs = AbstractProcessCangjieLibs;
//# sourceMappingURL=abstract-process-cangjie-libs.js.map