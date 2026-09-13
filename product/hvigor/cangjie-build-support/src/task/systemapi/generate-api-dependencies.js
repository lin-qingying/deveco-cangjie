"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerateApiDependencies = void 0;
const hvigor_imports_1 = require("../../../types/hvigor-imports");
const cangjie_task_names_1 = require("../cangjie-task-names");
/**
 * generate api dependencies
 *
 * @since 2024/12/16
 */
class GenerateApiDependencies extends hvigor_imports_1.AbstractModuleHookTask {
    constructor(moduleTaskService) {
        super(moduleTaskService, false, cangjie_task_names_1.CangjieTaskNames.GENERATE_API_DEPENDENCIES);
    }
    initTaskDepends(taskTargetService) {
        this.dependsOn(`${taskTargetService.getTargetData().getTargetName()}@${cangjie_task_names_1.CangjieTaskNames.ADD_API_DEPENDENCIES.name}`);
    }
}
exports.GenerateApiDependencies = GenerateApiDependencies;
//# sourceMappingURL=generate-api-dependencies.js.map