import type { HarPlugin } from '../../types/hvigor-imports';
import { BaseCangjiePlugin } from './base-cangjie-plugin';
/**
 * cangjie har plugin
 *
 * @since 2024/1/6
 */
export declare class CangjieHarPlugin extends BaseCangjiePlugin {
    private harPlugin;
    constructor(harPlugin: HarPlugin);
    initCangjieTasks(): Promise<void>;
}
