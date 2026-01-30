import { FileStorage } from '../utils/fileStorage';
import { RulebookService } from './RulebookService';

export interface IMappingRow {
  id: string;
  sourcePath: string;
  targetField: string;
  rules: any[];
}

export class MappingService {
  static async applyMappings(sourceData: Record<string, any>): Promise<Record<string, any>> {
    const mappings = FileStorage.getMappings();
    const result: Record<string, any> = {};

    for (const mapping of mappings) {
      const sourceValue = this.getValueByPath(sourceData, mapping.sourcePath);

      if (sourceValue !== undefined) {
        let targetValue = sourceValue;

        if (mapping.rules && mapping.rules.length > 0) {
          targetValue = RulebookService.applyRules(sourceValue, mapping.rules);
        }

        result[mapping.targetField] = targetValue;
      }
    }

    return result;
  }

  private static getValueByPath(obj: Record<string, any>, path: string): any {
    const keys = path.split('.');
    let value = obj;

    for (const key of keys) {
      if (value && typeof value === 'object' && key in value) {
        value = value[key];
      } else {
        return undefined;
      }
    }

    return value;
  }

  static async getAllMappings(): Promise<IMappingRow[]> {
    return FileStorage.getMappings() as IMappingRow[];
  }

  static async saveMappings(mappings: IMappingRow[]): Promise<void> {
    FileStorage.saveMappings(mappings);
  }

  static async updateMapping(id: string, data: Partial<IMappingRow>): Promise<IMappingRow | null> {
    const existing = FileStorage.getRecordById(id);
    if (!existing) {
      return null;
    }

    const updated = FileStorage.updateRecord(id, {
      data: { ...existing.data, ...data },
    });

    return updated ? (updated.data as IMappingRow) : null;
  }

  static async deleteMapping(id: string): Promise<void> {
    FileStorage.deleteRecord(id);
  }
}
