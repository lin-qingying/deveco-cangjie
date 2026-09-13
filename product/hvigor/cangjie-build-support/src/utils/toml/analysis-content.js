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
exports.findTable = exports.parseArray = exports.parseInlineTable = exports.parseKey = exports.extractValue = exports.parseValue = exports.parseContent = void 0;
const toml_util_1 = require("./toml-util");
const custom_toml_error_1 = __importDefault(require("./custom-toml-error"));
const custom_toml_date_1 = __importDefault(require("./custom-toml-date"));
const toml_constants_1 = require("./toml-constants");
function checkInvalidUnicodeEscape(code, content, tempPosition) {
    if (!toml_constants_1.ESCAPE_REGEX.test(code)) {
        throw new custom_toml_error_1.default('invalid unicode escape', content, tempPosition);
    }
}
function checkEscape(content, startPos, tempPosition) {
    if (content[startPos] !== '\n' && content[startPos] !== '\r') {
        throw new custom_toml_error_1.default('invalid escape: only line-ending whitespace may be escaped', content, tempPosition);
    }
}
function checkAllowContent(notAllow, content, startPos, lineContent) {
    if (notAllow) {
        throw new custom_toml_error_1.default('newlines are not allowed in strings', content, startPos - 1);
    }
    else if ((lineContent < '\x20' && lineContent !== '\t') || lineContent === '\x7f') {
        throw new custom_toml_error_1.default('control characters are not allowed in strings', content, startPos - 1);
    }
    else {
        // do nothing
    }
}
function splitContent(content, isMultiline, isLiteral, detail) {
    let { startPos, parsedRes, sliceStart, isEscape, tempPosition } = detail;
    const lineContent = content[startPos++];
    const notAllow = (lineContent === '\n' || (lineContent === '\r' && content[startPos] === '\n')) && !isMultiline;
    checkAllowContent(notAllow, content, startPos, lineContent);
    if (isEscape) {
        isEscape = false;
        if (lineContent === 'u' || lineContent === 'U') {
            // Unicode escape
            const code = content.slice(startPos, (startPos += (lineContent === 'u' ? toml_constants_1.LOWER_CHARACTER_LENGTH : toml_constants_1.UPPER_CHARACTER_LENGTH)));
            checkInvalidUnicodeEscape(code, content, tempPosition);
            parsedRes += String.fromCodePoint(parseInt(code, 16));
        }
        else if (isMultiline && (0, toml_util_1.isNewLineOrSpace)(lineContent)) {
            startPos = (0, toml_util_1.skipVoidChar)(content, startPos - 1, true);
            checkEscape(content, startPos, tempPosition);
            startPos = (0, toml_util_1.skipVoidChar)(content, startPos);
        }
        else if (lineContent in toml_constants_1.ESCAPE_SYMBOL_MAP) {
            parsedRes += toml_constants_1.ESCAPE_SYMBOL_MAP[lineContent];
        }
        else {
            throw new custom_toml_error_1.default('unrecognized escape sequence', content, tempPosition);
        }
        sliceStart = startPos;
    }
    else if (!isLiteral && lineContent === '\\') {
        tempPosition = startPos - 1;
        isEscape = true;
        parsedRes += content.slice(sliceStart, tempPosition);
    }
    else {
        // do nothing
    }
    return { startPos, parsedRes, sliceStart, isEscape, tempPosition };
}
function doParseContent(startPosParam, endPos, content, isMultiline, isLiteral) {
    let startPos = startPosParam;
    let tempPosition = 0;
    let isEscape = false;
    let parsedRes = '';
    let sliceStart = startPos;
    while (startPos < endPos - 1) {
        const retObj = splitContent(content, isMultiline, isLiteral, { startPos, parsedRes, sliceStart, isEscape, tempPosition });
        ({ startPos, parsedRes, sliceStart, isEscape, tempPosition } = retObj);
    }
    return parsedRes + content.slice(sliceStart, endPos - 1);
}
function parseContent(content, startPosParam = 0, endPosParam = content.length) {
    let startPos = startPosParam;
    let endPos = endPosParam;
    const isLiteral = content[startPos] === '\'';
    const isMultiline = content[startPos++] === content[startPos] && content[startPos] === content[startPos + 1];
    if (isMultiline) {
        endPos -= toml_constants_1.TWO_POS_OFFSET;
        if (content[startPos += toml_constants_1.TWO_POS_OFFSET] === '\r') {
            startPos++;
        }
        if (content[startPos] === '\n') {
            startPos++;
        }
    }
    return doParseContent(startPos, endPos, content, isMultiline, isLiteral);
}
exports.parseContent = parseContent;
function parseValue(value, content, position) {
    if (value === 'true') {
        return true;
    }
    if (value === 'false') {
        return false;
    }
    if (value === '-inf') {
        return -Infinity;
    }
    if (value === 'inf' || value === '+inf') {
        return Infinity;
    }
    if (value === 'nan' || value === '+nan' || value === '-nan') {
        return NaN;
    }
    if (value === '-0') {
        return 0;
    }
    const isInt = toml_constants_1.INT_REGEX.test(value);
    if (isInt || toml_constants_1.FLOAT_REGEX.test(value)) {
        if (toml_constants_1.LEADING_ZERO_REGEX.test(value)) {
            throw new custom_toml_error_1.default('leading zeros are not allowed', content, position);
        }
        const numeric = +Number(value.replace(/_/g, ''));
        checkValidNum(numeric, content, position, isInt);
        return numeric;
    }
    const customTomlDate = custom_toml_date_1.default.createCustomTomlDate(value);
    if (!customTomlDate.isValid()) {
        throw new custom_toml_error_1.default('invalid value', content, position);
    }
    return customTomlDate;
}
exports.parseValue = parseValue;
function extractStringValue(content, startPosition, endCharacter) {
    let endPosition = (0, toml_util_1.getStringEnd)(content, startPosition);
    const parsed = parseContent(content, startPosition, endPosition);
    if (endCharacter !== undefined && endCharacter !== null && endCharacter !== '') {
        endPosition = (0, toml_util_1.skipVoidChar)(content, endPosition, endCharacter !== ']');
        const isUnexpectedCharacter = !(0, toml_util_1.isEmpty)(content[endPosition]) && content[endPosition] !== ',' &&
            content[endPosition] !== endCharacter && content[endPosition] !== '\n' && content[endPosition] !== '\r';
        if (isUnexpectedCharacter) {
            throw new custom_toml_error_1.default('unexpected character encountered', content, endPosition);
        }
        endPosition += (+Number(content[endPosition] === ','));
    }
    return [parsed, endPosition];
}
function extractValue(content, startPosition, endCharacter) {
    const character = content[startPosition];
    if (character === '[' || character === '{') {
        const [value, endPos] = character === '[' ? parseArray(content, startPosition) :
            parseInlineTable(content, startPosition);
        const newPosition = (0, toml_util_1.skipUnusedCharacters)(content, endPos, ',', endCharacter);
        if (endCharacter === '}') {
            const nextNewLine = (0, toml_util_1.getNewlineIndex)(content, endPos, newPosition);
            if (nextNewLine > -1) {
                throw new custom_toml_error_1.default('newlines are not allowed in inline tables', content, nextNewLine);
            }
        }
        return [value, newPosition];
    }
    if (character === '"' || character === '\'') {
        return extractStringValue(content, startPosition, endCharacter);
    }
    let endPosition = (0, toml_util_1.skipUnusedCharacters)(content, startPosition, ',', endCharacter);
    const slice = (0, toml_util_1.removeCommentTrimEnd)(content, startPosition, endPosition - (+Number(content[endPosition - 1] === ',')), endCharacter === ']');
    if ((0, toml_util_1.isEmpty)(slice[0])) {
        throw new custom_toml_error_1.default('unspecified values are invalid', content, startPosition);
    }
    const isEmptyChar = endCharacter !== undefined && endCharacter !== null && endCharacter !== '';
    if (isEmptyChar && slice[1] > -1) {
        endPosition = (0, toml_util_1.skipVoidChar)(content, startPosition + slice[1]);
        endPosition += +Number(content[endPosition] === ',');
    }
    return [
        parseValue(slice[0], content, startPosition),
        endPosition,
    ];
}
exports.extractValue = extractValue;
function doParseKey(parseKeyReq, keys) {
    const { character, contentStr, startPos, endCharacter } = parseKeyReq;
    let { dotPos, endPos } = parseKeyReq;
    if (character === '"' || character === '\'') {
        if (character === contentStr[startPos + 1] && character === contentStr[startPos + toml_constants_1.TWO_POS_OFFSET]) {
            throw new custom_toml_error_1.default('multiline strings are not allowed in keys', contentStr, startPos);
        }
        const strEndPos = (0, toml_util_1.getStringEnd)(contentStr, startPos);
        if (strEndPos < 0) {
            throw new custom_toml_error_1.default('unfinished string encountered', contentStr, startPos);
        }
        dotPos = contentStr.indexOf('.', strEndPos);
        const strEnd = contentStr.slice(strEndPos, dotPos < 0 || dotPos > endPos ? endPos : dotPos);
        const newLine = (0, toml_util_1.getNewlineIndex)(strEnd);
        if (newLine > -1) {
            throw new custom_toml_error_1.default('newlines are not allowed in keys', contentStr, startPos + dotPos + newLine);
        }
        if (!(0, toml_util_1.isEmpty)(strEnd.trimStart())) {
            throw new custom_toml_error_1.default('found extra tokens after the string part', contentStr, strEndPos);
        }
        if (endPos < strEndPos) {
            endPos = contentStr.indexOf(endCharacter, strEndPos);
            if (endPos < 0) {
                throw new custom_toml_error_1.default('incomplete key-value: cannot find end of key', contentStr, startPos);
            }
        }
        keys.push(parseContent(contentStr, startPos, strEndPos));
    }
    else {
        dotPos = contentStr.indexOf('.', startPos);
        const part = contentStr.slice(startPos, dotPos < 0 || dotPos > endPos ? endPos : dotPos);
        if (!toml_constants_1.KEY_PART_REGEX.test(part)) {
            throw new custom_toml_error_1.default('only ASCII letters, ASCII digits, underscores and dashes are allowed in keys', contentStr, startPos);
        }
        keys.push(part.trimEnd());
    }
    return { dotPos, endPos };
}
function parseKey(contentStr, startPosParam, endCharacter = '=') {
    let startPos = startPosParam;
    let dotPos = startPos - 1;
    const keys = [];
    let endPos = contentStr.indexOf(endCharacter, startPos);
    if (endPos < 0) {
        throw new custom_toml_error_1.default('incomplete key-value: cannot find end of key', contentStr, startPos);
    }
    do {
        const character = contentStr[startPos = ++dotPos];
        if (character === ' ' || character === '\t') {
            continue;
        }
        const retObj = doParseKey({ character, contentStr, startPos, dotPos, endPos, endCharacter }, keys);
        ({ dotPos, endPos } = retObj);
    } while (dotPos + 1 && dotPos < endPos);
    return [keys, (0, toml_util_1.skipVoidChar)(contentStr, endPos + 1, true)];
}
exports.parseKey = parseKey;
function doParseInlineTable(res, str, positionParam, seen, commaParam) {
    let position = positionParam;
    let comma = commaParam;
    let key = '';
    let obj = res;
    let hasProperty = false;
    const [keys, keyEndPosition] = parseKey(str, position - 1);
    for (let i = 0; i < keys.length; i++) {
        if (i > 0) {
            obj = hasProperty ? obj[key] : (obj[key] = {});
        }
        key = keys[i];
        if ((hasProperty = Object.prototype.hasOwnProperty.call(obj, key)) &&
            (typeof obj[key] !== 'object' || seen.has(obj[key]))) {
            throw new custom_toml_error_1.default('repeatedly defined key', str, position);
        }
        if (!hasProperty && key === '__proto__') {
            Object.defineProperty(obj, key, { enumerable: true, configurable: true, writable: true });
        }
    }
    if (hasProperty) {
        throw new custom_toml_error_1.default('repeatedly defined value', str, position);
    }
    const [value, valueEndPosition] = extractValue(str, keyEndPosition, '}');
    seen.add(value);
    obj[key] = value;
    position = valueEndPosition;
    comma = str[position - 1] === ',' ? position - 1 : 0;
    return { position, comma };
}
function parseInlineTable(str, positionParam) {
    const res = {};
    const seen = new Set();
    let character;
    let comma = 0;
    let position = positionParam;
    position++;
    while ((character = str[position++]) !== '}' && !(0, toml_util_1.isEmpty)(character)) {
        if (character === '\n') {
            throw new custom_toml_error_1.default('newlines are not allowed in inline tables', str, position - 1);
        }
        else if (character === '#') {
            throw new custom_toml_error_1.default('inline tables cannot contain comments', str, position - 1);
        }
        else if (character === ',') {
            throw new custom_toml_error_1.default('expected key-value, found comma', str, position - 1);
        }
        else if (character !== ' ' && character !== '\t') {
            const retObj = doParseInlineTable(res, str, position, seen, comma);
            ({ position, comma } = retObj);
        }
        else {
            // do nothing
        }
    }
    if (comma) {
        throw new custom_toml_error_1.default('trailing commas are not allowed in inline tables', str, comma);
    }
    if ((0, toml_util_1.isEmpty)(character)) {
        throw new custom_toml_error_1.default('unfinished table encountered', str, position);
    }
    return [res, position];
}
exports.parseInlineTable = parseInlineTable;
function parseArray(str, positionParam) {
    let position = positionParam;
    const res = [];
    let character;
    position++;
    while ((character = str[position++]) !== ']' && !(0, toml_util_1.isEmpty)(character)) {
        if (character === ',') {
            throw new custom_toml_error_1.default('expected value, found comma', str, position - 1);
        }
        else if (character === '#') {
            position = (0, toml_util_1.skipComment)(str, position);
        }
        else if (!(0, toml_util_1.isNewLineOrSpace)(character)) {
            const [value, valuePosition] = extractValue(str, position - 1, ']');
            res.push(value);
            position = valuePosition;
        }
        else {
            // do nothing
        }
    }
    if ((0, toml_util_1.isEmpty)(character)) {
        throw new custom_toml_error_1.default('unfinished array encountered', str, position);
    }
    return [res, position];
}
exports.parseArray = parseArray;
function defineProperties(table, meta, req) {
    const { hasProperty, propertyKey, i, keys, objType } = req;
    if (!hasProperty) {
        if (propertyKey === '__proto__') {
            Object.defineProperty(table, propertyKey, { enumerable: true, configurable: true, writable: true });
            Object.defineProperty(meta, propertyKey, { enumerable: true, configurable: true, writable: true });
        }
        meta[propertyKey] = {
            objType: i < keys.length - 1 && objType === 2 /* ObjType.ARRAY */ ? 3 /* ObjType.ARRAY_DOT */ : objType,
            undo: false,
            index: 0,
            record: {},
        };
    }
}
function dealArray(objType, stateParam, tableParam, propertyKey) {
    let state = stateParam;
    let table = tableParam;
    if (objType === 2 /* ObjType.ARRAY */) {
        if (!state.undo) {
            state.undo = true;
            stateParam.undo = true;
            table[propertyKey] = [];
            tableParam[propertyKey] = [];
        }
        table[propertyKey].push(table = {});
        state.record[state.index++] = (state = { objType: 1 /* ObjType.EXPLICIT */, undo: false, index: 0, record: {} });
    }
    else {
        // do nothing
    }
    return { state, table };
}
function findTable(keys, tableRecord, metaRecord, objType) {
    let table = tableRecord;
    let meta = metaRecord;
    let propertyKey = '';
    let hasProperty = false;
    let state;
    for (let i = 0; i < keys.length; i++) {
        if (i > 0) {
            table = hasProperty ? table[propertyKey] : (table[propertyKey] = {});
            meta = (state = meta[propertyKey]).record;
            if (isDotArr(objType, state)) {
                return null;
            }
            if (state.objType === 2 /* ObjType.ARRAY */) {
                const l = table.length - 1;
                table = table[l];
                meta = meta[l].record;
            }
        }
        propertyKey = keys[i];
        if ((hasProperty = Object.prototype.hasOwnProperty.call(table, propertyKey)) && isDotUndo(meta, propertyKey)) {
            return null;
        }
        defineProperties(table, meta, { hasProperty, propertyKey, i, keys, objType });
    }
    state = meta[propertyKey];
    if (isSameType(state, objType)) {
        return null;
    }
    const retObj = dealArray(objType, state, table, propertyKey);
    ({ state, table } = retObj);
    if (state.undo) {
        return null;
    }
    state.undo = true;
    if (objType === 1 /* ObjType.EXPLICIT */) {
        table = hasProperty ? table[propertyKey] : (table[propertyKey] = {});
    }
    else if (objType === 0 /* ObjType.DOT */ && hasProperty) {
        return null;
    }
    else {
        // do nothing
    }
    return [propertyKey, table, state.record];
}
exports.findTable = findTable;
function isDotArr(objType, state) {
    return objType === 0 /* ObjType.DOT */ && (state.objType === 1 /* ObjType.EXPLICIT */ || state.objType === 2 /* ObjType.ARRAY */);
}
function isSameType(state, objType) {
    return state.objType !== objType && !(objType === 1 /* ObjType.EXPLICIT */ && state.objType === 3 /* ObjType.ARRAY_DOT */);
}
function checkValidNum(numeric, content, position, isInt) {
    if (isNaN(numeric)) {
        throw new custom_toml_error_1.default('invalid number', content, position);
    }
    if (isInt && !Number.isSafeInteger(numeric)) {
        throw new custom_toml_error_1.default('integer value cannot be represented losslessly', content, position);
    }
}
function isDotUndo(meta, propertyKey) {
    var _a, _b;
    return ((_a = meta[propertyKey]) === null || _a === void 0 ? void 0 : _a.objType) === 0 /* ObjType.DOT */ && ((_b = meta[propertyKey]) === null || _b === void 0 ? void 0 : _b.undo);
}
//# sourceMappingURL=analysis-content.js.map