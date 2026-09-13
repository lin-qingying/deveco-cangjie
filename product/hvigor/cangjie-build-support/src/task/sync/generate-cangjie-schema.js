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
exports.GenerateCangjieSchema = void 0;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const hvigor_imports_1 = require("../../../types/hvigor-imports");
const constants_1 = require("../../constants/constants");
const cangjie_file_util_1 = require("../../utils/cangjie-file-util");
const cangjie_logger_1 = require("../../log/cangjie-logger");
/**
 * generate cangjie schema json file
 *
 * @since 2025/3/9
 */
class GenerateCangjieSchema {
    constructor(ideaConfigPath) {
        this.geCjSchemaLogger = cangjie_logger_1.CangjieLogger.getLogger(GenerateCangjieSchema.name);
        this.supportedLanguages = [
            {
                suffix: '',
                cangjieOptionsConfig: constants_1.CANGJIE_OPTIONS_CONFIG,
                cangjieOptionsHarConfig: constants_1.CANGJIE_OPTIONS_HAR_CONFIG,
            },
            {
                suffix: '_zh',
                cangjieOptionsConfig: constants_1.CANGJIE_OPTIONS_CONFIG_ZH,
                cangjieOptionsHarConfig: constants_1.CANGJIE_OPTIONS_HAR_CONFIG_ZH,
            },
        ];
        this.ideaConfigPath = path_1.default.resolve(ideaConfigPath, constants_1.CJ_PLUGIN_CACHE_DIR);
    }
    static getInstance(ideaConfigPath, isCangjiePluginEnabled = false) {
        if (GenerateCangjieSchema.instance === undefined) {
            GenerateCangjieSchema.instance = new GenerateCangjieSchema(ideaConfigPath);
            if (isCangjiePluginEnabled) {
                GenerateCangjieSchema.instance.generateCangjieSchema();
            }
        }
        else if (isCangjiePluginEnabled) {
            if (!GenerateCangjieSchema.instance.checkSchemaExists()) {
                GenerateCangjieSchema.instance.generateCangjieSchema();
            }
        }
        else {
            // do nothing
        }
        return GenerateCangjieSchema.instance;
    }
    /**
     * delete schema
     */
    deleteSchema() {
        const baseFiles = [
            this.getModuleSchema(),
            this.getHarSchema(),
            this.getProjectSchema(),
        ];
        for (const baseFile of baseFiles) {
            for (const lang of this.supportedLanguages) {
                const fileToDelete = this.getLocalizedPath(baseFile, lang.suffix);
                if (fs_1.default.existsSync(fileToDelete)) {
                    fs_1.default.unlinkSync(fileToDelete);
                }
            }
        }
    }
    /**
     * replace schema
     */
    replaceSchema() {
        const moduleSchema = this.getModuleSchema();
        if (fs_1.default.existsSync(moduleSchema)) {
            this.addValidator(moduleSchema, hvigor_imports_1.BuildProfileSchemaFileConst.HAP_MODULE_BUILD_PROFILE_SCHEMA_PATH, false);
        }
        const harSchema = this.getHarSchema();
        if (fs_1.default.existsSync(harSchema)) {
            this.addValidator(harSchema, hvigor_imports_1.BuildProfileSchemaFileConst.HAR_MODULE_BUILD_PROFILE_SCHEMA_PATH, false);
        }
        const projectSchema = this.getProjectSchema();
        if (fs_1.default.existsSync(projectSchema)) {
            this.addValidator(projectSchema, hvigor_imports_1.BuildProfileSchemaFileConst.PROJECT_BUILD_PROFILE_SCHEMA_PATH, false);
            this.addValidator(projectSchema, hvigor_imports_1.BuildProfileSchemaFileConst.PROJECT_BUILD_PROFILE_SCHEMA_PATH, true);
        }
    }
    addValidator(schemaPath, schemaPathDest, changeAppSchema) {
        const key = `${schemaPathDest}:${changeAppSchema}`;
        const validator = hvigor_imports_1.ValidatorStore.addValidator(schemaPath, changeAppSchema);
        hvigor_imports_1.ValidatorStore.getValidatorMap().set(key, validator);
    }
    initUpdateContent() {
        const updateSchemaMap = new Map();
        // 遍历所有语言配置，统一生成
        for (const lang of this.supportedLanguages) {
            this.generateConfigsForLang(lang, updateSchemaMap);
        }
        return updateSchemaMap;
    }
    generateConfigsForLang(lang, resultMap) {
        const { suffix, cangjieOptionsConfig, cangjieOptionsHarConfig } = lang;
        const updateHarConfigs = new Map();
        updateHarConfigs.set(['definitions', 'buildOption', 'propertyNames', 'enum'], 'cangjieOptions');
        updateHarConfigs.set(['definitions', 'buildOption', 'properties'], cangjieOptionsHarConfig);
        updateHarConfigs.set(['properties', 'buildOption', 'propertyNames', 'enum'], 'cangjieOptions');
        updateHarConfigs.set(['then', 'properties', 'buildOption', 'propertyNames', 'enum'], 'cangjieOptions');
        const updateModuleConfigs = new Map();
        updateModuleConfigs.set(['definitions'], cangjieOptionsConfig);
        updateModuleConfigs.set(['definitions', 'buildOption', 'propertyNames', 'enum'], 'cangjieOptions');
        updateModuleConfigs.set(['definitions', 'buildOption', 'properties'], {
            cangjieOptions: {
                $ref: '#/definitions/cangjieOptions',
            },
        });
        updateModuleConfigs.set(['definitions', 'buildOptionSetItems', 'propertyNames', 'enum'], 'cangjieOptions');
        updateModuleConfigs.set(['definitions', 'buildOptionSetItems', 'properties'], {
            cangjieOptions: {
                $ref: '#/definitions/cangjieOptions',
            },
        });
        const updateProjectConfigs = new Map();
        updateProjectConfigs.set(['definitions', 'buildOption', 'propertyNames', 'enum'], 'cangjieOptions');
        updateProjectConfigs.set(['definitions', 'buildOption', 'properties'], cangjieOptionsConfig);
        resultMap.set(this.getLocalizedPath(hvigor_imports_1.BuildProfileSchemaFileConst.HAR_MODULE_BUILD_PROFILE_SCHEMA_PATH, suffix), updateHarConfigs);
        resultMap.set(this.getLocalizedPath(hvigor_imports_1.BuildProfileSchemaFileConst.HAP_MODULE_BUILD_PROFILE_SCHEMA_PATH, suffix), updateModuleConfigs);
        resultMap.set(this.getLocalizedPath(hvigor_imports_1.BuildProfileSchemaFileConst.PROJECT_BUILD_PROFILE_SCHEMA_PATH, suffix), updateProjectConfigs);
    }
    generateCangjieSchema() {
        try {
            (0, cangjie_file_util_1.createDir)(this.ideaConfigPath);
            const updateSchemaMap = this.initUpdateContent();
            for (const [schemaPath, configMap] of updateSchemaMap) {
                if (!fs_1.default.existsSync(schemaPath)) {
                    continue;
                }
                const schemaData = JSON.parse(fs_1.default.readFileSync(schemaPath, 'utf-8'));
                for (const [keys, value] of configMap) {
                    this.addProperty(schemaData, keys, value);
                }
                const newContent = JSON.stringify(schemaData, null, 2);
                const destSchemaPath = path_1.default.join(this.ideaConfigPath, path_1.default.basename(schemaPath));
                let contentChanged = true;
                if (fs_1.default.existsSync(destSchemaPath)) {
                    const oldContent = fs_1.default.readFileSync(destSchemaPath, 'utf-8');
                    contentChanged = oldContent !== newContent;
                }
                if (contentChanged) {
                    this.geCjSchemaLogger.debug(`Start update cangjie schema file :${destSchemaPath}`);
                    fs_1.default.writeFileSync(destSchemaPath, newContent, 'utf-8');
                }
            }
        }
        catch (error) {
            this.geCjSchemaLogger.debug('Generate cangjie schema file failed.');
        }
    }
    addProperty(schema, keys, newProperty) {
        let current = schema;
        for (const key of keys) {
            if (!current[key]) {
                current[key] = {};
            }
            current = current[key];
        }
        if (typeof newProperty === 'string') {
            if (!current.includes(newProperty)) {
                current.push(newProperty);
            }
        }
        else {
            for (const prop of Object.keys(newProperty)) {
                if (!Object.prototype.hasOwnProperty.call(current, prop)) {
                    current[prop] = newProperty[prop];
                }
            }
        }
    }
    checkSchemaExists() {
        const baseFiles = [
            GenerateCangjieSchema.instance.getModuleSchema(),
            GenerateCangjieSchema.instance.getHarSchema(),
            GenerateCangjieSchema.instance.getProjectSchema(),
        ];
        for (const baseFile of baseFiles) {
            for (const lang of GenerateCangjieSchema.instance.supportedLanguages) {
                const fileToDelete = GenerateCangjieSchema.instance.getLocalizedPath(baseFile, lang.suffix);
                if (!fs_1.default.existsSync(fileToDelete)) {
                    return false;
                }
            }
        }
        return true;
    }
    getLocalizedPath(originalPath, suffix) {
        if (suffix === '') {
            return originalPath;
        }
        const dir = path_1.default.dirname(originalPath);
        const ext = path_1.default.extname(originalPath);
        const name = path_1.default.basename(originalPath, ext);
        return path_1.default.join(dir, `${name}${suffix}${ext}`);
    }
    getProjectSchema() {
        return path_1.default.resolve(this.ideaConfigPath, path_1.default.basename(hvigor_imports_1.BuildProfileSchemaFileConst.PROJECT_BUILD_PROFILE_SCHEMA_PATH));
    }
    getHarSchema() {
        return path_1.default.resolve(this.ideaConfigPath, path_1.default.basename(hvigor_imports_1.BuildProfileSchemaFileConst.HAR_MODULE_BUILD_PROFILE_SCHEMA_PATH));
    }
    getModuleSchema() {
        return path_1.default.resolve(this.ideaConfigPath, path_1.default.basename(hvigor_imports_1.BuildProfileSchemaFileConst.HAP_MODULE_BUILD_PROFILE_SCHEMA_PATH));
    }
}
exports.GenerateCangjieSchema = GenerateCangjieSchema;
//# sourceMappingURL=generate-cangjie-schema.js.map