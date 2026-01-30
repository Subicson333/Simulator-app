"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RulebookService = void 0;
class RulebookService {
    static applyRules(value, rules, context) {
        let result = value;
        for (const rule of rules) {
            result = this.applyRule(result, rule, context);
        }
        return result;
    }
    static applyRule(value, rule, context) {
        const operation = rule.operation.toLowerCase();
        switch (operation) {
            case 'trim':
                return typeof value === 'string' ? value.trim() : value;
            case 'tolowercase':
                return typeof value === 'string' ? value.toLowerCase() : value;
            case 'touppercase':
                return typeof value === 'string' ? value.toUpperCase() : value;
            case 'totitlecase':
                return typeof value === 'string'
                    ? value
                        .split(' ')
                        .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                        .join(' ')
                    : value;
            case 'replace':
                if (typeof value === 'string' && typeof rule.value === 'object') {
                    let result = value;
                    for (const [from, to] of Object.entries(rule.value)) {
                        result = result.replace(new RegExp(from, 'g'), String(to));
                    }
                    return result;
                }
                return value;
            case 'regexreplace':
                if (typeof value === 'string' && rule.regex) {
                    const regex = new RegExp(rule.regex, rule.flags || 'g');
                    return value.replace(regex, String(rule.value || ''));
                }
                return value;
            case 'datetoiso':
                try {
                    const date = new Date(value);
                    return date.toISOString();
                }
                catch {
                    return value;
                }
            case 'formatdate':
                try {
                    const date = new Date(value);
                    if (rule.format === 'YYYY-MM-DD') {
                        return date.toISOString().split('T')[0];
                    }
                    else if (rule.format === 'ISO') {
                        return date.toISOString();
                    }
                    return date.toISOString();
                }
                catch {
                    return value;
                }
            case 'mapvalues':
                if (typeof rule.value === 'object') {
                    return rule.value[String(value)] !== undefined ? rule.value[String(value)] : value;
                }
                return value;
            case 'defaultvalue':
                return value === null || value === undefined || value === '' ? rule.defaultValue : value;
            case 'nullifempty':
                return value === null || value === undefined || value === '' ? null : value;
            case 'join':
                if (Array.isArray(value) && typeof rule.value === 'string') {
                    return value.join(String(rule.value));
                }
                return value;
            case 'concat':
                if (typeof rule.value === 'string') {
                    return String(value) + String(rule.value);
                }
                return value;
            case 'computeprioritybystardate':
                return this.computePriorityByStartDate(value);
            default:
                return value;
        }
    }
    static computePriorityByStartDate(startDate) {
        try {
            const date = new Date(startDate);
            const today = new Date();
            const daysUntilStart = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            return daysUntilStart <= 5 ? 'Highest' : 'Medium';
        }
        catch {
            return 'Medium';
        }
    }
}
exports.RulebookService = RulebookService;
//# sourceMappingURL=RulebookService.js.map