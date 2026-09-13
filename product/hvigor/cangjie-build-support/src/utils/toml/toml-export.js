"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TOML = void 0;
const toml_parse_1 = require("./toml-parse");
const toml_stringify_1 = require("./toml-stringify");
class TOML {
    constructor() {
        this.codeDocMap = new Map();
    }
    parse(content) {
        return (0, toml_parse_1.parseToml)(content, this.codeDocMap);
    }
    stringify(obj) {
        return (0, toml_stringify_1.stringifyToml)(obj, this.codeDocMap);
    }
}
exports.TOML = TOML;
//# sourceMappingURL=toml-export.js.map