"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompileCangjie = void 0;
const cangjie_task_names_1 = require("./cangjie-task-names");
const abstract_compile_cangjie_1 = require("./abstract-compile-cangjie");
/**
 * compile cangjie task
 *
 * @since 2024/1/6
 */
class CompileCangjie extends abstract_compile_cangjie_1.AbstractCompileCangjie {
    constructor(taskService) {
        super(taskService, { ...cangjie_task_names_1.CangjieTaskNames.COMPILE_CJ_NODE, name: `${cangjie_task_names_1.CangjieTaskNames.COMPILE_CJ_NODE.name}` });
    }
}
exports.CompileCangjie = CompileCangjie;
//# sourceMappingURL=compile-cangjie.js.map