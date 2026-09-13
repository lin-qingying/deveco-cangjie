import { CoreModuleModelImpl, OhosLogger } from '../../types/hvigor-imports';
export declare enum ModuleTypeEnum {
    HAP = "hap",
    HSP = "hsp",
    HAR = "har"
}
export declare function getModuleType(moduleModel: CoreModuleModelImpl): ModuleTypeEnum;
export declare function reportModuleTypeError(logger: OhosLogger): void;
