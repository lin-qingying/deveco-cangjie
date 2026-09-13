import type { AppPlugin, HapPlugin, HarPlugin, HspPlugin } from '../../types/hvigor-imports';
import { AbstractHapModulePlugin, AbstractHarModulePlugin, type Module, type Project } from '../../types/hvigor-imports';
export declare const ideaConfigPath: string;
/**
 * register cangjie app task
 */
export declare function registerAppTask(project: Project, appPlugin: AppPlugin): AppPlugin;
/**
 * register cangjie hap task
 */
export declare function registerHapTask(module: Module, abstractHapPlugin: AbstractHapModulePlugin): HapPlugin;
/**
 * register cangjie har task
 */
export declare function registerHarTask(module: Module, abstractHarPlugin: AbstractHarModulePlugin): HarPlugin;
/**
 * register cangjie hsp task
 */
export declare function registerHspTask(module: Module, hspPlugin: HspPlugin): HspPlugin;
/**
 * app task
 */
export declare function createAppTask(project: Project): AppPlugin;
/**
 * hap task
 */
export declare function createHapTask(module: Module): HapPlugin;
/**
 * har task
 */
export declare function createHarTask(module: Module): HarPlugin;
/**
 * hsp task
 */
export declare function createHspTask(module: Module): HspPlugin;
/**
 * replace schema
 */
export declare function handleSchema(): void;
