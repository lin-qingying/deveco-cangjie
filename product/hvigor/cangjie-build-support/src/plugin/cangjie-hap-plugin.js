"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CangjieHapPlugin = void 0;
const base_cangjie_plugin_1 = require("./base-cangjie-plugin");
/**
 * cangjie hap plugin
 *
 * @since 2024/1/6
 */
class CangjieHapPlugin extends base_cangjie_plugin_1.BaseCangjiePlugin {
    constructor(hapPlugin) {
        super(hapPlugin);
        this.hapPlugin = hapPlugin;
    }
    async initCangjieTasks() {
        await this.initTasks();
    }
}
exports.CangjieHapPlugin = CangjieHapPlugin;
//# sourceMappingURL=cangjie-hap-plugin.js.map