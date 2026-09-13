import type { CustomTomlTypes } from './toml-types';
export declare class TOML {
    private codeDocMap;
    parse(content: string): Record<string, CustomTomlTypes>;
    stringify(obj: unknown): string;
}
