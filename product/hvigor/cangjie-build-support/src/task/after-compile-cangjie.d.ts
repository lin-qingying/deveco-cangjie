import { TargetTaskService } from '../../types/hvigor-imports';
import { FileSet, TaskInputValue } from '../../types/hvigor-imports';
import { BaseCangjieTask } from './base-cangjie-task';
/**
 * after compile cangjie
 *
 * @since 2024/4/13
 */
export declare class AfterCompileCangjie extends BaseCangjieTask {
    private logger;
    private readonly _moduleDir;
    constructor(taskService: TargetTaskService);
    taskShouldDo(): boolean;
    declareInputFiles(): FileSet;
    declareInputs(): Map<string, TaskInputValue>;
    initTaskDepends(): void;
    protected doTaskAction(): Promise<void>;
}
