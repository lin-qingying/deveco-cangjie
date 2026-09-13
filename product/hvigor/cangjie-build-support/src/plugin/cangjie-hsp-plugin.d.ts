import type { HspPlugin } from '../../types/hvigor-imports';
import { BaseCangjiePlugin } from './base-cangjie-plugin';
/**
 * cangjie hsp plugin
 *
 * @since 2024/1/6
 */
export declare class CangjieHspPlugin extends BaseCangjiePlugin {
    private hspPlugin;
    constructor(hspPlugin: HspPlugin);
    initCangjieTasks(): Promise<void>;
}
