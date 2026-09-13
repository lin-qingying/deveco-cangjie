import type { TargetTaskService } from '../../types/hvigor-imports';
import { FileSet, OhosHapTask } from '../../types/hvigor-imports';
import { CangjieCommonPath } from '../common/cangjie-common-path';
/**
 * move cangjie libs
 *
 * @since 2024/4/13
 */
export declare class MoveCangjieLibs extends OhosHapTask {
    private logger;
    constructor(taskService: TargetTaskService);
    declareInputFiles(): FileSet;
    declareOutputFiles(): FileSet;
    taskShouldDo(): boolean;
    initTaskDepends(): void;
    protected doTaskAction(): Promise<void>;
    protected moveHarBinLibs(cangjieCommonPath: CangjieCommonPath): Promise<void>;
}
