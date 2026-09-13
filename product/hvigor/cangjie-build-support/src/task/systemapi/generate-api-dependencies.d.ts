import type { ModuleTaskService, TargetTaskService } from '../../../types/hvigor-imports';
import { AbstractModuleHookTask } from '../../../types/hvigor-imports';
/**
 * generate api dependencies
 *
 * @since 2024/12/16
 */
export declare class GenerateApiDependencies extends AbstractModuleHookTask {
    constructor(moduleTaskService: ModuleTaskService);
    initTaskDepends(taskTargetService: TargetTaskService): void;
}
