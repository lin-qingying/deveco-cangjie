import type { TargetTaskService } from '../../types/hvigor-imports';
import { AbstractProcessCangjieLibs } from './abstract-process-cangjie-libs';
/**
 * process cangjie libs task
 *
 * @since 2024/5/6
 */
export declare class ProcessCangjieLibs extends AbstractProcessCangjieLibs {
    private pclLogger;
    private readonly _moduleDir;
    constructor(taskService: TargetTaskService);
    initTaskDepends(): void;
    protected doTaskAction(): Promise<void>;
}
