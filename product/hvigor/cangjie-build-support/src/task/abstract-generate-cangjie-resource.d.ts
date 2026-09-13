import type { TargetTaskService } from '../../types/hvigor-imports';
import { FileSet, type TaskDetails, TaskInputValue } from '../../types/hvigor-imports';
import { BaseCangjieTask } from './base-cangjie-task';
/**
 * abstract generate cangjie resource
 *
 * @since 2024/1/6
 */
export declare abstract class AbstractGenerateCangjieResource extends BaseCangjieTask {
    private agcrLogger;
    protected constructor(taskService: TargetTaskService, taskDetails: TaskDetails);
    declareInputFiles(): FileSet;
    declareInputs(): Map<string, TaskInputValue>;
    protected doTaskAction(): void;
    protected isDependHarModule(): boolean;
    protected generateAbilityRegisters(packageName: string): void;
    protected generateAbilityStageRegisters(packageName: string): void;
    private readTomlContent;
    private readTomlName;
}
