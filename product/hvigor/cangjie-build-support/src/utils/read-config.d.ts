export interface CangjieProfileConfig {
    debugUseProfile: boolean;
    releaseUseProfile: boolean;
}
/**
 * 读取 Cangjie 优化配置
 * @param configPath
 */
export declare function getCangjieOptimizationConfig(configPath: string): CangjieProfileConfig;
export declare function getProjectOption(projectRoot: string, keyName: string, defaultValue: string): string;
export declare function getDefaultProfdataFile(projectRoot: string, moduleName: string): string;
