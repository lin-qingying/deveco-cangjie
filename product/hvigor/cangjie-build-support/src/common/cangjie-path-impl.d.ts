/// <reference types="node" />
import { ModulePathInfoIml } from '../../types/hvigor-imports';
import { SdkCangjieComponent } from '../sdk/sdk-cangjie-component';
import { CangjieCommonPath } from './cangjie-common-path';
/**
 * Cangjie Path Info
 *
 * @since 2024/8/1
 */
export declare class CangjiePathImpl extends CangjieCommonPath {
    private readonly _sdkComponent;
    private implLogger;
    constructor(targetName: string, modulePathInfo: ModulePathInfoIml, abi: string, sdkComponent: SdkCangjieComponent, customCjpmArguments: string[]);
    getBuildEnvByAbi(tpcPath: string): NodeJS.ProcessEnv;
    getTpcEnvPathByAbi(tpcPath: string): NodeJS.ProcessEnv;
    getOtherConfigEnvs(): NodeJS.ProcessEnv;
    getRuntimeOhosPathByAbi(): string;
    getOhosLibsPathByAbi(): string;
    getKitLibsPathByAbi(): string;
    getAsanRuntimeLibsPathByAbi(): string;
    getWrapperMockPathByAbi(): string;
    getWrapperDiffPathByAbi(): string;
    getApiMockPathByAbi(): string;
    getApiCompatibilityByAbi(): string;
    getApiCompatiblePathByAbi(): string;
    getRuntimeCompatibilityPathByAbi(): string;
    getRuntimeMockPathByAbi(): string;
    getEscapeWrapperMockPathByAbi(): string;
    getEscapeWrapperDiffPathByAbi(): string;
    getEscapeApiMockPathByAbi(): string;
    getEscapeRuntimeMockPathByAbi(): string;
    /**
     * Get property path by ABI mapping.
     * @param propMap - ABI to property name mapping
     * @param fallbackProperty - fallback property name when ABI not found (typically ARM64)
     */
    private getPathByAbi;
}
