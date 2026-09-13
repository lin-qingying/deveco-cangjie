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
exports.parseToml = void 0;
const analysis_content_1 = require("./analysis-content");
const toml_util_1 = require("./toml-util");
const custom_toml_error_1 = __importDefault(require("./custom-toml-error"));
const toml_enum_1 = require("./toml-enum");
const common_utils_1 = require("../common-utils");
function parseToml(content, commentMap) {
    const res = {};
    const metaRecord = {};
    let tableObj = res;
    let meta = metaRecord;
    let preStartPos = 0;
    let preKey = '';
    let commentArr = [];
    let keys = [];
    for (let position = (0, toml_util_1.skipVoidChar)(content, 0); position < content.length;) {
        if (content[position] === '[') {
            const isTableArray = content[++position] === '[';
            const keysPosition = (0, analysis_content_1.parseKey)(content, position += +Number(isTableArray), ']');
            if (isTableArray && content[keysPosition[1] - 1] !== ']') {
                throw new custom_toml_error_1.default('expected end of table declaration', content, keysPosition[1] - 1);
            }
            if (isTableArray) {
                keysPosition[1]++;
            }
            const tableObject = (0, analysis_content_1.findTable)(keysPosition[0], res, metaRecord, isTableArray ? 2 /* ObjType.ARRAY */ : 1 /* ObjType.EXPLICIT */);
            if (tableObject !== null) {
                tableObj = tableObject[1];
                meta = tableObject[2];
            }
            [keys, position] = keysPosition;
            preKey = '';
            addToCommentMap(commentMap, keys, commentArr);
            commentArr = [];
        }
        else if (content[position] === '#') {
            const commentStartPos = position;
            position = (0, toml_util_1.skipComment)(content, position);
            const comment = content.substring(commentStartPos, position);
            if (isSameColumn(keys, content, preStartPos, position)) {
                commentArr.push({ comment, location: toml_enum_1.LocationEnum.BEFORE });
            }
            else {
                addToCommentMap(commentMap, getPreKeys(preKey, keys), [{ comment, location: toml_enum_1.LocationEnum.AFTER }]);
            }
        }
        else {
            const keyPosition = (0, analysis_content_1.parseKey)(content, position);
            const p = (0, analysis_content_1.findTable)(keyPosition[0], tableObj, meta, 0 /* ObjType.DOT */);
            if (!(0, common_utils_1.checkIsValid)(p)) {
                throw new custom_toml_error_1.default('repeatedly defined key', content, position);
            }
            if (p !== undefined && p !== null) {
                [p[1][p[0]], position] = (0, analysis_content_1.extractValue)(content, keyPosition[1]);
                preKey = p[0];
            }
            addToCommentMap(commentMap, getKeys(preKey, keys), commentArr);
            commentArr = [];
        }
        preStartPos = position;
        position = (0, toml_util_1.skipVoidChar)(content, position);
    }
    return res;
}
exports.parseToml = parseToml;
function addToCommentMap(commentMap, keys, comments) {
    if (!(0, common_utils_1.checkIsValid)(comments) || comments.length <= 0) {
        return;
    }
    const commentKey = keys.join('.');
    if (commentMap.has(commentKey)) {
        const existingComments = commentMap.get(commentKey);
        existingComments === null || existingComments === void 0 ? void 0 : existingComments.push(...comments);
    }
    else {
        commentMap.set(commentKey, [...comments]);
    }
}
function isSameColumn(keys, content, preStartPos, position) {
    return keys === undefined || (0, toml_util_1.getLineColFromPos)(content, preStartPos)[0] !==
        (0, toml_util_1.getLineColFromPos)(content, position)[0];
}
function getKeys(preKey, keys) {
    return preKey === undefined ? [...keys] : [...keys, preKey];
}
function getPreKeys(preKey, keys) {
    return (preKey !== undefined && preKey !== null && preKey !== '') ? [...keys, preKey] : keys;
}
//# sourceMappingURL=toml-parse.js.map