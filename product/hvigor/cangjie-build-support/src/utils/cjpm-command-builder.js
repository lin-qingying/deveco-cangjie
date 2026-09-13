"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CjpmCommandBuilder = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
/**
 * cjpm command
 *
 * @since 2025/10/10
 */
class CjpmCommandBuilder {
    constructor(baseCommand, logger) {
        this.commands = [];
        this.commands.push(baseCommand);
        this.logger = logger;
    }
    buildCmd() {
        this.commands.push('build');
        return this;
    }
    testCmd(noRun = false) {
        this.commands.push('test');
        if (noRun) {
            this.commands.push('--no-run');
        }
        return this;
    }
    withOhosTestIfNeeded(isOhosTest) {
        if (isOhosTest) {
            this.withCoverage();
        }
        return this;
    }
    withCoverage() {
        if (hvigor_imports_1.InjectUtil.isOhosTestCoverage()) {
            if (!hvigor_imports_1.InjectUtil.isLocalTest()) {
                this.commands.push('--withCoverage');
            }
            this.commands.push('--coverage');
        }
        else {
            if (!hvigor_imports_1.InjectUtil.isLocalTest()) {
                this.commands.push('--withoutCoverage');
            }
        }
        return this;
    }
    withTarget(target) {
        if (!hvigor_imports_1.InjectUtil.isLocalTest()) {
            this.commands.push(`--target=${target}`);
        }
        return this;
    }
    withParallelJobs(cpuNums) {
        this.commands.push(`-j${cpuNums}`);
        return this;
    }
    withTargetDir(targetDir) {
        this.commands.push(`--target-dir=${targetDir}`);
        return this;
    }
    withBuildMode(isDebug) {
        this.commands.push(isDebug ? '--debug' : '--release');
        return this;
    }
    withAsan(abi, asanEnabled) {
        if (abi === cangjie_cpu_abi_enum_1.AbiEnum.ARM64_V8A && asanEnabled) {
            this.commands.push('--asan');
        }
        return this;
    }
    withCustomArgs(args) {
        this.commands.push(...args);
        return this;
    }
    build() {
        if (this.logger !== undefined) {
            this.logger.debug(`Cangjie build command: ${this.commands.join(' ')}`);
        }
        return [...this.commands];
    }
}
exports.CjpmCommandBuilder = CjpmCommandBuilder;
//# sourceMappingURL=cjpm-command-builder.js.map