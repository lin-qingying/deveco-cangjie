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
exports.isCangjieHar = exports.deleteIfNoFiles = exports.copySpecifiedFiles = exports.linkFile = exports.walkSyncWithFilter = exports.walkSync = exports.copyAllSubFilesNoDir = exports.copyAllSubFilesWithDir = exports.readAsanEnabled = exports.readTomlSrcDir = exports.readModuleConfigToml = exports.readModuleConfigTomlName = exports.copyLibsCommon = exports.validateCangjieEntry = exports.readPackageNameDirect = exports.readPackageName = exports.readTomlStringValue = exports.readTomlContent = exports.areChildPath = exports.hasArktsCangjieModule = exports.hasCangjieModule = exports.hasEtsModule = exports.onlyCangjieModule = exports.syscapApiConfigPath = exports.cangjieSrcRelatePath = exports.buildLogRelatePath = exports.deleteExtensionFiles = exports.createDir = exports.traverseDir = exports.matchFiles = exports.clearDir = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const toml_export_1 = require("./toml/toml-export");
const constants_1 = require("../constants/constants");
const common_utils_1 = require("./common-utils");
const hvigor_imports_1 = require("../../types/hvigor-imports");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
const cangjie_build_dir_const_1 = require("../constants/cangjie-build-dir-const");
const cfuLogger = hvigor_imports_1.OhosLogger.getLogger('cangjie-file-util');
/**
 * Clear Folder Contents
 * @param {string} filePath
 */
function clearDir(filePath) {
    try {
        fs_1.default.rmSync(filePath, { recursive: true, force: true, maxRetries: 3 });
    }
    catch (e) {
        cfuLogger.printErrorExit('DELETE_FILE_ERROR', [filePath]);
    }
}
exports.clearDir = clearDir;
function matchFiles(dir, regex) {
    const files = [];
    traverseDir(dir, regex, files);
    return files;
}
exports.matchFiles = matchFiles;
function traverseDir(currentDir, regex, files) {
    if (!(0, common_utils_1.checkIsValid)(currentDir) || !fs_1.default.existsSync(currentDir)) {
        return;
    }
    fs_1.default.readdirSync(currentDir).forEach((file) => {
        const filePath = path_1.default.join(currentDir, file);
        const stats = fs_1.default.statSync(filePath);
        if (stats.isDirectory()) {
            traverseDir(filePath, regex, files);
        }
        else if (regex.test(file)) {
            files.push(filePath);
        }
        else {
            // do nothing
        }
    });
}
exports.traverseDir = traverseDir;
function createDir(fileDir) {
    if (!fs_1.default.existsSync(fileDir)) {
        fs_1.default.mkdirSync(fileDir, { recursive: true });
        return true;
    }
    return false;
}
exports.createDir = createDir;
function deleteExtensionFiles(dir, extension) {
    const files = fs_1.default.readdirSync(dir);
    if (files === null || files === undefined || files.length === 0) {
        return;
    }
    files.forEach(file => {
        // 获取文件的完整路径
        const fullPath = path_1.default.join(dir, file);
        const stat = fs_1.default.statSync(fullPath);
        if (stat.isDirectory()) {
            deleteExtensionFiles(fullPath, extension);
        }
        else if (stat.isFile() && file.endsWith(extension)) {
            fs_1.default.unlinkSync(fullPath);
        }
        else {
            // do nothing
        }
    });
}
exports.deleteExtensionFiles = deleteExtensionFiles;
function buildLogRelatePath() {
    return path_1.default.join('.idea', '.deveco', 'cangjie', 'build-logs');
}
exports.buildLogRelatePath = buildLogRelatePath;
function cangjieSrcRelatePath() {
    return path_1.default.join('src', 'main', 'cangjie');
}
exports.cangjieSrcRelatePath = cangjieSrcRelatePath;
function syscapApiConfigPath() {
    return path_1.default.join('.idea', '.deveco', 'cangjie', 'syscap_api_config.json');
}
exports.syscapApiConfigPath = syscapApiConfigPath;
function onlyCangjieModule(moduleDir) {
    return !hasEtsModule(moduleDir) && hasCangjieModule(moduleDir);
}
exports.onlyCangjieModule = onlyCangjieModule;
function hasEtsModule(moduleDir) {
    return fs_1.default.existsSync(path_1.default.resolve(moduleDir, 'src', 'main', 'ets'));
}
exports.hasEtsModule = hasEtsModule;
function hasCangjieModule(moduleDir) {
    return (0, common_utils_1.checkIsValid)(moduleDir) && fs_1.default.existsSync(path_1.default.resolve(moduleDir, cangjieSrcRelatePath()));
}
exports.hasCangjieModule = hasCangjieModule;
function hasArktsCangjieModule(moduleDir) {
    return hasEtsModule(moduleDir) && hasCangjieModule(moduleDir);
}
exports.hasArktsCangjieModule = hasArktsCangjieModule;
/**
 * Compare whether two paths are the same.
 * @param path1 First path
 * @param path2 Second path
 * @returns If path2 is a subpath of path1, true is returned. Otherwise, false is returned.
 */
function areChildPath(path1, path2) {
    // Resolve paths to absolute paths and normalize
    const normalizedPath1 = path_1.default.normalize(path_1.default.resolve(path1));
    const normalizedPath2 = path_1.default.normalize(path_1.default.resolve(path2));
    // Compare Two Paths
    return normalizedPath2.startsWith(normalizedPath1);
}
exports.areChildPath = areChildPath;
function readTomlContent(tomlPath, logger) {
    let tomlData = {};
    if (!fs_1.default.existsSync(tomlPath)) {
        return tomlData;
    }
    const data = fs_1.default.readFileSync(tomlPath, 'utf8');
    try {
        tomlData = new toml_export_1.TOML().parse(data);
    }
    catch (e) {
        const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
        logger.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${tomlPath}:${e.errorLine}:${e.errorColumn}`]);
    }
    return tomlData;
}
exports.readTomlContent = readTomlContent;
function readTomlStringValue(tomlPath, keys, logger) {
    var _a;
    const tomlData = readTomlContent(tomlPath, logger);
    const value = keys.reduce((acc, key) => acc === null || acc === void 0 ? void 0 : acc[key], tomlData);
    return (_a = value) !== null && _a !== void 0 ? _a : '';
}
exports.readTomlStringValue = readTomlStringValue;
function readPackageName(tomlPath, logger) {
    const tomlData = readTomlContent(tomlPath, logger);
    if (!Object.prototype.hasOwnProperty.call(tomlData, constants_1.PACKAGE) ||
        !Object.prototype.hasOwnProperty.call(tomlData[constants_1.PACKAGE], constants_1.NAME)) {
        return '';
    }
    return tomlData[constants_1.PACKAGE][constants_1.NAME];
}
exports.readPackageName = readPackageName;
function readPackageNameDirect(tomlData) {
    if (tomlData === undefined || !Object.prototype.hasOwnProperty.call(tomlData, constants_1.PACKAGE) ||
        !Object.prototype.hasOwnProperty.call(tomlData[constants_1.PACKAGE], constants_1.NAME)) {
        return '';
    }
    return tomlData[constants_1.PACKAGE][constants_1.NAME];
}
exports.readPackageNameDirect = readPackageNameDirect;
function validateCangjieEntry(rootPackage, srcEntry) {
    return (0, common_utils_1.checkIsValid)(rootPackage) && (0, common_utils_1.checkIsValid)(srcEntry) && srcEntry.startsWith(`${rootPackage}.`) &&
        srcEntry.substring(rootPackage.length + 1).length > 0 &&
        !(srcEntry.substring(rootPackage.length + 1).includes('.'));
}
exports.validateCangjieEntry = validateCangjieEntry;
async function copyLibsCommon(libPath, destPath) {
    if (libPath === undefined || !fs_1.default.existsSync(libPath)) {
        return;
    }
    if (!fs_1.default.existsSync(destPath)) {
        fs_1.default.mkdirSync(destPath, { recursive: true });
    }
    const childFiles = fs_1.default.readdirSync(libPath, { withFileTypes: true });
    for (const file of childFiles) {
        const fileName = file.name;
        if (file.isDirectory() || path_1.default.extname(fileName) !== '.so') {
            continue;
        }
        await linkFile(path_1.default.resolve(libPath, fileName), path_1.default.resolve(destPath, fileName));
    }
}
exports.copyLibsCommon = copyLibsCommon;
function readModuleConfigTomlName(targetService, logger) {
    const tomlPath = readModuleConfigToml(targetService);
    if (!fs_1.default.existsSync(tomlPath)) {
        return '';
    }
    const packageName = readPackageName(tomlPath, logger);
    if (!(0, common_utils_1.checkIsValid)(packageName)) {
        logger.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [`    ${constants_1.PACKAGE}.${constants_1.NAME} is invalid`, tomlPath]);
        return '';
    }
    return packageName;
}
exports.readModuleConfigTomlName = readModuleConfigTomlName;
function readModuleConfigToml(targetService) {
    var _a;
    let tomlPath = (_a = targetService.getBuildOption().cangjieOptions) === null || _a === void 0 ? void 0 : _a.path;
    if (tomlPath === undefined) {
        return '';
    }
    if (!path_1.default.isAbsolute(tomlPath)) {
        const moduleModel = targetService.getModuleService().getModuleModel();
        tomlPath = path_1.default.resolve(moduleModel.getProjectDir(), tomlPath);
    }
    if (fs_1.default.existsSync(tomlPath)) {
        return tomlPath;
    }
    return '';
}
exports.readModuleConfigToml = readModuleConfigToml;
function readTomlSrcDir(tomlData) {
    if (tomlData === undefined ||
        !Object.prototype.hasOwnProperty.call(tomlData, constants_1.PACKAGE) ||
        !Object.prototype.hasOwnProperty.call(tomlData[constants_1.PACKAGE], constants_1.SRC_DIR)) {
        return 'src';
    }
    const srcDir = tomlData[constants_1.PACKAGE][constants_1.SRC_DIR];
    if (srcDir === null || srcDir === '') {
        return 'src';
    }
    return srcDir;
}
exports.readTomlSrcDir = readTomlSrcDir;
function readAsanEnabled(appJsonPath, logger) {
    if (!fs_1.default.existsSync(appJsonPath)) {
        logger.debug(`'${appJsonPath}' is not exist.`);
        return false;
    }
    const json5Obj = hvigor_imports_1.Json5Reader.getJson5Obj(appJsonPath);
    if (json5Obj === undefined) {
        return false;
    }
    return Boolean(hvigor_imports_1.Json5Reader.getJson5ObjProp(json5Obj, constants_1.ASAN_ENABLED_CONFIG));
}
exports.readAsanEnabled = readAsanEnabled;
async function copyAllSubFilesWithDir(srcPath, destPath) {
    if (!fs_1.default.existsSync(srcPath)) {
        return;
    }
    const files = walkSync(srcPath);
    for (const filePath of files) {
        const stripFileAbsolutePath = path_1.default.resolve(destPath, filePath);
        const source = path_1.default.resolve(srcPath, filePath);
        if (!fs_1.default.lstatSync(source).isDirectory()) {
            await linkFile(source, stripFileAbsolutePath);
        }
    }
}
exports.copyAllSubFilesWithDir = copyAllSubFilesWithDir;
async function copyAllSubFilesNoDir(srcPath, destPath) {
    if (!fs_1.default.existsSync(srcPath)) {
        return;
    }
    const files = walkSync(srcPath);
    for (const filePath of files) {
        const stripFileAbsolutePath = path_1.default.resolve(destPath, path_1.default.basename(filePath));
        const source = path_1.default.resolve(srcPath, filePath);
        if (!fs_1.default.lstatSync(source).isDirectory()) {
            await linkFile(source, stripFileAbsolutePath);
        }
    }
}
exports.copyAllSubFilesNoDir = copyAllSubFilesNoDir;
function walkSync(dirPath) {
    const dirStack = ['.'];
    const files = [];
    while (dirStack.length) {
        const rel = dirStack.pop();
        if (rel === undefined) {
            continue;
        }
        const abs = path_1.default.join(dirPath, rel);
        const childFiles = fs_1.default.readdirSync(abs, { withFileTypes: true });
        for (const dirent of childFiles) {
            const nextRel = path_1.default.join(rel, dirent.name);
            if (dirent.isDirectory()) {
                dirStack.push(nextRel);
            }
            else if (dirent.isFile()) {
                files.push(nextRel.replace(/^[./\\]+/, ''));
            }
            else {
                // do nothing
            }
        }
    }
    return files;
}
exports.walkSync = walkSync;
function walkSyncWithFilter(dirPath, extendName, demandPkgs) {
    if (!fs_1.default.existsSync(dirPath)) {
        return [];
    }
    const dirStack = ['.'];
    const files = [];
    while (dirStack.length) {
        const rel = dirStack.pop();
        if (rel === undefined) {
            continue;
        }
        const abs = path_1.default.join(dirPath, rel);
        const childFiles = fs_1.default.readdirSync(abs, { withFileTypes: true });
        for (const dirent of childFiles) {
            const nextRel = path_1.default.join(rel, dirent.name);
            if (dirent.isDirectory() && !demandPkgs.includes(dirent.name)) {
                dirStack.push(nextRel);
            }
            else if (dirent.isFile() && dirent.name.endsWith(extendName)) {
                files.push(nextRel.replace(/^[./\\]+/, ''));
            }
            else {
                // do nothing
            }
        }
    }
    return files;
}
exports.walkSyncWithFilter = walkSyncWithFilter;
async function linkFile(srcFile, destFile) {
    const realFilePath = getRealFilePath(srcFile);
    if (!(await hvigor_imports_1.FileUtilOhos.exists(realFilePath))) {
        return;
    }
    try {
        fs_1.default.rmSync(destFile, { recursive: true, force: true, maxRetries: 3 });
    }
    catch (e) {
        const message = e instanceof Error ? e.message : 'Unknown error';
        cfuLogger.printErrorExit('DELETE_FILE_FAILED', [destFile, message]);
    }
    try {
        await hvigor_imports_1.FileUtilOhos.linkFile(realFilePath, destFile);
    }
    catch (e) {
        const message = e instanceof Error ? e.message : 'Unknown error';
        cfuLogger.printErrorExit('COPY_FILE_FAILED', [message]);
    }
}
exports.linkFile = linkFile;
async function copySpecifiedFiles(files, srcPath, destPath) {
    if (srcPath === undefined || !fs_1.default.existsSync(srcPath) || files.length === 0) {
        return;
    }
    for (const file of files) {
        const libSo = path_1.default.resolve(srcPath, file);
        if (!fs_1.default.existsSync(libSo)) {
            continue;
        }
        const destFile = path_1.default.resolve(destPath, file);
        await linkFile(libSo, destFile);
    }
}
exports.copySpecifiedFiles = copySpecifiedFiles;
async function hasAnyFile(dirPath) {
    const entries = fs_1.default.readdirSync(dirPath, { withFileTypes: true });
    let hasFiles = false;
    for (const entry of entries) {
        const fullPath = path_1.default.join(dirPath, entry.name);
        if (entry.isFile() || entry.isSymbolicLink()) {
            hasFiles = true;
        }
        else if (entry.isDirectory()) {
            const subDirHasFiles = await hasAnyFile(fullPath);
            if (subDirHasFiles) {
                hasFiles = true;
            }
            else {
                fs_1.default.rmSync(fullPath, { recursive: true, force: true });
            }
        }
    }
    return hasFiles;
}
/**
 * 检查目录是否为空（无文件），如果是则删除
 * @param dirPath 目录路径
 * @returns 如果目录被删除返回 true，否则返回 false
 */
async function deleteIfNoFiles(dirPath) {
    if (!fs_1.default.existsSync(dirPath)) {
        return false;
    }
    const containsFiles = await hasAnyFile(dirPath);
    if (!containsFiles) {
        fs_1.default.rmSync(dirPath, { recursive: true, force: true });
        return true;
    }
    return false;
}
exports.deleteIfNoFiles = deleteIfNoFiles;
function getRealFilePath(libSoParam) {
    let libSo = libSoParam;
    if (fs_1.default.lstatSync(libSo).isSymbolicLink()) {
        let libSoSrcPath = fs_1.default.readlinkSync(libSo);
        if (!path_1.default.isAbsolute(libSoSrcPath)) {
            libSoSrcPath = path_1.default.resolve(path_1.default.dirname(libSo), libSoSrcPath);
        }
        libSo = libSoSrcPath;
    }
    return libSo;
}
function isCangjieHar(dirPath) {
    if (!fs_1.default.existsSync(dirPath) || !fs_1.default.statSync(dirPath).isDirectory()) {
        return false;
    }
    if (fs_1.default.existsSync(path_1.default.join(dirPath, cangjieSrcRelatePath()))) {
        return true;
    }
    for (const key in cangjie_cpu_abi_enum_1.AbiEnum) {
        if (!Object.prototype.hasOwnProperty.call(cangjie_cpu_abi_enum_1.AbiEnum, key)) {
            continue;
        }
        const abi = cangjie_cpu_abi_enum_1.AbiEnum[key];
        const binDependPath = path_1.default.join(dirPath, 'libs', abi, cangjie_build_dir_const_1.CjBuildDirConst.BIN_LIBS);
        if (!fs_1.default.existsSync(binDependPath)) {
            continue;
        }
        const files = fs_1.default.readdirSync(binDependPath);
        for (const file of files) {
            const childDir = path_1.default.join(binDependPath, file);
            if (!fs_1.default.existsSync(childDir) || !fs_1.default.statSync(childDir).isDirectory()) {
                return false;
            }
            const childFiles = fs_1.default.readdirSync(childDir);
            if (childFiles.some(childFile => childFile.endsWith('.cjo'))) {
                return true;
            }
        }
    }
    return false;
}
exports.isCangjieHar = isCangjieHar;
//# sourceMappingURL=cangjie-file-util.js.map