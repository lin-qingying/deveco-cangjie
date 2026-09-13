import type { AbstractModulePlugin, Module, ModuleModel, TargetTaskService } from '../../types/hvigor-imports';
/**
 * cangjie plugin basic class
 *
 * @since 2024/1/6
 */
export declare class BaseCangjiePlugin {
    protected modulePlugin: AbstractModulePlugin;
    protected _module: Module | undefined;
    protected _moduleModel: ModuleModel | undefined;
    protected _needExecTargetServiceList: TargetTaskService[] | undefined;
    constructor(modulePlugin: AbstractModulePlugin);
    initTasks(): Promise<void>;
    private doAddCangjieTasks;
}
