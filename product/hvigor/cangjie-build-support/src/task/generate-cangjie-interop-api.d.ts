import type { ModuleTaskService, TargetTaskService } from '../../types/hvigor-imports';
import { AbstractModuleHookTask } from '../../types/hvigor-imports';
/**
 * generate cangjie idl
 */
export declare class GenerateCangjieInteropApi extends AbstractModuleHookTask {
    constructor(moduleTaskService: ModuleTaskService);
    initTaskDepends(taskTargetService: TargetTaskService): void;
}
