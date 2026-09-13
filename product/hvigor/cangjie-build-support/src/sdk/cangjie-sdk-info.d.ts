import type { TargetTaskService } from '../../types/hvigor-imports';
export declare const componentMap: Map<string, any>;
/**
 * init sdk info
 * @param {TargetTaskService} taskService
 * @returns {Promise<void>}
 */
export declare function initSdkInfo(taskService: TargetTaskService): Promise<void>;
export declare function getSdkComponent(sdkPath: string, version: number): any;
export declare function getSdkKey(sdkPath: string, version: number): string;
export interface SdkComponent {
    location: string;
    componentApiVersion: number;
}
