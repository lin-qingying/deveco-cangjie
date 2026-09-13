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
class CustomTomlDate extends Date {
    constructor(date, includeDate = true, includeTime = true, dateOffset = 'Z') {
        super(date);
        this.includeDate = false;
        this.includeTime = false;
        this.dateOffset = null;
        if (!isNaN(this.getTime())) {
            this.includeDate = includeDate;
            this.includeTime = includeTime;
            this.dateOffset = dateOffset;
        }
    }
    static createCustomTomlDate(dateParam) {
        let date = dateParam;
        if (typeof date !== 'string') {
            return new CustomTomlDate(date);
        }
        let includeDate = true;
        let includeTime = true;
        let dateOffset = 'Z';
        const match = date.match(toml_constants_1.DATE_TIME_REGEX);
        if (match !== undefined && match !== null && match.length > 0) {
            if ((0, toml_util_1.isEmpty)(match[1])) {
                includeDate = false;
                date = `0000-01-01T${date}`;
            }
            includeTime = Boolean(match[toml_constants_1.DATE_HOURS_INDEX]);
            if (!(0, toml_util_1.isEmpty)(match[toml_constants_1.DATE_HOURS_INDEX]) && +Number(match[toml_constants_1.DATE_HOURS_INDEX]) > toml_constants_1.DATE_MAX_HOURS) {
                date = '';
            }
            else {
                dateOffset = match[toml_constants_1.DATE_OFFSET_INDEX] || null;
                date = date.toUpperCase();
                if (dateOffset === undefined || dateOffset === null || dateOffset === '') {
                    date += 'Z';
                }
            }
        }
        else {
            date = '';
        }
        return new CustomTomlDate(date, includeDate, includeTime, dateOffset);
    }
    isDate() {
        return this.includeDate && !this.includeTime;
    }
    isTime() {
        return this.includeTime && !this.includeDate;
    }
    isValid() {
        return this.includeDate || this.includeTime;
    }
    toISOString() {
        const iso = super.toISOString();
        // Local Date
        if (this.isDate()) {
            return iso.slice(0, toml_constants_1.DATE_END_INDEX);
        }
        // Local Time
        if (this.isTime()) {
            return iso.slice(toml_constants_1.TIME_START_INDEX, toml_constants_1.TIME_END_INDEX);
        }
        // Local DateTime
        if (this.dateOffset === null) {
            return iso.slice(0, -1);
        }
        // Offset DateTime
        if (this.dateOffset === 'Z') {
            return iso;
        }
        let offset = (+Number(this.dateOffset.slice(1, toml_constants_1.DATE_OFFSET_INDEX)) * toml_constants_1.HOUR_MINUTES_SECONDS) +
            +Number(this.dateOffset.slice(toml_constants_1.MINUTE_START_INDEX, toml_constants_1.MINUTE_END_INDEX));
        offset = this.dateOffset[0] === '-' ? offset : -offset;
        const offsetDate = new Date(this.getTime() - (offset * toml_constants_1.HOUR_MINUTES_SECONDS * toml_constants_1.MILL_SECONDS));
        return offsetDate.toISOString().slice(0, -1) + this.dateOffset;
    }
}
exports.default = CustomTomlDate;
//# sourceMappingURL=custom-toml-date.js.map