import type { HapPlugin } from '../../types/hvigor-imports';
import { BaseCangjiePlugin } from './base-cangjie-plugin';
/**
 * cangjie hap plugin
 *
 * @since 2024/1/6
 */
export declare class CangjieHapPlugin extends BaseCangjiePlugin {
    private hapPlugin;
    constructor(hapPlugin: HapPlugin);
    initCangjieTasks(): Promise<void>;
}
