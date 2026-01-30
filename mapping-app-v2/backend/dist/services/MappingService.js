"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MappingService = void 0;
const fileStorage_1 = require("../utils/fileStorage");
const RulebookService_1 = require("./RulebookService");
class MappingService {
    static async applyMappings(sourceData) {
        const mappings = fileStorage_1.FileStorage.getMappings();
        const result = {};
        for (const mapping of mappings) {
            const sourceValue = this.getValueByPath(sourceData, mapping.sourcePath);
            if (sourceValue !== undefined) {
                let targetValue = sourceValue;
                if (mapping.rules && mapping.rules.length > 0) {
                    targetValue = RulebookService_1.RulebookService.applyRules(sourceValue, mapping.rules);
                }
                result[mapping.targetField] = targetValue;
            }
        }
        return result;
    }
    static getValueByPath(obj, path) {
        const keys = path.split('.');
        let value = obj;
        for (const key of keys) {
            if (value && typeof value === 'object' && key in value) {
                value = value[key];
            }
            else {
                return undefined;
            }
        }
        return value;
    }
    static async getAllMappings() {
        return fileStorage_1.FileStorage.getMappings();
    }
    static async saveMappings(mappings) {
        fileStorage_1.FileStorage.saveMappings(mappings);
    }
    static async updateMapping(id, data) {
        const existing = fileStorage_1.FileStorage.getRecordById(id);
        if (!existing) {
            return null;
        }
        const updated = fileStorage_1.FileStorage.updateRecord(id, {
            data: { ...existing.data, ...data },
        });
        return updated ? updated.data : null;
    }
    static async deleteMapping(id) {
        fileStorage_1.FileStorage.deleteRecord(id);
    }
}
exports.MappingService = MappingService;
//# sourceMappingURL=MappingService.js.map