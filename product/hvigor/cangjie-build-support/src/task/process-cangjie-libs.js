"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProcessCangjieLibs = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_task_names_1 = require("./cangjie-task-names");
const abstract_process_cangjie_libs_1 = require("./abstract-process-cangjie-libs");
const cangjie_path_impl_1 = require("../common/cangjie-path-impl");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const common_utils_1 = require("../utils/common-utils");
const cangjie_logger_1 = require("../log/cangjie-logger");
/**
 * process cangjie libs task
 *
 * @since 2024/5/6
 */
class ProcessCangjieLibs extends abstract_process_cangjie_libs_1.AbstractProcessCangjieLibs {
    constructor(taskService) {
        super(taskService, { ...cangjie_task_names_1.CangjieTaskNames.PROCESS_CJ_LIBS, name: `${cangjie_task_names_1.CangjieTaskNames.PROCESS_CJ_LIBS.name}` });
        this.pclLogger = cangjie_logger_1.CangjieLogger.getLogger(ProcessCangjieLibs.name);
        this._moduleDir = this.moduleModel.getProjectDir();
    }
    initTaskDepends() {
        this.declareDepends(cangjie_task_names_1.CangjieTaskNames.COMPILE_CJ_NODE.name, hvigor_imports_1.TaskNames.Task.PROCESS_LIB.name);
    }
    async doTaskAction() {
        await super.doTaskAction();
        this.initCangjieSdk();
        if (this.sdkCangjieComponent === undefined) {
            return;
        }
        const tomlName = (0, cangjie_file_util_1.readPackageName)(this.cjpmTomlPath, this.pclLogger);
        // For arkts+cangjie har, need to copy the so file to the intermediates/libs directory.
        for (const abiFilter of this.abiFilters) {
            const cangjiePathImpl = new cangjie_path_impl_1.CangjiePathImpl(this.targetName, this.pathInfo, abiFilter, this.sdkCangjieComponent, this.customCjpmArguments);
            await (0, common_utils_1.retry)(() => this.copyUnitTests(cangjiePathImpl.getIntermediatesCjUnitLibs(), cangjiePathImpl.getIntermediatesProcessLibs(), tomlName));
        }
    }
}
exports.ProcessCangjieLibs = ProcessCangjieLibs;
//# sourceMappingURL=process-cangjie-libs.js.map