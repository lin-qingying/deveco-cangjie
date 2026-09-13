"use strict";
/*
 * Copyright (c) Huawei Technologies Co., Ltd. 2026-2026. All rights reserved.
 * This source file is part of the Cangjie project, licensed under Apache-2.0
 * with Runtime Library Exception.
 *
 * See https://cangjie-lang.cn/pages/LICENSE for license information.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CANGJIE_OPTIONS_HAR_CONFIG = exports.CANGJIE_OPTIONS_CONFIG = exports.TPC_DEPEND_LIBS = exports.STD_DEPEND_LIBS_MAP_50 = exports.ASAN_RUNTIME_DEPEND_LIBS = exports.COMPATIBILITY_RUNTIME_LIBS_50 = exports.DEFAULT_COPY_RUNTIME_LIBS_50 = exports.BIN_DEPEND_LIBS_MAP = exports.STD_DEMAND_ALL_LIBS = exports.ASAN_RUNTIME_LIBS = exports.LOADER_SO_LIBS = exports.DEMAND_BIN_PACKAGES = exports.DEMAND_SRC_PACKAGES = exports.CURRENT_IDE_VERSION = exports.COMBINED = exports.BUILD = exports.PROFILE = exports.STD_REQUIRES = exports.CJPM_DEBUG_ARGUMENT = exports.LIBRARY_FILE_REGEXP = exports.ASAN_ENABLED_CONFIG = exports.CJ_ENV_CACHE_FILE = exports.CJ_PLUGIN_CONFIG_FILE = exports.CJ_PLUGIN_CACHE_DIR = exports.SRC_DIR = exports.BIN_DEPENDENCIES = exports.C = exports.FFI = exports.PACKAGE_OPTION = exports.PATH_OPTION = exports.TARGET = exports.PACKAGE_REQUIRES = exports.DEV_DEPENDENCIES = exports.CJPM_DEFAULT_PATH = exports.GIT_COMMIT_ID = exports.GIT = exports.PATH = exports.REQUIRES = exports.DEPENDENCIES = exports.VERSION = exports.NAME = exports.PACKAGE = exports.CJPM_TOML_NAME = exports.CANGJIE_NAME = exports.CJ_HAR_SCHEMA_CONFIG_ZH = exports.CJ_SCHEMA_CONFIG_ZH = exports.CJ_HAR_SCHEMA_CONFIG = exports.CJ_SCHEMA_CONFIG = exports.CJ_COLLECT_LIBS_CONFIG = exports.CJ_CONFIG = void 0;
exports.CANGJIE_OPTIONS = exports.CJPM_TEST_EXECUTABLE_FILES_PREFIX = exports.CJPM_TEST_SUCCESS_FLAG = exports.CANGJIE_OPTIONS_HAR_CONFIG_ZH = exports.CANGJIE_OPTIONS_CONFIG_ZH = void 0;
const hvigor_imports_1 = require("../../types/hvigor-imports");
exports.CJ_CONFIG = require(`${__dirname}/../../res/cangjie-build-config.json`);
exports.CJ_COLLECT_LIBS_CONFIG = require(`${__dirname}/../../res/cangjie-collect-libs-config.json`);
exports.CJ_SCHEMA_CONFIG = require(`${__dirname}/../../res/cangjie-schema-config.json`);
exports.CJ_HAR_SCHEMA_CONFIG = require(`${__dirname}/../../res/cangjie-har-schema-config.json`);
exports.CJ_SCHEMA_CONFIG_ZH = require(`${__dirname}/../../res/cangjie-schema-config_zh.json`);
exports.CJ_HAR_SCHEMA_CONFIG_ZH = require(`${__dirname}/../../res/cangjie-har-schema-config_zh.json`);
exports.CANGJIE_NAME = 'cangjie';
exports.CJPM_TOML_NAME = 'cjpm.toml';
exports.PACKAGE = 'package';
exports.NAME = 'name';
exports.VERSION = 'version';
exports.DEPENDENCIES = 'dependencies';
exports.REQUIRES = 'requires';
exports.PATH = 'path';
exports.GIT = 'git';
exports.GIT_COMMIT_ID = 'commitId';
exports.CJPM_DEFAULT_PATH = '.cjpm';
exports.DEV_DEPENDENCIES = 'dev-dependencies';
exports.PACKAGE_REQUIRES = 'package-requires';
exports.TARGET = 'target';
exports.PATH_OPTION = 'path-option';
exports.PACKAGE_OPTION = 'package-option';
exports.FFI = 'ffi';
exports.C = 'c';
exports.BIN_DEPENDENCIES = 'bin-dependencies';
exports.SRC_DIR = 'src-dir';
exports.CJ_PLUGIN_CACHE_DIR = 'cj-plugin-cache';
exports.CJ_PLUGIN_CONFIG_FILE = 'cangjie-config.json';
exports.CJ_ENV_CACHE_FILE = 'cj-env-cache.json';
exports.ASAN_ENABLED_CONFIG = 'app.asanEnabled';
exports.LIBRARY_FILE_REGEXP = '.*\\.so(.*[0-9])?$';
exports.CJPM_DEBUG_ARGUMENT = '-g';
exports.STD_REQUIRES = 'std-requires';
exports.PROFILE = 'profile';
exports.BUILD = 'build';
exports.COMBINED = 'combined';
exports.CURRENT_IDE_VERSION = getCurrentIdeVersion();
exports.DEMAND_SRC_PACKAGES = exports.CJ_CONFIG.demandSrcPackages;
exports.DEMAND_BIN_PACKAGES = exports.CJ_CONFIG.demandBinPackages;
exports.LOADER_SO_LIBS = exports.CJ_CONFIG.loaderSoLibs;
exports.ASAN_RUNTIME_LIBS = exports.CJ_CONFIG.asanRuntimeLibs;
exports.STD_DEMAND_ALL_LIBS = exports.CJ_CONFIG.stdDemandAllLibs;
exports.BIN_DEPEND_LIBS_MAP = new Map(Object.entries(exports.CJ_CONFIG.binPkgDependLibsMapper));
exports.DEFAULT_COPY_RUNTIME_LIBS_50 = exports.CJ_COLLECT_LIBS_CONFIG.defaultCopyRuntimeLibs50;
exports.COMPATIBILITY_RUNTIME_LIBS_50 = exports.CJ_COLLECT_LIBS_CONFIG.compatibilityRuntimeLibs50;
exports.ASAN_RUNTIME_DEPEND_LIBS = exports.CJ_COLLECT_LIBS_CONFIG.asanRuntimeDependLibs;
exports.STD_DEPEND_LIBS_MAP_50 = new Map(Object.entries(exports.CJ_COLLECT_LIBS_CONFIG.stdPkgDependLibsMapper50));
exports.TPC_DEPEND_LIBS = exports.CJ_CONFIG.tpcDependLibs;
exports.CANGJIE_OPTIONS_CONFIG = exports.CJ_SCHEMA_CONFIG.cangjieOptionsConfig;
exports.CANGJIE_OPTIONS_HAR_CONFIG = exports.CJ_HAR_SCHEMA_CONFIG.cangjieOptionsConfig;
exports.CANGJIE_OPTIONS_CONFIG_ZH = exports.CJ_SCHEMA_CONFIG_ZH.cangjieOptionsConfig;
exports.CANGJIE_OPTIONS_HAR_CONFIG_ZH = exports.CJ_HAR_SCHEMA_CONFIG_ZH.cangjieOptionsConfig;
exports.CJPM_TEST_SUCCESS_FLAG = 'cjpm test success';
exports.CJPM_TEST_EXECUTABLE_FILES_PREFIX = 'Executable files at';
exports.CANGJIE_OPTIONS = 'cangjieOptions';
function getCurrentIdeVersion() {
    const parts = hvigor_imports_1.VersionConst.CURRENT_MODEL_VERSION.split('.');
    return parts.length >= 3 ? parts.slice(0, 2).join('.') : exports.CJ_CONFIG.currentIdeVersion;
}
//# sourceMappingURL=constants.js.map