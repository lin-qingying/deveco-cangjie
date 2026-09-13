"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CangjieTaskNames = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
/**
 * cangjie task names
 *
 * @since 2024/1/6
 */
class CangjieTaskNames {
}
exports.CangjieTaskNames = CangjieTaskNames;
CangjieTaskNames.COMPILE_CJ_NODE = {
    name: 'CompileCangjie',
    description: 'Compile cangjie components.',
};
CangjieTaskNames.GENERATE_CJ_RESOURCE = {
    name: 'GenerateCangjieResource',
    description: 'Generate cangjie register file.',
};
CangjieTaskNames.PROCESS_CJ_LIBS = {
    name: 'ProcessCangjieLibs',
    description: 'Process cangjie .so files in the stage model.',
};
CangjieTaskNames.PREVIEW_GENERATE_CJ_RESOURCE = {
    name: 'PreviewGenerateCangjieResource',
    description: 'Generate cangjie preview register file.',
};
CangjieTaskNames.AFTER_COMPILE_CANGJIE = {
    name: 'AfterCompileCangjie',
    description: 'Process .cjo files in the stage model.',
    group: hvigor_imports_1.TaskGroupType.RESOURCES_TASK_GROUP,
};
CangjieTaskNames.MOVE_CANGJIE_LIBS = {
    name: 'MoveCangjieLibs',
    description: 'Move cangjie har libs.',
};
CangjieTaskNames.SYNC_CJ_RESOURCE = {
    name: 'SyncCangjieResource',
    description: 'Sync cangjie resource.',
};
CangjieTaskNames.CANGJIE_PRE_BUILD = {
    name: 'CangjiePreBuild',
    description: 'Pre-build in the stage model.',
    group: hvigor_imports_1.TaskGroupType.VERIFICATION_TASK_GROUP,
};
CangjieTaskNames.GENERATE_CANGJIE_INTEROP_API = {
    name: 'GenerateCangjieInteropApi',
    description: 'Generate cangjie-arkts interop api.',
};
CangjieTaskNames.COMPILE_CANGJIE_FOR_IDL = {
    name: 'CompileCangjieForIdl',
    description: 'Compile cangjie for generate idl.',
};
CangjieTaskNames.GENERATE_TOML_DEPENDENCIES = {
    name: 'GenerateTomlDependencies',
    description: 'Generate toml dependencies.',
};
CangjieTaskNames.BEFORE_PROCESS_LIBS = {
    name: 'BeforeProcessLibs',
    description: 'Before process libs.',
};
CangjieTaskNames.ADD_API_DEPENDENCIES = {
    name: 'AddApiDependencies',
    description: 'Add api dependencies.',
};
CangjieTaskNames.GENERATE_API_DEPENDENCIES = {
    name: 'GenerateApiDependencies',
    description: 'Generate api dependencies.',
};
CangjieTaskNames.UNIT_TEST_COMPILE_CJ_NODE = {
    name: 'UnitTestCompileCangjie',
    description: 'Unit test compile cangjie components.',
};
//# sourceMappingURL=cangjie-task-names.js.map