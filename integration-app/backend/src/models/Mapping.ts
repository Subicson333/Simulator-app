import mongoose, { Schema, Document } from 'mongoose';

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

const ruleSchema = new Schema({
  operation: { type: String, required: true },
  value: mongoose.Schema.Types.Mixed,
  regex: String,
  flags: String,
  format: String,
  defaultValue: String,
});

const mappingSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    sourcePath: { type: String, required: true },
    targetField: { type: String, required: true },
    rules: [ruleSchema],
  },
  { timestamps: true }
);

export const Mapping = mongoose.model<IMappingRow>('Mapping', mappingSchema);
export { IRule, IMappingRow };
