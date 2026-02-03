export declare class InMemoryStorage {
    private settings;
    private mappings;
    private runLogs;
    getSettings(): any;
    updateSettings(newSettings: any): any;
    getAllMappings(): any[];
    saveMappings(mappings: any[]): any[];
    getMapping(id: string): any;
    updateMapping(id: string, data: any): any;
    deleteMapping(id: string): void;
    getRunLogs(limit?: number): any[];
    addRunLog(log: any): any;
    getRunLog(runId: string): any;
}
export declare const memoryStore: InMemoryStorage;
//# sourceMappingURL=storage.d.ts.map