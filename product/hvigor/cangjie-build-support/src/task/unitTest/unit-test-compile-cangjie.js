"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnitTestCompileCangjie = void 0;
const hvigor_imports_1 = require("../../../types/hvigor-imports");
const abstract_compile_cangjie_1 = require("../abstract-compile-cangjie");
const cangjie_task_names_1 = require("../cangjie-task-names");
/**
 * compile cangjie task
 *
 * @since 2025/7/22
 */
class UnitTestCompileCangjie extends abstract_compile_cangjie_1.AbstractCompileCangjie {
    constructor(taskService) {
        super(taskService, { ...cangjie_task_names_1.CangjieTaskNames.UNIT_TEST_COMPILE_CJ_NODE, name: `${cangjie_task_names_1.CangjieTaskNames.UNIT_TEST_COMPILE_CJ_NODE.name}` });
    }
    initTaskDepends() {
        this.declareDepends(hvigor_imports_1.TaskNames.Task.COMPILE_RESOURCE.name);
    }
}
exports.UnitTestCompileCangjie = UnitTestCompileCangjie;
//# sourceMappingURL=unit-test-compile-cangjie.js.map