"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ProcessUtil = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
const child_process_1 = require("child_process");
const fs_1 = __importDefault(require("fs"));
const os = __importStar(require("os"));
const path_1 = __importDefault(require("path"));
const common_utils_1 = require("./common-utils");
const cangjie_logger_1 = require("../log/cangjie-logger");
/**
 * Tool class for executing commands.
 *
 * @since 2024-01-14
 */
class ProcessUtil {
    constructor(moduleName = 'root', taskName = 'defaultTask', errLog = '01101000 Tools execution failed.', solution = 'Please check the message from tools.', charset = (0, hvigor_imports_1.isWindows)() ? 'GBK' : 'utf-8') {
        this._log = cangjie_logger_1.CangjieLogger.getLogger(ProcessUtil.name);
        this._defaultOptions = {
            encoding: null,
            windowsHide: true,
        };
        this._moduleName = moduleName;
        this._taskName = taskName;
        this._errLog = errLog;
        this._solution = solution;
        this._ohosCharset = charset;
    }
    static makeError(stdout, stderr, errorObj, exitCode, command, escapedCommand) {
        const spawnMessage = exitCode !== undefined ? `Command failed with exit code ${exitCode}: ${command}` :
            `failed: ${command}`;
        const isError = Object.prototype.toString.call(errorObj) === '[object Error]';
        const shortMessage = isError ? `${spawnMessage}\n${errorObj.message}` : spawnMessage;
        const message = [shortMessage, stderr, stdout].filter(Boolean).join('\n');
        let error = errorObj;
        if (isError) {
            error.originalMessage = error.message;
            error.message = message;
        }
        else {
            error = new Error(message);
        }
        error.shortMessage = shortMessage;
        error.command = command;
        error.escapedCommand = escapedCommand;
        error.exitCode = exitCode;
        error.stdout = stdout;
        error.stderr = stderr;
        if ('bufferedData' in error) {
            delete error.bufferedData;
        }
        error.failed = true;
        return error;
    }
    async execute(executeOptions) {
        var _a, _b;
        const { command, options, filterMsgs, combine = hvigor_imports_1.LogCombineType.WARN, specialLogCallBack } = executeOptions;
        const mergedOptions = this.processOptionsFactory(options);
        const result = { stdout: '', stderr: '', errBuffer: Buffer.from('') };
        try {
            this.validateExecuteFile(command[0]);
            const start = Number(process.hrtime.bigint());
            const spawnChildProcess = (0, child_process_1.spawn)(command[0], command.slice(1), mergedOptions);
            (_a = spawnChildProcess.stdout) === null || _a === void 0 ? void 0 : _a.on('data', (data) => {
                const stdoutStr = hvigor_imports_1.iconv.decode(data, this._ohosCharset);
                this._log.debug(stdoutStr);
                result.stdout += stdoutStr;
            });
            (_b = spawnChildProcess.stderr) === null || _b === void 0 ? void 0 : _b.on('data', (data) => {
                result.errBuffer = Buffer.concat([result.errBuffer, data]);
            });
            this.setupProcessFailHandler(spawnChildProcess);
            await this.handleProcessCompletion({
                spawnChildProcess,
                result,
                filterMsgs,
                combine,
                specialLogCallBack,
                command,
                start,
            });
            return result.stdout;
        }
        catch (e) {
            this.handleException(e, combine);
            return '';
        }
    }
    /**
     * Input Parameter options Required for Generating execa
     *
     * @param options - Input parameters
     */
    processOptionsFactory(options) {
        var _a;
        const pathEnv = process.env.PATH;
        if (options) {
            options.windowsHide = true;
        }
        if (options === null || options === void 0 ? void 0 : options.env) {
            options.env = {
                ...process.env,
                ...options.env,
            };
        }
        if (((_a = options === null || options === void 0 ? void 0 : options.env) === null || _a === void 0 ? void 0 : _a.path) && pathEnv) {
            options.env.path = pathEnv + ((0, hvigor_imports_1.isWindows)() ? ';' : ':') + options.env.path;
        }
        return {
            ...this._defaultOptions,
            ...options,
        };
    }
    handleException(e, combine) {
        var _a, _b;
        if (((_a = e.stderr) === null || _a === void 0 ? void 0 : _a.length) > 0) {
            // Print the command content to facilitate fault demarcation and locating.
            // Process sensitive information such as the password.
            const regex = /(?<pwdKeyName>-keystorePwd|-keyPwd) \S+/g;
            const command = (_b = e.command) === null || _b === void 0 ? void 0 : _b.replace(regex, '$<pwdKeyName> ***');
            this._log.debug(`ERROR: command = ${command}`);
            this._log._buildError(combine === hvigor_imports_1.LogCombineType.IGNORE ? `${this._errLog}${os.EOL}${e.message}` :
                `${this._errLog}${os.EOL}${e.stderr}`);
        }
        else {
            this._log._buildError(`${this._errLog}${os.EOL}${e.message}`);
        }
        this._log._detail(this._solution);
        this._log._printErrorAndExit(this._moduleName);
    }
    validateExecuteFile(file) {
        if (file === 'java' || file === 'javac') {
            return;
        }
        if (!fs_1.default.existsSync(path_1.default.normalize(file))) {
            this._log.printErrorExit('FILE_NOT_FOUNF_OR_UNEXCUTABLE', [file], [[file], [file]]);
        }
    }
    setupProcessFailHandler(process) {
        hvigor_imports_1.hvigorProcess.prependListener(hvigor_imports_1.HVIGOR_PROCESS_EVENT_ID.FAILED, () => {
            if (process.exitCode !== null || process.pid === undefined) {
                return;
            }
            this.killProcess(process.pid);
        });
    }
    killProcess(pid) {
        try {
            if ((0, hvigor_imports_1.isWindows)()) {
                (0, child_process_1.execSync)(`taskkill /T /F /PID ${pid}`, { windowsHide: true, env: { Path: 'C:\\Windows;C:\\Windows\\system32' }, stdio: 'ignore' });
            }
            else {
                (0, common_utils_1.killProcessAndChildren)(pid);
            }
        }
        catch (e) {
            // do nothing
        }
    }
    async handleProcessCompletion(options) {
        const { spawnChildProcess, result, filterMsgs, combine, specialLogCallBack, command, start } = options;
        return new Promise((resolve, reject) => {
            spawnChildProcess.once('close', (code) => {
                this._log.debug(`cjpm build after: ${(0, hvigor_imports_1.formatTime)((0, hvigor_imports_1.formatTimeToNumPair)(Number(process.hrtime.bigint()) - start))}`);
                this.handleStdout(result);
                this.processStderr(result, filterMsgs);
                if (code === 0) {
                    this.handleSuccessfulCompletion(result, specialLogCallBack, combine, resolve);
                }
                else {
                    reject(ProcessUtil.makeError(result.stdout.trim(), result.stderr.trim(), '', code, command.join(' '), command.join(' ')));
                }
            });
        });
    }
    handleStdout(result) {
        if ((0, common_utils_1.checkIsValid)(result.stdout) &&
            result.stdout.includes('\'module.json\' file has been replaced automatically by \'cjpm.toml\'')) {
            const reg = /\r?\ncjpm build success\r?\n/;
            if (reg.test(result.stdout)) {
                result.stdout = result.stdout.replace(reg, '');
            }
            this._log.warn(`Cangjie ${result.stdout}`);
        }
    }
    processStderr(result, filterMsgs) {
        if (result.errBuffer.length > 0) {
            const stderr = this.decodeStderr(result.errBuffer);
            let error = stderr.replace(/^error(?:\x1b\[0m)?:/gm, '\x1b[31merror\x1b[0m:');
            error = this.extractErrors(error);
            filterMsgs === null || filterMsgs === void 0 ? void 0 : filterMsgs.forEach(item => {
                error = error.replace(item, '');
            });
            result.stderr = error.trim();
        }
    }
    extractErrors(errorOutput) {
        var _a;
        // 正则表达式解释：
        // 1. (\x1b\[31merror\x1b\[0m:): 匹配错误开头（红色"error"文本）
        // 2. ([\s\S]*?): 非贪婪匹配任意字符（包括换行）
        // 3. (?=\r\r\n\r\r\n|\x1b\[31merror\x1b\[0m:|$): 前瞻断言，匹配结束条件
        const errorRegex = /(?<errorItem>\x1b\[31merror\x1b\[0m:[\s\S]*?)(?=\r?\r?\n\r?\r?\n|\x1b\[31merror\x1b\[0m:|$)/g;
        const errors = [];
        let match;
        let lastIndex = 0;
        let resContent = '';
        let firstMatchStartIndex = -1;
        const tempMatch = errorRegex.exec(errorOutput);
        if (tempMatch) {
            firstMatchStartIndex = tempMatch.index;
            errorRegex.lastIndex = 0;
        }
        let preContent = '';
        if (firstMatchStartIndex > 0) {
            preContent = errorOutput.substring(0, firstMatchStartIndex).trim();
            lastIndex = firstMatchStartIndex;
        }
        while ((match = errorRegex.exec(errorOutput)) !== null) {
            const error = (_a = match.groups) === null || _a === void 0 ? void 0 : _a.errorItem;
            if (error !== undefined) {
                lastIndex = errorRegex.lastIndex;
                errors.push(this.addFoldContent(error));
            }
        }
        resContent = errors.join('\r\r\n\r\r\n');
        if (preContent.length > 0) {
            resContent = `${preContent}\r\r\n${resContent}`;
        }
        const summaryContent = errorOutput.slice(lastIndex);
        resContent += summaryContent;
        return resContent;
    }
    addFoldContent(content) {
        if (content.includes('the error occurs after the macro is expanded')) {
            return content.replace(/\n/g, '\n\u001b[36m[Error Detail]\u001b[0m ');
        }
        return content;
    }
    decodeStderr(errBuffer) {
        const regex = /(?<errGeneratedNum>\d+) error(?<gNums>s)? generated, (?<errPrintedNum>\d+) error(?<pNums>s)? printed\./;
        const stderr = hvigor_imports_1.iconv.decode(errBuffer, this._ohosCharset);
        return (0, hvigor_imports_1.isWindows)() && regex.test(stderr) ? hvigor_imports_1.iconv.decode(errBuffer, 'utf-8') : stderr;
    }
    handleSuccessfulCompletion(result, specialLogCallBack, combine, resolve) {
        if (specialLogCallBack === null || specialLogCallBack === void 0 ? void 0 : specialLogCallBack(result, this._ohosCharset)) {
            resolve === null || resolve === void 0 ? void 0 : resolve();
            return;
        }
        if (combine === hvigor_imports_1.LogCombineType.DEBUG) {
            this._log.debug(result.stderr);
        }
        if (combine === hvigor_imports_1.LogCombineType.WARN) {
            this._log.warn(result.stderr);
        }
        resolve === null || resolve === void 0 ? void 0 : resolve();
    }
}
exports.ProcessUtil = ProcessUtil;
//# sourceMappingURL=process-util.js.map