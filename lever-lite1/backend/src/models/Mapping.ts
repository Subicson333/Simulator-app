export interface IRule {
  operation: string;
  value?: string | number | Record<string, string>;
  regex?: string;
  flags?: string;
  format?: string;
  defaultValue?: string;
}

export interface IMappingRow {
  id: string;
  sourcePath: string;
  targetField: string;
  rules: IRule[];
}
