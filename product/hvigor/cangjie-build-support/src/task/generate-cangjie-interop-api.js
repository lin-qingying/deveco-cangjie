"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerateCangjieInteropApi = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_task_names_1 = require("./cangjie-task-names");
/**
 * generate cangjie idl
 */
class GenerateCangjieInteropApi extends hvigor_imports_1.AbstractModuleHookTask {
    constructor(moduleTaskService) {
        super(moduleTaskService, false, cangjie_task_names_1.CangjieTaskNames.GENERATE_CANGJIE_INTEROP_API);
    }
    initTaskDepends(taskTargetService) {
        this.dependsOn(`${taskTargetService.getTargetData().getTargetName()}@${cangjie_task_names_1.CangjieTaskNames.COMPILE_CANGJIE_FOR_IDL.name}`);
    }
}
exports.GenerateCangjieInteropApi = GenerateCangjieInteropApi;
//# sourceMappingURL=generate-cangjie-interop-api.js.map