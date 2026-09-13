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
exports.AbstractGenerateCangjieResource = void 0;
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const hvigor_imports_1 = require("../../types/hvigor-imports");
const base_cangjie_task_1 = require("./base-cangjie-task");
const constants_1 = require("../constants/constants");
const common_utils_1 = require("../utils/common-utils");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const toml_export_1 = require("../utils/toml/toml-export");
const cangjie_logger_1 = require("../log/cangjie-logger");
/**
 * abstract generate cangjie resource
 *
 * @since 2024/1/6
 */
class AbstractGenerateCangjieResource extends base_cangjie_task_1.BaseCangjieTask {
    constructor(taskService, taskDetails) {
        super(taskService, taskDetails);
        this.agcrLogger = cangjie_logger_1.CangjieLogger.getLogger(AbstractGenerateCangjieResource.name);
    }
    declareInputFiles() {
        if (!(0, cangjie_file_util_1.onlyCangjieModule)(this.moduleModel.getProjectDir())) {
            return new hvigor_imports_1.FileSet();
        }
        const fileSet = super.declareInputFiles();
        const moduleJson5 = path_1.default.resolve(this.moduleModel.getProjectDir(), 'src', 'main', 'module.json5');
        if (fs_1.default.existsSync(moduleJson5)) {
            fileSet.addEntry(moduleJson5, { isDirectory: false });
        }
        if (fs_1.default.existsSync(this.cjpmTomlPath)) {
            fileSet.addEntry(this.cjpmTomlPath, { isDirectory: false });
        }
        if (hvigor_imports_1.InjectUtil.isOhosTest()) {
            const testModuleJson = path_1.default.join(this.moduleModel.getProjectDir(), 'src', hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET, 'module.json5');
            if (fs_1.default.existsSync(testModuleJson)) {
                fileSet.addEntry(testModuleJson, { isDirectory: false });
            }
            const moduleConfigToml = (0, cangjie_file_util_1.readModuleConfigToml)(this.targetService);
            if (fs_1.default.existsSync(moduleConfigToml)) {
                fileSet.addEntry(moduleConfigToml, { isDirectory: false });
            }
        }
        return fileSet;
    }
    declareInputs() {
        const map = new Map();
        map.set('isOhosTest', hvigor_imports_1.InjectUtil.isOhosTest());
        return map;
    }
    doTaskAction() {
        var _a;
        if (!(0, cangjie_file_util_1.onlyCangjieModule)(this.moduleModel.getProjectDir())) {
            return;
        }
        if (hvigor_imports_1.InjectUtil.isOhosTest() && this.moduleModel.isHapModule()) {
            const cangjieOptionPath = (_a = this.cangjieOption) === null || _a === void 0 ? void 0 : _a.path;
            if (cangjieOptionPath === undefined || cangjieOptionPath === null || cangjieOptionPath === '') {
                return;
            }
            this.initCjSourceDir(cangjieOptionPath);
        }
        const packageName = this.readTomlName();
        if (!this.moduleModel.isHapModule() && !hvigor_imports_1.InjectUtil.isOhosTest()) {
            return;
        }
        this.generateAbilityStageRegisters(packageName);
        this.generateAbilityRegisters(packageName);
    }
    isDependHarModule() {
        return !(this.moduleModel.isHarModule() &&
            this.targetService.getTargetData().getTargetName() !== hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET);
    }
    generateAbilityRegisters(packageName) {
        const targetSourceSetModel = this.targetService.getTargetData().getModuleSourceSetModel();
        const targetRes = targetSourceSetModel.getModuleTargetRes();
        const targetModuleOptObj = targetRes.getModuleJsonOpt();
        const abilityList = targetModuleOptObj.module.abilities;
        if (!(0, common_utils_1.checkIsValid)(abilityList)) {
            return;
        }
        let importPackages = '';
        let registerAbilities = '';
        abilityList === null || abilityList === void 0 ? void 0 : abilityList.forEach(ability => {
            const name = ability.name;
            const srcEntry = ability.srcEntry;
            if (srcEntry !== undefined && hvigor_imports_1.ValidateRegExp.STARTUP_TASK_SRC_ENTRY_REG_EXP.test(path_1.default.extname(srcEntry))) {
                return;
            }
            if (srcEntry === undefined || !(0, cangjie_file_util_1.validateCangjieEntry)(packageName, srcEntry)) {
                this.agcrLogger.printErrorExit('ABILITIES_SRC_ENTRY_IS_INCORRECT', [srcEntry, path_1.default.resolve(this.moduleModel.getProjectDir(), 'src', 'main', 'module.json5')]);
                return;
            }
            if (!(srcEntry.startsWith(`${packageName}.`) && (srcEntry === null || srcEntry === void 0 ? void 0 : srcEntry.substring(packageName.length + 1).indexOf('.')) ===
                -1)) {
                importPackages += `import ${srcEntry}\n`;
            }
            const abilityName = srcEntry.substring(srcEntry.lastIndexOf('.') + 1);
            registerAbilities +=
                `let ${name.toUpperCase()}_REGISTER_RESULT = UIAbility.registerCreator("${name}", {=> ${abilityName}()})\n`;
        });
        const defaultImport = `package ${packageName}\n\nimport kit.AbilityKit.UIAbility\n`;
        const cangjieSrcPath = path_1.default.resolve(this.cjSource, (0, cangjie_file_util_1.readTomlSrcDir)(this.readTomlContent()));
        if (!fs_1.default.existsSync(cangjieSrcPath)) {
            return;
        }
        const registerFilePath = path_1.default.join(cangjieSrcPath, 'ability_mainability_entry.cj');
        if ((0, common_utils_1.checkIsValid)(registerAbilities)) {
            (0, cangjie_file_util_1.createDir)(cangjieSrcPath);
            registerAbilities = `${defaultImport}${importPackages}\n${registerAbilities}`;
            fs_1.default.writeFileSync(registerFilePath, registerAbilities);
        }
        else if (fs_1.default.existsSync(registerFilePath)) {
            fs_1.default.unlinkSync(registerFilePath);
        }
        else {
            // do nothing
        }
    }
    generateAbilityStageRegisters(packageName) {
        const targetSourceSetModel = this.targetService.getTargetData().getModuleSourceSetModel();
        const module = targetSourceSetModel.getModuleTargetRes().getModuleJsonOpt().module;
        const name = module.name;
        const srcEntry = module.srcEntry;
        if (!(0, common_utils_1.checkIsValid)(srcEntry) ||
            (srcEntry !== undefined && hvigor_imports_1.ValidateRegExp.STARTUP_TASK_SRC_ENTRY_REG_EXP.test(path_1.default.extname(srcEntry)))) {
            return;
        }
        if (srcEntry === undefined || !(0, cangjie_file_util_1.validateCangjieEntry)(packageName, srcEntry)) {
            const errMsg = srcEntry === undefined ? 'Missing required property \'module-srcEntry\' . At file: ' :
                `Module-srcEntry '${srcEntry}' is incorrect. At file: `;
            this.agcrLogger.printErrorExit('MODULE_SRC_ENTRY_IS_INCORRECT', [errMsg + path_1.default.resolve(this.moduleModel.getProjectDir(), 'src', 'main', 'module.json5')]);
            return;
        }
        let registerAbilities = `package ${packageName}\n\n`;
        if (!(srcEntry.startsWith(`${packageName}.`) && (srcEntry === null || srcEntry === void 0 ? void 0 : srcEntry.substring(packageName.length + 1).indexOf('.')) === -1)) {
            registerAbilities += `import ${srcEntry}\n`;
        }
        registerAbilities += 'import kit.AbilityKit.AbilityStage\n\n';
        const abilityName = srcEntry.substring(srcEntry.lastIndexOf('.') + 1);
        registerAbilities += `let ${name.toUpperCase()}_STAGE_REGISTER_RESULT` +
            ` = AbilityStage.registerCreator("${name}", {=> ${abilityName}()})\n`;
        const cangjieSrcPath = path_1.default.resolve(this.cjSource, (0, cangjie_file_util_1.readTomlSrcDir)(this.readTomlContent()));
        if (!fs_1.default.existsSync(cangjieSrcPath)) {
            return;
        }
        const registerFilePath = path_1.default.join(cangjieSrcPath, `module_${this.moduleName}_entry.cj`);
        if ((0, common_utils_1.checkIsValid)(registerAbilities)) {
            (0, cangjie_file_util_1.createDir)(cangjieSrcPath);
            fs_1.default.writeFileSync(registerFilePath, registerAbilities);
        }
        else if (fs_1.default.existsSync(registerFilePath)) {
            fs_1.default.unlinkSync(registerFilePath);
        }
        else {
            // do nothing
        }
    }
    readTomlContent() {
        const data = fs_1.default.readFileSync(this.cjpmTomlPath, 'utf8');
        let tomlData = {};
        try {
            const formatData = (0, common_utils_1.replaceWithEnv)(data);
            tomlData = new toml_export_1.TOML().parse(formatData);
        }
        catch (e) {
            const codeContent = (0, common_utils_1.checkIsValid)(e.errorCodeBlock) ? e.errorCodeBlock : '';
            this.agcrLogger.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [codeContent, `${this.cjpmTomlPath}:${e.errorLine}:${e.errorColumn}`]);
        }
        return tomlData;
    }
    readTomlName() {
        const tomlData = this.readTomlContent();
        if (!Object.prototype.hasOwnProperty.call(tomlData, constants_1.PACKAGE) ||
            !Object.prototype.hasOwnProperty.call(tomlData[constants_1.PACKAGE], constants_1.NAME)) {
            this.agcrLogger.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [`     ${constants_1.PACKAGE}.${constants_1.NAME} is invalid`, this.cjpmTomlPath]);
        }
        const name = tomlData[constants_1.PACKAGE][constants_1.NAME];
        if (!(0, common_utils_1.checkIsValid)(name)) {
            this.agcrLogger.printErrorExit('TOML_CONTENT_CONFIG_ERROR', [`    ${constants_1.PACKAGE}.${constants_1.NAME} is invalid`, this.cjpmTomlPath]);
        }
        return name;
    }
}
exports.AbstractGenerateCangjieResource = AbstractGenerateCangjieResource;
//# sourceMappingURL=abstract-generate-cangjie-resource.js.map