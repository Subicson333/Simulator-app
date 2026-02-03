import mongoose, { Document } from 'mongoose';
interface IRule {
    operation: string;
    value?: string | number | Record<string, string>;
    regex?: string;
    flags?: string;
    format?: string;
    defaultValue?: string;
}
interface IMappingRow extends Document {
    id: string;
    sourcePath: string;
    targetField: string;
    rules: IRule[];
}
export declare const Mapping: mongoose.Model<IMappingRow, {}, {}, {}, mongoose.Document<unknown, {}, IMappingRow> & IMappingRow & {
    _id: mongoose.Types.ObjectId;
}, any>;
export { IRule, IMappingRow };
//# sourceMappingURL=Mapping.d.ts.map