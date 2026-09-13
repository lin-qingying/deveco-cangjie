"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
const toml_constants_1 = require("./toml-constants");
const toml_util_1 = require("./toml-util");
function makeCodeBlock(string, line, column) {
    const lines = string.split(toml_constants_1.LINE_SPLITTER_REGEX);
    let tomlCodeBlock = '';
    const numberLen = (Math.log10(line) | 0) + 1;
    for (let i = line - 1; i <= line; i++) {
        const lineContent = lines[i - 1];
        if ((0, toml_util_1.isEmpty)(lineContent)) {
            continue;
        }
        tomlCodeBlock += i.toString().padEnd(numberLen, ' ');
        tomlCodeBlock += ' |  ';
        tomlCodeBlock += lineContent;
        tomlCodeBlock += '\n';
        if (i === line) {
            tomlCodeBlock += ' '.repeat(numberLen + column + toml_constants_1.TWO_POS_OFFSET);
            tomlCodeBlock += '^\n';
        }
    }
    return tomlCodeBlock.trim();
}
class CustomTomlError extends Error {
    constructor(message, tomlContent, startPosition) {
        const [line, column] = (0, toml_util_1.getLineColFromPos)(tomlContent, startPosition);
        const codeBlock = makeCodeBlock(tomlContent, line, column);
        super(`Invalid TOML Config: ${message}\n${codeBlock}`);
        this.errorLine = line;
        this.errorColumn = column;
        this.errorCodeBlock = codeBlock;
    }
}
exports.default = CustomTomlError;
//# sourceMappingURL=custom-toml-error.js.map