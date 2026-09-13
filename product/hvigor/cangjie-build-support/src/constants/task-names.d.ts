import type { TaskDetails } from '../../types/hvigor-imports';
export declare enum TaskGroupType {
    RESOURCES_TASK_GROUP = "Resources",
    VERIFICATION_TASK_GROUP = "Verification"
}
/** 注册的 Hvigor-ohos-plugin 任务名的统一管理类 */
export declare namespace TaskNames {
    class Task {
        static readonly UNIT_TEST_BUILD: TaskDetails;
        static readonly PRE_BUILD: TaskDetails;
        static readonly COMPILE_RESOURCE: TaskDetails;
        static readonly PACKAGE_HAP: TaskDetails;
        static readonly FAST_PACKAGE: TaskDetails;
        static readonly PACKAGE_HSP: TaskDetails;
        static readonly FAST_PACKAGE_HSP: TaskDetails;
        static readonly BUILD_NATIVE_WITH_NINJA: TaskDetails;
        static readonly PACKAGE_HAR: TaskDetails;
        static readonly PROCESS_LIB: TaskDetails;
        static readonly DO_NATIVE_STRIP: TaskDetails;
        static readonly CACHE_NATIVE_LIBS: TaskDetails;
    }
    class CommonTask {
        static readonly CLEAN: TaskDetails;
    }
    class CommonHookTask {
        static readonly BUILD_PREVIEWER_RES: TaskDetails;
        static readonly ASSEMBLE_APP: TaskDetails;
        static readonly ASSEMBLE_HAP: TaskDetails;
        static readonly ASSEMBLE_HSP: TaskDetails;
        static readonly ASSEMBLE_HAR: TaskDetails;
    }
}
