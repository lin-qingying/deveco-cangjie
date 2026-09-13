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
exports.AfterCompileCangjie = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const hvigor_imports_2 = require("../../types/hvigor-imports");
const path_1 = __importDefault(require("path"));
const cangjie_task_names_1 = require("./cangjie-task-names");
const fs_1 = __importDefault(require("fs"));
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const common_utils_1 = require("../utils/common-utils");
const base_cangjie_task_1 = require("./base-cangjie-task");
const cangjie_common_path_1 = require("../common/cangjie-common-path");
const cangjie_logger_1 = require("../log/cangjie-logger");
const cangjie_build_dir_const_1 = require("../constants/cangjie-build-dir-const");
/**
 * after compile cangjie
 *
 * @since 2024/4/13
 */
class AfterCompileCangjie extends base_cangjie_task_1.BaseCangjieTask {
    constructor(taskService) {
        super(taskService, cangjie_task_names_1.CangjieTaskNames.AFTER_COMPILE_CANGJIE);
        this.logger = cangjie_logger_1.CangjieLogger.getLogger(AfterCompileCangjie.name);
        this._moduleDir = this.moduleModel.getProjectDir();
    }
    taskShouldDo() {
        return this.moduleModel !== undefined && this.moduleModel.getApiType() === hvigor_imports_2.ApiType.STAGE;
    }
    declareInputFiles() {
        const fileSet = super.declareInputFiles();
        for (const abiFilter of this.abiFilters) {
            const cangjiePathImpl = new cangjie_common_path_1.CangjieCommonPath(this.targetName, this.pathInfo, abiFilter, this.customCjpmArguments);
            const cjBuildLogDir = cangjiePathImpl.getIntermediatesCjBuildLogRelease();
            if (fs_1.default.existsSync(cjBuildLogDir)) {
                fileSet.addEntry(cjBuildLogDir, { isDirectory: true });
            }
            cangjiePathImpl.mockPath = cangjie_build_dir_const_1.CjBuildDirConst.MOCK;
            const cjMockBuildLogDir = cangjiePathImpl.getIntermediatesCjBuildLogRelease();
            if (fs_1.default.existsSync(cjMockBuildLogDir)) {
                fileSet.addEntry(cjMockBuildLogDir, { isDirectory: true });
            }
        }
        return fileSet;
    }
    declareInputs() {
        const map = super.declareInputs();
        map.set('buildProfileConfig', JSON.stringify(this.moduleModel.getProfileOpt()));
        return map;
    }
    initTaskDepends() {
        this.declareDepends(hvigor_imports_1.TaskNames.Task.DO_NATIVE_STRIP.name);
    }
    async doTaskAction() {
        for (const abiFilter of this.abiFilters) {
            const cangjiePathImpl = new cangjie_common_path_1.CangjieCommonPath(this.targetName, this.pathInfo, abiFilter, this.customCjpmArguments);
            await (0, cangjie_file_util_1.deleteIfNoFiles)(cangjiePathImpl.getIntermediatesStrippedBinLibs());
            if (this.moduleModel.isHarModule() && !hvigor_imports_2.InjectUtil.isOhosTest()) {
                await this.processCjos(cangjiePathImpl.getIntermediatesCjBinLibs(), cangjiePathImpl.getIntermediatesStrippedBinLibs());
            }
            else {
                const tomlName = (0, cangjie_file_util_1.readPackageName)(this.cjpmTomlPath, this.logger);
                await (0, common_utils_1.retry)(() => this.copyUnitTests(cangjiePathImpl.getIntermediatesCjUnitLibs(), cangjiePathImpl.getIntermediatesStrippedLibs(), tomlName));
            }
        }
        if ((0, cangjie_file_util_1.onlyCangjieModule)(this.moduleModel.getProjectDir()) && this.moduleModel.isHapModule()) {
            (0, cangjie_file_util_1.createDir)(this.pathInfo.getInterMediatesSourceMapDirPath());
            const sourceMapPath = path_1.default.resolve(this.pathInfo.getInterMediatesSourceMapDirPath(), hvigor_imports_2.BuildArtifactConst.SOURCEMAPS_MAP);
            if (!fs_1.default.existsSync(sourceMapPath)) {
                fs_1.default.writeFileSync(sourceMapPath, '');
            }
        }
        this.initCangjieSdk();
        if (this.sdkCangjieComponent === undefined) {
            return;
        }
        if (this.sdkCangjieComponent.isEscapeSdk && this.moduleModel.isHarModule()) {
            fs_1.default.writeFileSync(path_1.default.join(this.pathInfo.getIntermediatesStrippedLibsDir(), 'compile-info.json'), '');
        }
    }
}
exports.AfterCompileCangjie = AfterCompileCangjie;
//# sourceMappingURL=after-compile-cangjie.js.map