export interface IMappingRow {
    id: string;
    sourcePath: string;
    targetField: string;
    rules: any[];
}
export declare class MappingService {
    static applyMappings(sourceData: Record<string, any>): Promise<Record<string, any>>;
    private static getValueByPath;
    static getAllMappings(): Promise<IMappingRow[]>;
    static saveMappings(mappings: IMappingRow[]): Promise<void>;
    static updateMapping(id: string, data: Partial<IMappingRow>): Promise<IMappingRow | null>;
    static deleteMapping(id: string): Promise<void>;
}
//# sourceMappingURL=MappingService.d.ts.map