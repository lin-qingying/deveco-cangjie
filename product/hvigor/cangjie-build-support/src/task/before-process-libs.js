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
exports.BeforeProcessLibs = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const hvigor_imports_2 = require("../../types/hvigor-imports");
const cangjie_task_names_1 = require("./cangjie-task-names");
const base_cangjie_task_1 = require("./base-cangjie-task");
const cangjie_task_initializer_1 = require("./cangjie-task-initializer");
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const common_utils_1 = require("../utils/common-utils");
/**
 * before process libs
 *
 * @since 2024/1/6
 */
class BeforeProcessLibs extends base_cangjie_task_1.BaseCangjieTask {
    constructor(taskService) {
        super(taskService, { ...cangjie_task_names_1.CangjieTaskNames.BEFORE_PROCESS_LIBS, name: `${cangjie_task_names_1.CangjieTaskNames.BEFORE_PROCESS_LIBS.name}` });
        this.cppDependLibs = [];
    }
    initTaskDepends() {
        this.declareDepends(hvigor_imports_1.TaskNames.Task.BUILD_NATIVE_WITH_NINJA.name);
    }
    async doTaskAction() {
        this.cppDependLibs = (0, cangjie_task_initializer_1.getCppDepends)(this.targetService);
        if (super.taskShouldDo() && this.cppDependLibs.length > 0) {
            for (const abi of this.abiFilters) {
                // copy cpp build so libs to libs/${target}/${abi}
                if (this.cppDependLibs.length > 0) {
                    await (0, common_utils_1.retry)(() => this.doCopyCppLibs(path_1.default.join(this.pathInfo.getIntermediatesCppOutPut(), abi), path_1.default.join(this.moduleModel.getProjectDir(), hvigor_imports_2.BuildDirConst.LIBS, abi), this.cppDependLibs, abi));
                }
            }
        }
    }
    async doCopyCppLibs(folderPath, destPath, cppDependLibs, abi) {
        if (!fs_1.default.existsSync(folderPath) || cppDependLibs.length === 0) {
            return;
        }
        for (let file of cppDependLibs) {
            file = file.replace('${ABI}', abi);
            if (!(0, cangjie_file_util_1.areChildPath)(destPath, file)) {
                continue;
            }
            const relativePath = path_1.default.relative(destPath, file);
            const srcPath = path_1.default.join(folderPath, relativePath);
            if (!fs_1.default.existsSync(srcPath)) {
                continue;
            }
            await (0, cangjie_file_util_1.linkFile)(srcPath, file);
        }
    }
}
exports.BeforeProcessLibs = BeforeProcessLibs;
//# sourceMappingURL=before-process-libs.js.map