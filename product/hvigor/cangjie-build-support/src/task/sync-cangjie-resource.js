"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SyncCangjieResource = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_task_names_1 = require("./cangjie-task-names");
/**
 * sync cangjie resource
 *
 * @since 2024/5/6
 */
class SyncCangjieResource extends hvigor_imports_1.AbstractModuleHookTask {
    constructor(moduleTaskService) {
        super(moduleTaskService, false, cangjie_task_names_1.CangjieTaskNames.SYNC_CJ_RESOURCE);
    }
    initTaskDepends(taskTargetService) {
        this.dependsOn(`${taskTargetService.getTargetData().getTargetName()}@${cangjie_task_names_1.CangjieTaskNames.GENERATE_CJ_RESOURCE.name}`);
        this.dependsOn(`${taskTargetService.getTargetData().getTargetName()}@${cangjie_task_names_1.CangjieTaskNames.GENERATE_TOML_DEPENDENCIES.name}`);
    }
}
exports.SyncCangjieResource = SyncCangjieResource;
//# sourceMappingURL=sync-cangjie-resource.js.map