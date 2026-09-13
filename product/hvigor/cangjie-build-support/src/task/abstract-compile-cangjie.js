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
exports.AbstractCompileCangjie = void 0;
const path_1 = __importDefault(require("path"));
const hvigor_imports_1 = require("../../types/hvigor-imports");
const child_process_1 = require("child_process");
const base_cangjie_task_1 = require("./base-cangjie-task");
const common_utils_1 = require("../utils/common-utils");
const cangjie_file_util_1 = require("../utils/cangjie-file-util");
const cangjie_task_names_1 = require("./cangjie-task-names");
const cangjie_dependency_1 = require("../module/cangjie-dependency");
const process_util_1 = require("../utils/process-util");
const fs_1 = __importDefault(require("fs"));
const os_1 = __importDefault(require("os"));
const dependency_manager_1 = require("../module/dependency-manager");
const cangjie_path_impl_1 = require("../common/cangjie-path-impl");
const cangjie_cpu_abi_enum_1 = require("../enums/cangjie-cpu-abi-enum");
const module_types_enum_1 = require("../enums/module-types-enum");
const cangjie_build_dir_const_1 = require("../constants/cangjie-build-dir-const");
const cangjie_logger_1 = require("../log/cangjie-logger");
const constants_1 = require("../constants/constants");
const cangjie_hap_dependency_1 = require("../module/cangjie-hap-dependency");
const compile_app_type_enum_1 = require("../enums/compile-app-type-enum");
const cjpm_command_builder_1 = require("../utils/cjpm-command-builder");
const env_util_1 = require("../utils/env-util");
const read_config_1 = require("../utils/read-config");
const homedir_1 = require("../utils/homedir");
/**
 * compile cangjie task
 *
 * @since 2024/1/6
 */
class AbstractCompileCangjie extends base_cangjie_task_1.BaseCangjieTask {
    constructor(taskService, taskDetails) {
        super(taskService, taskDetails);
        this.accLogger = cangjie_logger_1.CangjieLogger.getLogger(AbstractCompileCangjie.name);
        this.srcFilterHarPaths = [];
        this.binFilterHarPaths = [];
        this.compileAppType = compile_app_type_enum_1.CompileAppTypeEnum.NORMAL_APP;
        this.asanEnabled = false;
        this.diffSoMap = new Map();
        this.mockSoMap = new Map();
    }
    initTaskDepends() {
        this.declareDepends(cangjie_task_names_1.CangjieTaskNames.GENERATE_CJ_RESOURCE.name, hvigor_imports_1.TaskNames.Task.COMPILE_RESOURCE.name);
    }
    async doTaskAction() {
        this.checkDependencies();
        this.initCangjieSdk();
        await this.executeCangjieCompile(false);
    }
    checkDependencies() {
        var _a;
        const strictCheckDependencies = (_a = this.cangjieOption) === null || _a === void 0 ? void 0 : _a.strictCheckDependencies;
        if (strictCheckDependencies === undefined || strictCheckDependencies === true) {
            new dependency_manager_1.DependencyManager(false, this.moduleModel, this.projectModel).checkModelDependencyInfo();
        }
    }
    getCjpmProcessEnv() {
        if (this.sdkCangjieComponent === undefined) {
            return {};
        }
        const gitPath = this.getGitPath();
        const cmdPath = (0, hvigor_imports_1.isWindows)() ? 'C:\\Windows;C:\\Windows\\system32' : '/bin/:/usr/bin/';
        const pathArr = [this.sdkCangjieComponent.runtimeLibPath, this.sdkCangjieComponent.cjcPath,
            this.sdkCangjieComponent.toolsBin, this.sdkCangjieComponent.toolsLib, cmdPath, gitPath];
        const env = {};
        if ((0, hvigor_imports_1.isWindows)()) {
            env.Path = pathArr.join(path_1.default.delimiter);
        }
        else {
            env.PATH = pathArr.join(path_1.default.delimiter);
            const libraryPaths = [this.sdkCangjieComponent.runtimeLibPath, this.sdkCangjieComponent.toolsLib].join(path_1.default.delimiter);
            env.DYLD_LIBRARY_PATH = libraryPaths;
            env.DYLD_FALLBACK_LIBRARY_PATH = libraryPaths;
            env.SDKROOT = this.getMacSdkRoot();
        }
        env.bundleName = this.projectModel.getDefaultBundleName();
        env.moduleName = this.moduleModel.getName();
        env.moduleType = (0, module_types_enum_1.getModuleType)(this.moduleModel);
        env.idDefined = path_1.default.resolve(this.pathInfo.getIntermediatesRes(), hvigor_imports_1.BuildDirConst.IDS_MAP, 'id_defined.json');
        env.ohosSysIdDefined = path_1.default.resolve(this.sdkInfo.getSdkToolchainsDir(), 'id_defined.json');
        if (this.sdkInfo.isOhos) {
            env.hosSysIdDefined = path_1.default.resolve(this.sdkInfo.getSdkToolchainsDir(), 'id_defined.json');
        }
        else {
            env.hosSysIdDefined = path_1.default.resolve(this.sdkInfo.getHosToolchainsDir(), 'id_defined.json');
        }
        env.rawfileRes =
            path_1.default.resolve(this.pathInfo.getIntermediatesRes(), hvigor_imports_1.BuildDirConst.RESTOOL_BUILD_RESOURCES, hvigor_imports_1.BuildDirConst.RAW_FILE);
        env.DEVECO_OH_NATIVE_HOME = this.sdkInfo.getSdkNativeDir();
        const tomlContent = (0, cangjie_file_util_1.readTomlContent)(this.cjpmTomlPath, this.accLogger);
        env.CJ_BUILD_INTEROP_PATH = `${path_1.default.join(this.cjSource, (0, cangjie_file_util_1.readTomlSrcDir)(tomlContent))}/`;
        env.CJ_LSP_INTEROP_PATH = this.getAllModulesSrcPath().join(';');
        env.CURRENT_PACKAGE_NAME = (0, cangjie_file_util_1.readPackageNameDirect)(tomlContent);
        const projectDir = this.projectModel.getProjectDir();
        const apiJsonPath = path_1.default.join(projectDir, (0, cangjie_file_util_1.syscapApiConfigPath)());
        const apiLevel = this.targetData.getApiMeta().compatibleSdkVersion.fullVersion;
        let compileConditions = `APILevel_level=${apiLevel},product=${this.targetData.getProduct().name}`;
        if (fs_1.default.existsSync(apiJsonPath)) {
            compileConditions = `${compileConditions},APILevel_syscap=${apiJsonPath}`;
        }
        if (this.moduleModel.isHarModule()) {
            env.COMPILE_CONDITION = `${compileConditions},target=${this.targetName}`;
        }
        else {
            env[`COMPILE_CONDITION_${this.moduleName.toUpperCase()}`] = `${compileConditions},target=${this.targetName}`;
            env.COMPILE_CONDITION = `${compileConditions},target=${hvigor_imports_1.DefaultTargetConst.DEFAULT_TARGET}`;
        }
        this.initOptimizationSettings(projectDir, env);
        return env;
    }
    getCjpmBuildOptions(cmdEnv) {
        return {
            cwd: this.cjSource,
            env: cmdEnv,
            windowsHide: true,
        };
    }
    /**
     * Execute Cangjie compilation.
     * @param isNeedCompile isNeedCompile
     * @returns {Promise<void>}
     * @protected
     */
    async executeCangjieCompile(isNeedCompile) {
        if (this.sdkCangjieComponent === undefined) {
            return;
        }
        this.asanEnabled = hvigor_imports_1.hvigorCore.getExtraConfig().get('ohos-debug-asan') === 'true' ||
            (0, cangjie_file_util_1.readAsanEnabled)(this.getAppJson5Path(), this.accLogger);
        this.compileAppType = this.getCompileAppType();
        const isNeedExecCompile = !this.moduleModel.isHarModule() || isNeedCompile || this.needCallCjpmBuild();
        const cjpm = path_1.default.resolve(this.sdkCangjieComponent.toolsBin, (0, hvigor_imports_1.isWindows)() ? 'cjpm.exe' : 'cjpm');
        const cpuNums = this.getCpus();
        const commonCmdEnv = this.getCjpmProcessEnv();
        const filterMsgs = this.getFilterMsgs();
        const tomlName = (0, cangjie_file_util_1.readPackageName)(this.cjpmTomlPath, this.accLogger);
        const moduleConfigTomlName = hvigor_imports_1.InjectUtil.isOhosTest() ?
            (0, cangjie_file_util_1.readModuleConfigTomlName)(this.targetService, this.accLogger) : '';
        if (isNeedExecCompile) {
            this.initDiffMockDependMap(this.sdkCangjieComponent.diffDependsJsonPath);
        }
        await this.doCangjieCompile({
            isNeedExecCompile: isNeedExecCompile,
            commonCmdEnv: commonCmdEnv,
            cjpm: cjpm,
            cpuNums: cpuNums,
            filterMsgs: filterMsgs,
            tomlName: tomlName,
            moduleConfigTomlName,
        });
    }
    /**
     * Copying Cangjie Compiled Products to the Target Directory
     * @protected
     */
    async copyResultFile(cangjiePathImpl, dependsEnv, tomlName) {
        if (this.sdkCangjieComponent === undefined) {
            return;
        }
        const isHar = this.moduleModel.isHarModule() && !hvigor_imports_1.InjectUtil.isOhosTest();
        const isByteCodeHar = isHar && this.targetService.isByteCodeHar();
        const extendLibPath = cangjiePathImpl.getExtendLibPath(isHar);
        hvigor_imports_1.FileUtilOhos.checkDirWithoutDelete(extendLibPath);
        const excludeFiles = [this.sdkCangjieComponent.apiPath];
        if (isByteCodeHar) {
            const cjDependenciesUtil = new cangjie_dependency_1.CangjieDependency(cangjiePathImpl.abi, dependsEnv, this.targetService);
            cjDependenciesUtil.srcFilterHarPaths = this.srcFilterHarPaths;
            cjDependenciesUtil.binFilterHarPaths = this.binFilterHarPaths;
            cjDependenciesUtil.packageName = tomlName;
            cjDependenciesUtil.doFindAllDependencies(this.cjSource, excludeFiles);
            const cjBuildOutputPath = cangjiePathImpl.getIntermediatesCjBuildRelease();
            await cjDependenciesUtil.doCopyCompileLibs(cjBuildOutputPath, '', true, extendLibPath, isHar && !this.cjModuleOptions.flattenLibs);
            await cjDependenciesUtil.doCopyDependencies(extendLibPath, isHar && !this.cjModuleOptions.flattenLibs);
            if (!this.cjModuleOptions.flattenLibs) {
                // Binary har with macro cjo
                await cjDependenciesUtil.doCopyMacroCjoForBinHar(cangjiePathImpl.getIntermediatesCjBuildMacroRelease(), cangjiePathImpl.getIntermediatesCjBinLibs());
            }
        }
        else {
            const cjDependenciesUtil = new cangjie_hap_dependency_1.CangjieHapDependency(cangjiePathImpl.abi, dependsEnv);
            cjDependenciesUtil.doFindAllDependencies(this.cjSource, excludeFiles);
            const cjBuildOutputPath = cangjiePathImpl.getIntermediatesCjBuildRelease();
            const onlyCangjieHar = false;
            await cjDependenciesUtil.doCopyCompileLibs(cjBuildOutputPath, '', true, extendLibPath, onlyCangjieHar);
            await cjDependenciesUtil.doCopyDependencies(extendLibPath, onlyCangjieHar);
        }
        await (0, common_utils_1.retry)(() => this.copyUnitTests(cangjiePathImpl.getIntermediatesUnitTestBin(), cangjiePathImpl.getIntermediatesCjUnitLibs(), tomlName));
        this.accLogger.debug(`Succeeded in copying cangjie libs to ${extendLibPath}.`);
    }
    getGitPath() {
        let gitPath = '';
        try {
            const args = ['git'];
            const result = (0, child_process_1.spawnSync)((0, hvigor_imports_1.isWindows)() ? 'where' : 'which', args, { windowsHide: true });
            const stdout = hvigor_imports_1.iconv.decode(result.stdout, (0, hvigor_imports_1.isWindows)() ? 'GBK' : 'utf-8');
            if ((0, common_utils_1.checkIsValid)(stdout)) {
                gitPath = path_1.default.dirname(stdout.split(/\r?\n|\r/g)[0]);
            }
        }
        catch (error) {
            // do nothing
        }
        return gitPath;
    }
    getMacSdkRoot() {
        if (!(0, hvigor_imports_1.isMac)()) {
            return '';
        }
        let sdkRoot = '';
        try {
            const args = ['--sdk', 'macosx', '--show-sdk-path'];
            const result = (0, child_process_1.spawnSync)('xcrun', args, { windowsHide: true });
            sdkRoot = hvigor_imports_1.iconv.decode(result.stdout, 'utf-8');
            if (!(0, common_utils_1.checkIsValid)(sdkRoot)) {
                sdkRoot = '';
            }
        }
        catch (error) {
            // do nothing
        }
        return sdkRoot.trimEnd();
    }
    configDependsEnv(cangjiePathImpl) {
        const seamlessPath = (0, common_utils_1.getSeamlessPath)(this.targetService.getTargetData().getApiMeta().compileSdkVersion.version, this.projectModel.getProjectDir());
        const env = cangjiePathImpl.getBuildEnvByAbi(seamlessPath);
        env.ABI = cangjiePathImpl.abi;
        (0, env_util_1.configOhModulesEnv)(this.projectModel, env);
        return env;
    }
    async copyDemandLibsCommon(cangjiePathImpl, tomlName, moduleConfigTomlName) {
        // rootPackage:fullName ohos_entry.aa:ohos_entry
        const sourceDependFiles = new Map();
        // libName:libDirPath  stdx.net:/aa/stdx
        const binDependFiles = new Map();
        // std libs
        const stdDependFiles = new Set();
        const rootTomlNames = new Set([tomlName]);
        if ((0, common_utils_1.checkIsValid)(moduleConfigTomlName)) {
            rootTomlNames.add(moduleConfigTomlName);
        }
        this.generateDepList(cangjiePathImpl, sourceDependFiles, binDependFiles, stdDependFiles, rootTomlNames);
        const demandPackages = (0, common_utils_1.getDemandSrcPackages)(rootTomlNames);
        const extendLibPath = cangjiePathImpl.getExtendLibPath(this.moduleModel.isHarModule());
        const cjBuildRelease = cangjiePathImpl.getIntermediatesCjBuildRelease();
        for (const demandPkg of demandPackages) {
            const demandPkgLibs = sourceDependFiles.get(demandPkg);
            if (demandPkgLibs === undefined) {
                continue;
            }
            await (0, cangjie_file_util_1.copySpecifiedFiles)(demandPkgLibs, path_1.default.join(cjBuildRelease, demandPkg), extendLibPath);
        }
        const demandRegExps = constants_1.DEMAND_BIN_PACKAGES.map((pkg) => new RegExp(`^${pkg}(?<name>\\..*)*$`));
        this.addDependCppLibs(binDependFiles);
        await this.doCopyLibsCompatible(cangjiePathImpl, binDependFiles, stdDependFiles, demandRegExps);
    }
    async doCopyLibsCompatible(cangjiePathImpl, binDependFiles, stdDependFiles, demandRegExps) {
        let loaderSoSrcPath = cangjiePathImpl.getOhosLibsPathByAbi();
        switch (this.compileAppType) {
            case compile_app_type_enum_1.CompileAppTypeEnum.COMPILE_SDK_VER_LTE_21: {
                let collectSDKLibs = this.cjModuleOptions.collectSDKLibs;
                if (collectSDKLibs === undefined) {
                    collectSDKLibs = true;
                }
                await this.doPackageWithDefaultSdk(cangjiePathImpl, binDependFiles, stdDependFiles, collectSDKLibs);
                loaderSoSrcPath = cangjiePathImpl.getApiCompatiblePathByAbi();
                break;
            }
            case compile_app_type_enum_1.CompileAppTypeEnum.COMPATIBLE_SDK_VER_EQ_22: {
                const collectSDKLibs = this.initCollectDependLibsFlag();
                await this.doPackageWithExtendSdk(cangjiePathImpl, binDependFiles, stdDependFiles, collectSDKLibs);
                break;
            }
            case compile_app_type_enum_1.CompileAppTypeEnum.COMPATIBLE_SDK_VER_LT_23: {
                const collectSDKLibs = this.initCollectDependLibsFlag();
                await this.doPackageWithExtendSdk(cangjiePathImpl, binDependFiles, stdDependFiles, collectSDKLibs);
                break;
            }
            default:
                break;
        }
        const rootDestPath = cangjiePathImpl.getExtendLibPath(this.moduleModel.isHarModule() && !hvigor_imports_1.InjectUtil.isOhosTest());
        // demand copy unsinked std libs to root dir
        await this.copyDemandStdLibs(stdDependFiles, cangjiePathImpl.getRuntimeOhosPathByAbi(), rootDestPath);
        // demand copy stdx libs to root dir
        await this.copyDemandBinLibs(demandRegExps, binDependFiles, rootDestPath);
        if (constants_1.DEMAND_BIN_PACKAGES.includes('tpc')) {
            await this.copyDemandDependLibs(binDependFiles, rootDestPath);
        }
        if ((0, cangjie_file_util_1.hasEtsModule)(this.moduleModel.getProjectDir())) {
            await (0, common_utils_1.retry)(() => (0, cangjie_file_util_1.copySpecifiedFiles)(constants_1.LOADER_SO_LIBS, loaderSoSrcPath, rootDestPath));
        }
    }
    initCollectDependLibsFlag() {
        var _a;
        const collectSDKLibs = this.cjModuleOptions.collectSDKLibs;
        if (((_a = this.sdkCangjieComponent) === null || _a === void 0 ? void 0 : _a.isEscapeSdk) === false) {
            return collectSDKLibs === undefined ? false : collectSDKLibs;
        }
        else {
            return collectSDKLibs === undefined ? true : collectSDKLibs;
        }
    }
    async doPackageWithDefaultSdk(cangjiePathImpl, binDependFiles, stdDependFiles, collectSDKLibs = true) {
        const ohosDestPath = cangjiePathImpl.getIntermediatesCjOhosLibs();
        const runtimeDestPath = cangjiePathImpl.getIntermediatesCjRuntimeLibs();
        const isCompatibilityExists = fs_1.default.existsSync(cangjiePathImpl.getApiCompatibilityByAbi());
        if (isCompatibilityExists && collectSDKLibs) {
            // demand copy ohos/kit libs to ohos dir
            await this.copyDemandBinLibsLegacy([/^(?<type>ohos|kit)(?<name>\..*)*$/], binDependFiles, cangjiePathImpl.getApiCompatiblePathByAbi(), runtimeDestPath);
            // copy cwrapper mock libs to ohos dir
            await (0, cangjie_file_util_1.copyLibsCommon)(cangjiePathImpl.getWrapperMockPathByAbi(), ohosDestPath);
            // copy cwrapper diff libs to ohos dir
            await (0, cangjie_file_util_1.copyLibsCommon)(cangjiePathImpl.getWrapperDiffPathByAbi(), ohosDestPath);
            // copy api mock/diff libs to ohos dir
            await (0, cangjie_file_util_1.copyLibsCommon)(cangjiePathImpl.getApiMockPathByAbi(), ohosDestPath);
            // copy runtime/std mock/diff libs to runtime dir
            await (0, cangjie_file_util_1.copyLibsCommon)(cangjiePathImpl.getRuntimeMockPathByAbi(), runtimeDestPath);
            // demand copy sinked std libs to runtime dir
            await this.copyDemandStdLibsLegacy(stdDependFiles, cangjiePathImpl.getRuntimeOhosPathByAbi(), runtimeDestPath);
        }
        if ((isCompatibilityExists && collectSDKLibs) || this.asanEnabled) {
            // copy runtime.so file to runtime dir
            let runtimeLibSrcPath = cangjiePathImpl.getRuntimeCompatibilityPathByAbi();
            let runtimeLibDestPath = runtimeDestPath;
            if (this.asanEnabled) {
                runtimeLibSrcPath = cangjiePathImpl.getAsanRuntimeLibsPathByAbi();
                runtimeLibDestPath = cangjiePathImpl.getIntermediatesCjAsanLibs();
                await (0, cangjie_file_util_1.copySpecifiedFiles)(constants_1.ASAN_RUNTIME_DEPEND_LIBS, cangjiePathImpl.getRuntimeOhosPathByAbi(), runtimeLibDestPath);
            }
            await (0, cangjie_file_util_1.copySpecifiedFiles)(constants_1.COMPATIBILITY_RUNTIME_LIBS_50, runtimeLibSrcPath, runtimeLibDestPath);
        }
    }
    async doPackageWithExtendSdk(cangjiePathImpl, binDependFiles, stdDependFiles, collectSDKLibs = false) {
        const runtimeDestPath = cangjiePathImpl.getIntermediatesCjRuntimeLibs();
        const ohosDestPath = cangjiePathImpl.getIntermediatesCjOhosLibs();
        const asanDestPath = cangjiePathImpl.getIntermediatesCjAsanLibs();
        if (collectSDKLibs) {
            // demand copy ohos/kit libs to ohos dir
            await this.copyDemandBinLibsLegacy([/^(?<type>ohos)(?<name>\..*)*$/], binDependFiles, cangjiePathImpl.getOhosLibsPathByAbi(), runtimeDestPath);
            await this.copyDemandBinLibsLegacy([/^(?<type>kit)(?<name>\..*)*$/], binDependFiles, cangjiePathImpl.getKitLibsPathByAbi(), runtimeDestPath);
            // copy mock diff so
            await this.copyDiffMockLibs(binDependFiles, cangjiePathImpl, ohosDestPath);
            // copy api mock/diff libs to ohos dir
            await (0, cangjie_file_util_1.copyLibsCommon)(cangjiePathImpl.getEscapeApiMockPathByAbi(), ohosDestPath);
            // copy runtime/std mock/diff libs to runtime dir
            await (0, cangjie_file_util_1.copyLibsCommon)(cangjiePathImpl.getEscapeRuntimeMockPathByAbi(), runtimeDestPath);
            // demand copy sinked std libs to runtime dir
            await this.copyDemandStdLibsLegacy(stdDependFiles, cangjiePathImpl.getRuntimeOhosPathByAbi(), runtimeDestPath);
        }
        if (collectSDKLibs || this.asanEnabled) {
            // copy runtime.so file to asan or runtime dir
            let runtimeLibSrcPath = cangjiePathImpl.getRuntimeOhosPathByAbi();
            let runtimeLibDestPath = runtimeDestPath;
            if (this.asanEnabled) {
                runtimeLibSrcPath = cangjiePathImpl.getAsanRuntimeLibsPathByAbi();
                runtimeLibDestPath = asanDestPath;
                await (0, cangjie_file_util_1.copySpecifiedFiles)(constants_1.ASAN_RUNTIME_DEPEND_LIBS, cangjiePathImpl.getRuntimeOhosPathByAbi(), runtimeLibDestPath);
            }
            await (0, cangjie_file_util_1.copySpecifiedFiles)(constants_1.COMPATIBILITY_RUNTIME_LIBS_50, runtimeLibSrcPath, runtimeLibDestPath);
        }
    }
    getFilterMsgs() {
        const loaderPath = path_1.default.join(this.moduleModel.getProjectDir(), (0, cangjie_file_util_1.cangjieSrcRelatePath)(), 'loader');
        const arkInteropApiPath = path_1.default.join(this.moduleModel.getProjectDir(), (0, cangjie_file_util_1.cangjieSrcRelatePath)(), 'ark_interop_api');
        const typesPath = path_1.default.join(this.moduleModel.getProjectDir(), (0, cangjie_file_util_1.cangjieSrcRelatePath)(), 'types');
        const replaceMsgs = [];
        replaceMsgs.push(new RegExp(`${this.generateWarnMsg(loaderPath).replace(/\\/g, '\\\\')}\\r?\\n?`, 'g'));
        replaceMsgs.push(new RegExp(`${this.generateWarnMsg(arkInteropApiPath).replace(/\\/g, '\\\\')}\\r?\\n?`, 'g'));
        replaceMsgs.push(new RegExp(`${this.generateWarnMsg(typesPath).replace(/\\/g, '\\\\')}\\r?\\n?`, 'g'));
        const ESC = '\x1b';
        replaceMsgs.push(new RegExp(`${ESC}\\[33mwarning${ESC}\\[0m: Link option '--dy-libs' is enabled by default.\\r?\\n?`, 'g'));
        return replaceMsgs;
    }
    generateWarnMsg(directory) {
        return `Warning: there is no '.cj' file in directory '${directory}', ` +
            'and its subdirectories will not be scanned as source code';
    }
    initFilterDependPaths(har, isNeedCollectSrcDepends) {
        var _a, _b, _c, _d;
        if (har.isLocal()) {
            this.binFilterHarPaths.push(path_1.default.normalize(path_1.default.join(har.getDependencyRootPath(), (0, cangjie_file_util_1.cangjieSrcRelatePath)())));
            if (!isNeedCollectSrcDepends) {
                this.srcFilterHarPaths.push(path_1.default.normalize(path_1.default.join(har.getDependencyRootPath(), (0, cangjie_file_util_1.cangjieSrcRelatePath)())));
                return;
            }
            const moduleName = (_b = (_a = har.getModuleJsonObj()) === null || _a === void 0 ? void 0 : _a.module) === null || _b === void 0 ? void 0 : _b.name;
            if (moduleName === undefined) {
                return;
            }
            const buildOption = hvigor_imports_1.buildOptionManager.getTargetBuildOption(moduleName, this.targetName);
            const isByteCodeHar = this.targetService.getByteCodeHar((_c = buildOption === null || buildOption === void 0 ? void 0 : buildOption.strictMode) === null || _c === void 0 ? void 0 : _c.useNormalizedOHMUrl, (_d = buildOption === null || buildOption === void 0 ? void 0 : buildOption.arkOptions) === null || _d === void 0 ? void 0 : _d.byteCodeHar);
            if (isByteCodeHar) {
                this.srcFilterHarPaths.push(path_1.default.normalize(path_1.default.join(har.getDependencyRootPath(), (0, cangjie_file_util_1.cangjieSrcRelatePath)())));
            }
        }
        else if (har.isByteCodeHarDependency()) {
            this.scanByteCodeHar(har);
        }
        else {
            const remoteSrcPath = path_1.default.join(har.getDependencyRootPath(), (0, cangjie_file_util_1.cangjieSrcRelatePath)());
            if (fs_1.default.existsSync(remoteSrcPath)) {
                this.binFilterHarPaths.push(path_1.default.normalize(remoteSrcPath));
            }
        }
    }
    scanByteCodeHar(har) {
        for (const key in cangjie_cpu_abi_enum_1.AbiEnum) {
            if (!Object.prototype.hasOwnProperty.call(cangjie_cpu_abi_enum_1.AbiEnum, key)) {
                continue;
            }
            const abi = cangjie_cpu_abi_enum_1.AbiEnum[key];
            const binDependPath = path_1.default.join(har.getDependencyRootPath(), 'libs', abi, cangjie_build_dir_const_1.CjBuildDirConst.BIN_LIBS);
            if (!fs_1.default.existsSync(binDependPath)) {
                continue;
            }
            const files = fs_1.default.readdirSync(binDependPath);
            files.forEach((file) => {
                const filePath = path_1.default.join(binDependPath, file);
                const isDirectory = fs_1.default.statSync(filePath).isDirectory();
                if (isDirectory) {
                    this.srcFilterHarPaths.push(path_1.default.normalize(filePath));
                    this.binFilterHarPaths.push(path_1.default.normalize(filePath));
                }
            });
        }
    }
    getCpus() {
        const cpuNums = os_1.default.cpus().length - 2;
        return cpuNums > 0 ? cpuNums : 1;
    }
    async doCangjieCompile({ isNeedExecCompile, commonCmdEnv, cjpm, cpuNums, filterMsgs, tomlName, moduleConfigTomlName, }) {
        if (this.sdkCangjieComponent === undefined) {
            return;
        }
        const harDependencies = this.service.getHarDependencies();
        const isNeedCollectSrcDepends = !this.moduleModel.isHarModule() || this.targetService.isByteCodeHar();
        for (const har of harDependencies) {
            this.initFilterDependPaths(har, isNeedCollectSrcDepends);
        }
        const isOnlyCjTest = hvigor_imports_1.hvigorCore.getExtraConfig().get('isCangjie') === 'true';
        const isCjOhosTest = hvigor_imports_1.InjectUtil.isOhosTest() && isOnlyCjTest;
        const isCjLocalTest = this.isCjLocalTest();
        const isRealExecute = !hvigor_imports_1.InjectUtil.isLocalTest() &&
            !((0, cangjie_file_util_1.hasArktsCangjieModule)(this.moduleModel.getProjectDir()) && this.targetName ===
                hvigor_imports_1.DefaultTargetConst.OHOS_TEST_TARGET && this.moduleModel.isHapModule());
        await (0, common_utils_1.retry)(() => (0, cangjie_file_util_1.clearDir)(this.pathInfo.getIntermediatesCangjieOutPut()));
        for (const abi of this.abiFilters) {
            const cangjiePathImpl = new cangjie_path_impl_1.CangjiePathImpl(this.targetName, this.pathInfo, abi, this.sdkCangjieComponent, this.customCjpmArguments);
            // Configure environment variables when Cangjie dependency exists.
            const dependsEnv = this.configDependsEnv(cangjiePathImpl);
            let isNeedCopyDepend = false;
            if (isNeedExecCompile) {
                const cmdEnv = { ...commonCmdEnv, ...dependsEnv };
                const options = this.getCjpmBuildOptions(cmdEnv);
                this.accLogger._printDebugCommand('NodeEnv', cmdEnv);
                if (isRealExecute) {
                    isNeedCopyDepend = true;
                    const cjpmBuildCommands = new cjpm_command_builder_1.CjpmCommandBuilder(cjpm, this.accLogger).buildCmd().
                        withOhosTestIfNeeded(isCjOhosTest).
                        withTarget((0, cangjie_cpu_abi_enum_1.getTargetByAbi)(abi)).
                        withParallelJobs(cpuNums).
                        withTargetDir(path_1.default.relative(this.cjSource, cangjiePathImpl.getIntermediatesCjBuild())).
                        withBuildMode(this.targetService.isDebug()).
                        withAsan(abi, this.asanEnabled).
                        withCustomArgs(this.customCjpmArguments).
                        build();
                    await new process_util_1.ProcessUtil(this.moduleName, this.name).execute({ command: cjpmBuildCommands, options, filterMsgs });
                }
                if (isCjOhosTest || isCjLocalTest) {
                    isNeedCopyDepend = true;
                    const cjpmTestCommands = new cjpm_command_builder_1.CjpmCommandBuilder(cjpm, this.accLogger).testCmd(true).withCoverage().
                        withTarget((0, cangjie_cpu_abi_enum_1.getTargetByAbi)(abi)).
                        withParallelJobs(cpuNums).
                        withTargetDir(path_1.default.relative(this.cjSource, cangjiePathImpl.getIntermediatesCjBuild())).
                        withBuildMode(this.targetService.isDebug()).
                        withAsan(abi, this.asanEnabled).
                        withCustomArgs(this.customCjpmArguments).
                        build();
                    const stdOut = await new process_util_1.ProcessUtil(this.moduleName, this.name).execute({ command: cjpmTestCommands, options, filterMsgs });
                    this.identifyTestResultPath(stdOut, cangjiePathImpl, isCjLocalTest);
                }
            }
            await (0, common_utils_1.retry)(() => this.copyResultFile(cangjiePathImpl, dependsEnv, tomlName));
            if (isNeedCopyDepend) {
                await (0, common_utils_1.retry)(() => this.copyDemandLibsCommon(cangjiePathImpl, tomlName, moduleConfigTomlName));
            }
        }
    }
    generateDepList(cangjiePathImpl, sourceDependFiles, binDependFiles, stdDependFiles, rootTomlNames) {
        const cjpmHistoryPath = cangjiePathImpl.getIntermediatesCjpmHistory();
        if (!fs_1.default.existsSync(cjpmHistoryPath)) {
            this.accLogger.printErrorExit('NOT_FOUND_CJPM_HISTORY_FILE', [cjpmHistoryPath]);
            return;
        }
        const historyJsonData = JSON.parse(fs_1.default.readFileSync(cjpmHistoryPath).toString());
        const incorrect = !(0, common_utils_1.checkIsValid)(historyJsonData) ||
            !Object.prototype.hasOwnProperty.call(historyJsonData, 'resolves') ||
            !Object.prototype.hasOwnProperty.call(historyJsonData, 'crossBinDeps');
        if (incorrect) {
            this.accLogger.printErrorExit('CJPM_HISTORY_CONTENT_INCORRECT', [cjpmHistoryPath]);
            return;
        }
        const resolves = historyJsonData.resolves;
        const allPackageMap = new Map();
        const rootPackages = [];
        resolves.forEach((srcObj) => {
            allPackageMap.set(srcObj.fullName, srcObj);
            if (rootTomlNames.has(srcObj.rootPackageName)) {
                rootPackages.push(srcObj);
            }
        });
        const collectedSrcDepends = new Map();
        rootPackages.forEach(item => this.collectSrcDependencies(allPackageMap, collectedSrcDepends, stdDependFiles));
        const crossBinDeps = historyJsonData.crossBinDeps;
        collectedSrcDepends.forEach((rootNode, fullName) => {
            const hasRootPkgName = Object.prototype.hasOwnProperty.call(rootNode, 'rootPackageName');
            const rootPackageName = rootNode.rootPackageName;
            this.addSourceDepend(hasRootPkgName, sourceDependFiles, rootPackageName, fullName);
            const unNeedCollect = !Object.prototype.hasOwnProperty.call(rootNode, 'requires') ||
                !hasRootPkgName ||
                !Object.prototype.hasOwnProperty.call(crossBinDeps, rootPackageName) ||
                !Object.prototype.hasOwnProperty.call(crossBinDeps[rootPackageName], 'package-requires');
            if (unNeedCollect) {
                return;
            }
            this.collectDepList(binDependFiles, stdDependFiles, rootNode.requires, crossBinDeps[rootPackageName]['package-requires']);
        });
    }
    collectDepList(binDepends, stdDepends, requireList, requiresData) {
        var _a;
        const originalLength = requireList.length;
        if (originalLength === 0) {
            return;
        }
        for (let i = 0; i < originalLength; i++) {
            const item = requireList[i];
            if (constants_1.BIN_DEPEND_LIBS_MAP.has(item)) {
                const dependencies = (_a = constants_1.BIN_DEPEND_LIBS_MAP.get(item)) !== null && _a !== void 0 ? _a : [];
                requireList.push(...dependencies);
            }
        }
        requireList.forEach((item) => {
            if (!(0, common_utils_1.checkIsValid)(item) || !Object.prototype.hasOwnProperty.call(requiresData, item) || binDepends.has(item)) {
                return;
            }
            binDepends.set(item, '');
            const itemData = requiresData[item];
            const isItemDataValid = (0, common_utils_1.checkIsValid)(itemData);
            if (isItemDataValid && Object.prototype.hasOwnProperty.call(itemData, 'libPath')) {
                binDepends.set(item, itemData.libPath);
            }
            // do not collect macro packages.
            if (!isItemDataValid ||
                (Object.prototype.hasOwnProperty.call(itemData, 'isMacroPackage') && itemData.isMacroPackage === true)) {
                return;
            }
            this.addStdDepends(itemData, stdDepends);
            if (!Object.prototype.hasOwnProperty.call(itemData, 'requires')) {
                return;
            }
            this.collectDepList(binDepends, stdDepends, itemData.requires, requiresData);
        });
    }
    collectSrcDependencies(allPackageMap, collectedSrcDepends, stdDepends) {
        for (const [, curr] of allPackageMap) {
            if (collectedSrcDepends.has(curr.fullName) || curr.isMacroPackage === true) {
                continue;
            }
            collectedSrcDepends.set(curr.fullName, curr);
            this.addStdDepends(curr, stdDepends);
        }
    }
    async copyDemandBinLibs(demandRegExps, files, destPath) {
        for (const [file, srcPath] of files) {
            await this.doCopyOneFile(demandRegExps, file, srcPath, destPath);
        }
    }
    async doCopyOneFile(demandRegExps, file, srcPath, destPath) {
        if (!demandRegExps.some(pattern => pattern.test(file)) || !(0, common_utils_1.checkIsValid)(srcPath)) {
            return;
        }
        const soName = `lib${file}.so`;
        const srcFilePath = path_1.default.resolve(srcPath, soName);
        if (!(0, common_utils_1.checkIsValid)(srcFilePath) || !fs_1.default.existsSync(srcFilePath)) {
            return;
        }
        await (0, cangjie_file_util_1.linkFile)(srcFilePath, path_1.default.resolve(destPath, soName));
    }
    async copyDemandBinLibsLegacy(demandRegExps, files, srcPath, destPath) {
        if (!(0, common_utils_1.checkIsValid)(srcPath) || !fs_1.default.existsSync(srcPath)) {
            return;
        }
        files.set('ohos.labels', srcPath);
        for (const [file] of files) {
            await this.doCopyOneFile(demandRegExps, file, srcPath, destPath);
        }
    }
    async copyDemandStdLibsLegacy(packages, srcPath, destPath) {
        const directSoNames = [...packages].map(pkg => `libcangjie-${pkg.replace('.', '-')}.so`);
        directSoNames.push(...constants_1.DEFAULT_COPY_RUNTIME_LIBS_50);
        const soNames = this.collectDeps(directSoNames, constants_1.STD_DEPEND_LIBS_MAP_50);
        constants_1.STD_DEMAND_ALL_LIBS.forEach(soName => soNames.delete(soName));
        // Do not copy the libcangjie-runtime.so file under 5.1
        constants_1.COMPATIBILITY_RUNTIME_LIBS_50.forEach(item => soNames.delete(item));
        await (0, cangjie_file_util_1.copySpecifiedFiles)([...soNames], srcPath, destPath);
    }
    collectDeps(stackSoNames, depMap) {
        const colSoNames = new Set();
        while (stackSoNames.length) {
            const cur = stackSoNames.pop();
            if (cur === undefined) {
                continue;
            }
            if (colSoNames.has(cur)) {
                continue;
            }
            colSoNames.add(cur);
            const next = depMap.get(cur);
            if (next === undefined || next.length === 0) {
                continue;
            }
            for (const lib of next) {
                if (!colSoNames.has(lib)) {
                    stackSoNames.push(lib);
                }
            }
        }
        return colSoNames;
    }
    async copyDemandStdLibs(packages, runtimeLibPath, destPath) {
        const soNames = [...packages].map(pkg => `libcangjie-${pkg.replace('.', '-')}.so`).
            filter(soName => constants_1.STD_DEMAND_ALL_LIBS.includes(soName));
        await (0, cangjie_file_util_1.copySpecifiedFiles)(soNames, runtimeLibPath, destPath);
    }
    addSourceDepend(hasRootPkgName, sourceDependFiles, rootPackageName, fullName) {
        if (!hasRootPkgName) {
            return;
        }
        const packageBuildLibs = sourceDependFiles.get(rootPackageName);
        const soName = `lib${fullName}.so`;
        if (packageBuildLibs === undefined) {
            sourceDependFiles.set(rootPackageName, [soName]);
        }
        else {
            packageBuildLibs.push(soName);
        }
    }
    addStdDepends(itemData, stdDepends) {
        if (!Object.prototype.hasOwnProperty.call(itemData, constants_1.STD_REQUIRES)) {
            return;
        }
        const stdRequires = itemData[constants_1.STD_REQUIRES];
        if (!Array.isArray(stdRequires) || stdRequires.length === 0) {
            return;
        }
        stdRequires.forEach(depItem => {
            if (depItem === undefined || typeof depItem !== 'object') {
                return;
            }
            Object.keys(depItem).forEach((key) => {
                stdDepends.add(key);
            });
        });
    }
    addDependCppLibs(binDependFiles) {
        constants_1.BIN_DEPEND_LIBS_MAP.forEach((dependPkgs, srcPkg) => {
            const srcPkgPath = binDependFiles.get(srcPkg);
            if (srcPkgPath === undefined) {
                return;
            }
            dependPkgs.forEach(pkgItem => binDependFiles.set(pkgItem, srcPkgPath));
        });
    }
    async copyDemandDependLibs(binDependFiles, extendLibPath) {
        const mustCopyDependLibs = [];
        const tpcCopyDependExp = /^tpc(?<name>\..*)*$/;
        for (const [file, srcPath] of binDependFiles) {
            if (!(0, common_utils_1.checkIsValid)(srcPath)) {
                continue;
            }
            if (tpcCopyDependExp.test(file)) {
                const copyDependLibsParam = {
                    libs: constants_1.TPC_DEPEND_LIBS,
                    libPath: srcPath,
                };
                mustCopyDependLibs.push(copyDependLibsParam);
                break;
            }
        }
        for (const mustCopyLibsItem of mustCopyDependLibs) {
            await (0, cangjie_file_util_1.copySpecifiedFiles)(mustCopyLibsItem.libs, mustCopyLibsItem.libPath, extendLibPath);
        }
    }
    getAllModulesSrcPath() {
        var _a;
        const allModules = this.projectModel.getAllModules();
        if (allModules === null || allModules.length === 0) {
            return [];
        }
        const sourcePathArr = [];
        for (const subModule of allModules) {
            const moduleBuildOption = hvigor_imports_1.buildOptionManager.getTargetBuildOption(subModule.getName(), this.targetName);
            const tomlPath = (_a = moduleBuildOption.cangjieOptions) === null || _a === void 0 ? void 0 : _a.path;
            if (tomlPath === null || tomlPath === undefined) {
                continue;
            }
            const normalTomlPath = (0, common_utils_1.normalizeCjpmTomlPath)(tomlPath, subModule.getProjectDir());
            if (!fs_1.default.existsSync(normalTomlPath)) {
                continue;
            }
            const tomlContent = (0, cangjie_file_util_1.readTomlContent)(normalTomlPath, this.accLogger);
            const srcPath = path_1.default.join(path_1.default.dirname(normalTomlPath), (0, cangjie_file_util_1.readTomlSrcDir)(tomlContent));
            if (!fs_1.default.existsSync(srcPath)) {
                continue;
            }
            sourcePathArr.push(srcPath);
        }
        return sourcePathArr;
    }
    identifyTestResultPath(stdOut, cangjiePathImpl, isCjLocalTest) {
        if (!(0, common_utils_1.checkIsValid)(stdOut) || !stdOut.includes(constants_1.CJPM_TEST_SUCCESS_FLAG)) {
            return;
        }
        const lines = stdOut.split('\n');
        const pathRegexp = /Executable files at ['"](?<path1>.*)['"]|Executable files at (?<path2>.*)/;
        for (let i = lines.length - 1; i >= 0; i--) {
            const line = lines[i];
            if (!line.includes(constants_1.CJPM_TEST_EXECUTABLE_FILES_PREFIX)) {
                continue;
            }
            const pathMatch = line.match(pathRegexp);
            if (!pathMatch) {
                continue;
            }
            const realBuildPath = (pathMatch[1] || pathMatch[2]).replace(/`/g, '');
            if (!(0, common_utils_1.checkIsValid)(realBuildPath)) {
                continue;
            }
            const buildOhosTargetPath = path_1.default.join(cangjiePathImpl.getIntermediatesCjBuildTarget(), cangjie_build_dir_const_1.CjBuildDirConst.MOCK);
            const buildLocalTargetPath = path_1.default.join(cangjiePathImpl.getIntermediatesCjBuild(), cangjie_build_dir_const_1.CjBuildDirConst.MOCK);
            cangjiePathImpl.mockPath =
                (0, cangjie_file_util_1.areChildPath)(buildOhosTargetPath, realBuildPath) || (0, cangjie_file_util_1.areChildPath)(buildLocalTargetPath, realBuildPath) ?
                    cangjie_build_dir_const_1.CjBuildDirConst.MOCK : '';
            break;
        }
        if (isCjLocalTest) {
            const localTestPath = path_1.default.join(this.projectModel.getProjectDir(), '.idea', '.deveco', 'cangjie', 'build-logs', 'test');
            (0, cangjie_file_util_1.createDir)(localTestPath);
            const testBuildJsonPath = path_1.default.join(localTestPath, 'testBuildCache.json');
            const content = {
                testBuildPath: cangjiePathImpl.mockPath,
            };
            fs_1.default.writeFileSync(testBuildJsonPath, JSON.stringify(content));
        }
    }
    async copyDiffMockLibs(binDependFiles, cangjiePathImpl, ohosDestPath) {
        var _a;
        if (((_a = this.sdkCangjieComponent) === null || _a === void 0 ? void 0 : _a.diffDependsJsonPath) === undefined ||
            !fs_1.default.existsSync(this.sdkCangjieComponent.diffDependsJsonPath)) {
            // copy cwrapper mock libs to ohos dir
            await (0, cangjie_file_util_1.copyLibsCommon)(cangjiePathImpl.getEscapeWrapperMockPathByAbi(), ohosDestPath);
            // copy cwrapper diff libs to ohos dir
            await (0, cangjie_file_util_1.copyLibsCommon)(cangjiePathImpl.getEscapeWrapperDiffPathByAbi(), ohosDestPath);
            return;
        }
        // copy cwrapper diff libs to ohos dir
        // copy cwrapper mock libs to ohos dir
        for (const [packageName, packagePath] of binDependFiles) {
            const soName = `lib${packageName}.so`;
            const diffLibs = this.diffSoMap.get(soName);
            if (diffLibs !== undefined && diffLibs !== null && diffLibs.length > 0) {
                await (0, common_utils_1.retry)(() => (0, cangjie_file_util_1.copySpecifiedFiles)(diffLibs, cangjiePathImpl.getEscapeWrapperDiffPathByAbi(), ohosDestPath));
            }
            const mockLibs = this.mockSoMap.get(soName);
            if (mockLibs !== undefined && mockLibs !== null && mockLibs.length > 0) {
                await (0, common_utils_1.retry)(() => (0, cangjie_file_util_1.copySpecifiedFiles)(mockLibs, cangjiePathImpl.getEscapeWrapperMockPathByAbi(), ohosDestPath));
            }
        }
    }
    initDiffMockDependMap(diffDependsJsonPath) {
        if (!fs_1.default.existsSync(diffDependsJsonPath)) {
            return;
        }
        const dependsData = JSON.parse(fs_1.default.readFileSync(diffDependsJsonPath).toString());
        if (!Object.prototype.hasOwnProperty.call(dependsData, 'so_dependencies')) {
            return;
        }
        dependsData.so_dependencies.forEach(dependency => {
            const originalSo = dependency.original_so;
            const diffSo = dependency.diff_so;
            const mockSo = dependency.mock_so;
            this.diffSoMap.set(originalSo, diffSo);
            this.mockSoMap.set(originalSo, mockSo);
        });
    }
    initOptimizationSettings(projectDir, env) {
        var _a, _b;
        if ((0, read_config_1.getProjectOption)(projectDir, 'generateOptimizationProfile', 'false') === 'true') {
            env.OVERRIDE_COMPILE_OPTION = '"--pgo-instr-gen=/data/storage/el2/base/cjpgo/pgo_%m_%p.profraw"';
        }
        else {
            const configPath = (_a = process.env.DEVECO_CANGJIE_CONFIG_PATH) !== null && _a !== void 0 ? _a : '';
            const optimizationConfig = (0, read_config_1.getCangjieOptimizationConfig)(configPath);
            const useProfile = (this.targetService.isDebug() && optimizationConfig.debugUseProfile) ||
                (!this.targetService.isDebug() && optimizationConfig.releaseUseProfile);
            if (!useProfile) {
                return;
            }
            const isUseExistedProfdataFile = (0, read_config_1.getProjectOption)(projectDir, 'useExistedProfdataSelected', 'false');
            let profdataPath;
            if (isUseExistedProfdataFile === 'true') {
                profdataPath = (0, read_config_1.getProjectOption)(projectDir, 'profdataFilePath', '');
                if (profdataPath !== '') {
                    const commonReplacements = new Map([
                        ['USER_HOME', (_b = (0, homedir_1.getHomedir)()) !== null && _b !== void 0 ? _b : ''],
                        ['PROJECT_DIR', projectDir],
                    ]);
                    const absolutePath = this.replacePathPlaceholders(profdataPath, commonReplacements);
                    env.OVERRIDE_COMPILE_OPTION = `"--pgo-instr-use=${absolutePath}"`;
                }
            }
            else {
                profdataPath = (0, read_config_1.getDefaultProfdataFile)(projectDir, this.moduleName);
                if (profdataPath !== '' && fs_1.default.existsSync(profdataPath)) {
                    env.OVERRIDE_COMPILE_OPTION = `"--pgo-instr-use=${profdataPath}"`;
                }
            }
        }
    }
    replacePathPlaceholders(profilePath, replacements) {
        if (!(0, common_utils_1.checkIsValid)(profilePath)) {
            return profilePath;
        }
        let result = profilePath;
        const placeholderRegex = /\$(?<placeholderName>[A-Z0-9_]+)(?:\$)?/g;
        result = result.replace(placeholderRegex, (match, ...args) => {
            const groups = args[args.length - 1];
            const placeholderName = groups.placeholderName;
            const replacementValue = replacements.get(placeholderName);
            if (replacementValue !== undefined) {
                return replacementValue;
            }
            return match;
        });
        return result;
    }
}
exports.AbstractCompileCangjie = AbstractCompileCangjie;
//# sourceMappingURL=abstract-compile-cangjie.js.map