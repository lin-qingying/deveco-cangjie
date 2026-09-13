"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenerateCangjieResource = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_task_names_1 = require("./cangjie-task-names");
const abstract_generate_cangjie_resource_1 = require("./abstract-generate-cangjie-resource");
/**
 * generate cangjie resource
 *
 * @since 2024/1/6
 */
class GenerateCangjieResource extends abstract_generate_cangjie_resource_1.AbstractGenerateCangjieResource {
    constructor(taskService) {
        super(taskService, cangjie_task_names_1.CangjieTaskNames.GENERATE_CJ_RESOURCE);
    }
    initTaskDepends() {
        this.declareDepends(hvigor_imports_1.TaskNames.Task.PRE_BUILD.name);
    }
}
exports.GenerateCangjieResource = GenerateCangjieResource;
//# sourceMappingURL=generate-cangjie-resource.js.map