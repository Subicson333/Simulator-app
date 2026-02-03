import { IRule } from '../models/Mapping';
export interface RulebookContext {
    value: any;
    allData?: Record<string, any>;
}
export declare class RulebookService {
    static applyRules(value: any, rules: IRule[], context?: Record<string, any>): any;
    private static applyRule;
    private static computePriorityByStartDate;
}
//# sourceMappingURL=RulebookService.d.ts.map