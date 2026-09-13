import type { TargetTaskService } from '../../../types/hvigor-imports';
import { AbstractCompileCangjie } from '../abstract-compile-cangjie';
/**
 * compile cangjie task
 *
 * @since 2025/7/22
 */
export declare class UnitTestCompileCangjie extends AbstractCompileCangjie {
    constructor(taskService: TargetTaskService);
    initTaskDepends(): void;
}
