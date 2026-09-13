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
exports.AddApiDependencies = void 0;
const fs_1 = __importDefault(require("fs"));
const base_cangjie_task_1 = require("../base-cangjie-task");
const common_utils_1 = require("../../utils/common-utils");
const constants_1 = require("../../constants/constants");
const toml_export_1 = require("../../utils/toml/toml-export");
const cangjie_task_names_1 = require("../cangjie-task-names");
const cangjie_file_util_1 = require("../../utils/cangjie-file-util");
const cangjie_logger_1 = require("../../log/cangjie-logger");
/**
 * generate api dependencies
 *
 * @since 2024/12/15
 */
class AddApiDependencies extends base_cangjie_task_1.BaseCangjieTask {
    constructor(taskService) {
        super(taskService, { ...cangjie_task_names_1.CangjieTaskNames.ADD_API_DEPENDENCIES, name: `${cangjie_task_names_1.CangjieTaskNames.ADD_API_DEPENDENCIES.name}` });
        this.aadLogger = cangjie_logger_1.CangjieLogger.getLogger(AddApiDependencies.name);
        this.tpcEnvMap = new Map([
            ['aarch64-linux-ohos', '${AARCH64_TPC_LIBS}'],
            ['x86_64-linux-ohos', '${X86_TPC_LIBS}'],
            ['x86_64-w64-mingw32', '${X86_64_WIN_TPC_MACRO_LIBS}'],
            ['aarch64-apple-darwin', '${AARCH64_DARWIN_TPC_MACRO_LIBS}'],
            ['x86_64-apple-darwin', '${X86_64_DARWIN_TPC_MACRO_LIBS}']
        ]);
    }
    initTaskDepends() {
        // do nothing
    }
    doTaskAction() {
        this.addApiDependencies();
    }
    addApiDependencies() {
        if (!(0, cangjie_file_util_1.hasArktsCangjieModule)(this.moduleModel.getProjectDir())) {
            return;
        }
        const seamlessPath = (0, common_utils_1.getSeamlessPath)(this.targetService.getTargetData().getApiMeta().compileSdkVersion.version, this.projectModel.getProjectDir());
        if (!(0, common_utils_1.checkIsValid)(seamlessPath)) {
            return;
        }
        const hapToml = new toml_export_1.TOML();
        const tomlData = this.readToml(hapToml);
        const targetDepends = Object.prototype.hasOwnProperty.call(tomlData, constants_1.TARGET) ? tomlData[constants_1.TARGET] : {};
        const isModified = this.doAddApiDepends(targetDepends);
        if (isModified) {
            tomlData[constants_1.TARGET] = targetDepends;
            fs_1.default.writeFileSync(this.cjpmTomlPath, hapToml.stringify(tomlData));
        }
    }
    readToml(hapToml) {
        const data = fs_1.default.readFileSync(this.cjpmTomlPath, 'utf8');
        let tomlData = {};
        try {
            tomlData = hapToml.parse(data);
        }
        catch (e) {
            const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
            this.aadLogger.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${this.cjpmTomlPath}:${e.errorLine}:${e.errorColumn}`]);
        }
        return tomlData;
    }
    doAddApiDepends(targetDepends) {
        let isModified = false;
        for (const [target, envName] of this.tpcEnvMap.entries()) {
            if (this.updateTomlContent(targetDepends, target, envName)) {
                isModified = true;
            }
        }
        return isModified;
    }
    updateTomlContent(targetDepends, targetApi, envName) {
        if (!Object.prototype.hasOwnProperty.call(targetDepends, targetApi)) {
            targetDepends[targetApi] = {};
        }
        if (!Object.prototype.hasOwnProperty.call(targetDepends[targetApi], constants_1.BIN_DEPENDENCIES)) {
            targetDepends[targetApi][constants_1.BIN_DEPENDENCIES] = {};
        }
        if (!Object.prototype.hasOwnProperty.call(targetDepends[targetApi][constants_1.BIN_DEPENDENCIES], constants_1.PATH_OPTION)) {
            targetDepends[targetApi][constants_1.BIN_DEPENDENCIES][constants_1.PATH_OPTION] = [];
        }
        const pathOptions = targetDepends[targetApi][constants_1.BIN_DEPENDENCIES][constants_1.PATH_OPTION];
        if (!pathOptions.includes(envName)) {
            pathOptions.push(envName);
            return true;
        }
        return false;
    }
}
exports.AddApiDependencies = AddApiDependencies;
//# sourceMappingURL=add-api-dependencies.js.map