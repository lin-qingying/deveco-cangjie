import type { ModuleTaskService, TargetTaskService } from '../../types/hvigor-imports';
import { AbstractModuleHookTask } from '../../types/hvigor-imports';
/**
 * sync cangjie resource
 *
 * @since 2024/5/6
 */
export declare class SyncCangjieResource extends AbstractModuleHookTask {
    constructor(moduleTaskService: ModuleTaskService);
    initTaskDepends(taskTargetService: TargetTaskService): void;
}
