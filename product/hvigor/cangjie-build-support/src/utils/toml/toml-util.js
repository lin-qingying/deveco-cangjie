"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLineColFromPos = exports.isEmpty = exports.isNewLineOrSpace = exports.removeCommentTrimEnd = exports.getStringEnd = exports.skipUnusedCharacters = exports.skipVoidChar = exports.skipComment = exports.getNewlineIndex = void 0;
const custom_toml_error_1 = __importDefault(require("./custom-toml-error"));
const toml_constants_1 = require("./toml-constants");
function getNewlineIndex(str, startPos = 0, endPos = str.length) {
    let index = str.indexOf('\n', startPos);
    if (str[index - 1] === '\r') {
        index--;
    }
    return index <= endPos ? index : -1;
}
exports.getNewlineIndex = getNewlineIndex;
function skipComment(str, position) {
    for (let i = position; i < str.length; i++) {
        const character = str[i];
        if (character === '\n') {
            return i;
        }
        if (character === '\r' && str[i + 1] === '\n') {
            return i + 1;
        }
        if ((character < '\x20' && character !== '\t') || character === '\x7f') {
            throw new custom_toml_error_1.default('control characters are not allowed in comments', str, position);
        }
    }
    return str.length;
}
exports.skipComment = skipComment;
function skipVoidChar(str, positionParam, notSkipNewLines) {
    let position = positionParam;
    while ((str[position]) === ' ' || isVoid(str, position, notSkipNewLines)) {
        position++;
    }
    return position;
}
exports.skipVoidChar = skipVoidChar;
function isVoid(str, position, notSkipNewLines) {
    const character = str[position];
    return character === '\t' ||
        (!notSkipNewLines && (character === '\n' || (character === '\r' && str[position + 1] === '\n')));
}
function isNewLine(character, str, i) {
    return character === '\n' || (character === '\r' && str[i + 1] === '\n');
}
function skipUnusedCharacters(str, positionParam, separator, endCharacter, notSkipNewLines = false) {
    let position = positionParam;
    if (endCharacter === undefined || endCharacter === null || endCharacter === '') {
        position = getNewlineIndex(str, position);
        return position < 0 ? str.length : position;
    }
    for (let i = position; i < str.length; i++) {
        const character = str[i];
        if (character === '#') {
            i = getNewlineIndex(str, i);
        }
        else if (character === separator) {
            return i + 1;
        }
        else if (character === endCharacter) {
            return i;
        }
        else if (notSkipNewLines && isNewLine(character, str, i)) {
            return i;
        }
        else {
            // do nothing
        }
    }
    throw new custom_toml_error_1.default('cannot find end of structure', str, position);
}
exports.skipUnusedCharacters = skipUnusedCharacters;
function getStringEnd(str, seekPositionParam) {
    let seekPosition = seekPositionParam;
    const first = str[seekPosition];
    const threeOffset = 2;
    const target = first === str[seekPosition + 1] && str[seekPosition + 1] === str[seekPosition + toml_constants_1.TWO_POS_OFFSET] ?
        str.slice(seekPosition, seekPosition + threeOffset) : first;
    seekPosition += target.length - 1;
    const notSingleDot = first !== '\'';
    do {
        seekPosition = str.indexOf(target, ++seekPosition);
    } while (seekPosition > -1 && notSingleDot && str[seekPosition - 1] === '\\' &&
        str[seekPosition - toml_constants_1.TWO_POS_OFFSET] !== '\\');
    if (seekPosition > -1) {
        seekPosition += target.length;
        if (target.length > 1) {
            if (str[seekPosition] === first) {
                seekPosition++;
            }
            if (str[seekPosition] === first) {
                seekPosition++;
            }
        }
    }
    return seekPosition;
}
exports.getStringEnd = getStringEnd;
function removeCommentTrimEnd(str, startPosition, endPosition, allowNewLines) {
    let sliceStr = str.slice(startPosition, endPosition);
    const commentIdx = sliceStr.indexOf('#');
    if (commentIdx > -1) {
        skipComment(str, commentIdx);
        sliceStr = sliceStr.slice(0, commentIdx);
    }
    const result = sliceStr.trimEnd();
    if (!allowNewLines) {
        const newlineIndex = sliceStr.indexOf('\n', result.length);
        if (newlineIndex > -1) {
            throw new custom_toml_error_1.default('newlines are not allowed in inline tables', str, startPosition + newlineIndex);
        }
    }
    return [result, commentIdx];
}
exports.removeCommentTrimEnd = removeCommentTrimEnd;
function isNewLineOrSpace(lineContent) {
    return lineContent === '\n' || lineContent === ' ' || lineContent === '\t' || lineContent === '\r';
}
exports.isNewLineOrSpace = isNewLineOrSpace;
function isEmpty(str) {
    return str === undefined || str === null || str === '';
}
exports.isEmpty = isEmpty;
function getLineColFromPos(string, startPos) {
    const lines = string.slice(0, startPos).split(toml_constants_1.LINE_SPLITTER_REGEX);
    const colStr = lines.pop();
    return [lines.length + 1, colStr === undefined ? 1 : colStr.length + 1];
}
exports.getLineColFromPos = getLineColFromPos;
//# sourceMappingURL=toml-util.js.map