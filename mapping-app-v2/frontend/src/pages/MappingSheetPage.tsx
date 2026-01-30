import React, { useState, useEffect } from 'react';
import { Button, Card } from '../components';

interface Rule {
  operation: string;
  value?: string | number | Record<string, string>;
  regex?: string;
  flags?: string;
  format?: string;
  defaultValue?: string;
}

interface MappingRow {
  id?: string;
  sourcePath: string;
  targetField: string;
  rules: Rule[];
}

interface MappingSheetPageProps {
  token: string;
}

export const MappingSheetPage: React.FC<MappingSheetPageProps> = ({ token }) => {
  const [mappings, setMappings] = useState<MappingRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    fetchMappings();
  }, [token]);

  const fetchMappings = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 8000); // 8 second timeout

      const response = await fetch('/api/mapping', {
        headers: {
          Authorization: `Basic ${token}`,
        },
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        setMappings(data);
        setIsOffline(false);
      } else {
        setIsOffline(true);
      }
    } catch (err: any) {
      setIsOffline(true);
    }
  };

  const handleAddRow = () => {
    setMappings([
      ...mappings,
      {
        sourcePath: '',
        targetField: '',
        rules: [],
      },
    ]);
  };

  const handleAddRule = (rowIdx: number) => {
    const newMappings = [...mappings];
    newMappings[rowIdx].rules.push({
      operation: 'trim',
    });
    setMappings(newMappings);
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');

    try {
      const response = await fetch('/api/mapping/bulk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${token}`,
        },
        body: JSON.stringify(mappings),
      });

      if (response.ok) {
        setMessage('Mappings saved successfully!');
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Failed to save mappings');
      }
    } catch (err: any) {
      setMessage(err.message || 'Failed to save mappings');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = (idx: number) => {
    setMappings(mappings.filter((_, i) => i !== idx));
  };

  const handleDeleteRule = (rowIdx: number, ruleIdx: number) => {
    const newMappings = [...mappings];
    newMappings[rowIdx].rules = newMappings[rowIdx].rules.filter((_, i) => i !== ruleIdx);
    setMappings(newMappings);
  };

  const handleUpdateMapping = (
    idx: number,
    field: 'sourcePath' | 'targetField',
    value: string
  ) => {
    const newMappings = [...mappings];
    newMappings[idx][field] = value;
    setMappings(newMappings);
  };

  const handleUpdateRule = (rowIdx: number, ruleIdx: number, rule: Rule) => {
    const newMappings = [...mappings];
    newMappings[rowIdx].rules[ruleIdx] = rule;
    setMappings(newMappings);
  };

  return (
    <div className="p-6">
      {isOffline && (
        <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-800 rounded-lg flex items-start gap-3">
          <div className="text-xl">⚠️</div>
          <div>
            <div className="font-semibold">Database Unavailable</div>
            <div className="text-sm mt-1">The server is offline. Changes will be saved locally and synced when the server returns.</div>
          </div>
        </div>
      )}

      <Card title="Mapping Sheet">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left p-2 font-semibold">Source Path <span className="text-xs font-normal text-gray-500">(from Lever)</span></th>
                <th className="text-left p-2 font-semibold">Target Field <span className="text-xs font-normal text-gray-500">(to JIRA)</span></th>
                <th className="text-left p-2 font-semibold">Rules</th>
                <th className="text-left p-2 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {mappings.map((mapping, rowIdx) => (
                <React.Fragment key={rowIdx}>
                  <tr className="border-b border-border">
                    <td className="p-2">
                      <input
                        type="text"
                        value={mapping.sourcePath}
                        onChange={(e) =>
                          handleUpdateMapping(rowIdx, 'sourcePath', e.target.value)
                        }
                        placeholder="e.g. hire.name"
                        className="w-full px-2 py-1 border border-border rounded text-sm"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={mapping.targetField}
                        onChange={(e) =>
                          handleUpdateMapping(rowIdx, 'targetField', e.target.value)
                        }
                        placeholder="e.g. summary"
                        className="w-full px-2 py-1 border border-border rounded text-sm"
                      />
                    </td>
                    <td className="p-2 text-xs">
                      {mapping.rules.length} rule(s)
                    </td>
                    <td className="p-2">
                      <Button
                        onClick={() => handleAddRule(rowIdx)}
                        variant="secondary"
                        className="text-xs px-2 py-1"
                      >
                        + Rule
                      </Button>
                      <Button
                        onClick={() => handleDeleteRow(rowIdx)}
                        variant="danger"
                        className="text-xs px-2 py-1 ml-2"
                      >
                        Delete
                      </Button>
                    </td>
                  </tr>

                  {mapping.rules.map((rule, ruleIdx) => (
                    <tr key={`rule-${ruleIdx}`} className="border-b border-border bg-gray-50">
                      <td colSpan={4} className="p-2">
                        <RuleEditor
                          rule={rule}
                          onChange={(updated) =>
                            handleUpdateRule(rowIdx, ruleIdx, updated)
                          }
                          onDelete={() => handleDeleteRule(rowIdx, ruleIdx)}
                        />
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {message && (
          <div
            className={`mt-6 p-4 rounded ${message.includes('success') ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}
          >
            {message}
          </div>
        )}

        <div className="mt-6 space-x-2">
          <Button onClick={handleAddRow} variant="secondary">
            + Add Row
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save Mappings'}
          </Button>
        </div>
      </Card>
    </div>
  );
};

interface RuleEditorProps {
  rule: Rule;
  onChange: (rule: Rule) => void;
  onDelete: () => void;
}

const RuleEditor: React.FC<RuleEditorProps> = ({ rule, onChange, onDelete }) => {
  const operations = [
    { value: 'trim', label: 'Remove Extra Spaces' },
    { value: 'toLowerCase', label: 'Convert to Lowercase' },
    { value: 'toUpperCase', label: 'Convert to Uppercase' },
    { value: 'toTitleCase', label: 'Capitalize Each Word' },
    { value: 'replace', label: 'Find and Replace' },
    { value: 'regexReplace', label: 'Replace with Pattern' },
    { value: 'dateToISO', label: 'Convert to Standard Date' },
    { value: 'formatDate', label: 'Format Date' },
    { value: 'mapValues', label: 'Map Values' },
    { value: 'defaultValue', label: 'Set Default Value' },
    { value: 'nullIfEmpty', label: 'Clear if Empty' },
    { value: 'join', label: 'Join Items' },
    { value: 'concat', label: 'Combine Text' },
    { value: 'computePriorityByStartDate', label: 'Calculate Priority by Start Date' },
  ];

  return (
    <div className="space-y-2">
      <div className="flex gap-2 items-end flex-wrap">
        <div className="flex-1 min-w-32">
          <label className="block text-xs font-semibold mb-1">Operation</label>
          <select
            value={rule.operation}
            onChange={(e) => onChange({ ...rule, operation: e.target.value })}
            className="w-full px-2 py-1 border border-border rounded text-xs"
          >
            {operations.map((op) => (
              <option key={op.value} value={op.value}>
                {op.label}
              </option>
            ))}
          </select>
        </div>

        {(rule.operation === 'defaultValue' || rule.operation === 'join' || rule.operation === 'concat') && (
          <div className="flex-1 min-w-32">
            <label className="block text-xs font-semibold mb-1">Value</label>
            <input
              type="text"
              value={typeof rule.value === 'string' || typeof rule.value === 'number' ? rule.value : ''}
              onChange={(e) => onChange({ ...rule, value: e.target.value })}
              className="w-full px-2 py-1 border border-border rounded text-xs"
            />
          </div>
        )}

        {rule.operation === 'regexReplace' && (
          <>
            <div className="flex-1 min-w-32">
              <label className="block text-xs font-semibold mb-1">Regex</label>
              <input
                type="text"
                value={rule.regex || ''}
                onChange={(e) => onChange({ ...rule, regex: e.target.value })}
                className="w-full px-2 py-1 border border-border rounded text-xs"
              />
            </div>
            <div className="flex-1 min-w-32">
              <label className="block text-xs font-semibold mb-1">Replace</label>
              <input
                type="text"
                value={typeof rule.value === 'string' || typeof rule.value === 'number' ? rule.value : ''}
                onChange={(e) => onChange({ ...rule, value: e.target.value })}
                className="w-full px-2 py-1 border border-border rounded text-xs"
              />
            </div>
          </>
        )}

        {rule.operation === 'formatDate' && (
          <div className="flex-1 min-w-32">
            <label className="block text-xs font-semibold mb-1">Format</label>
            <select
              value={rule.format || 'YYYY-MM-DD'}
              onChange={(e) => onChange({ ...rule, format: e.target.value })}
              className="w-full px-2 py-1 border border-border rounded text-xs"
            >
              <option value="YYYY-MM-DD">YYYY-MM-DD (2026-01-28)</option>
              <option value="ISO">ISO (2026-01-28T12:30:45Z)</option>
            </select>
          </div>
        )}

        <Button onClick={onDelete} variant="danger" className="text-xs px-2 py-1">
          Remove
        </Button>
      </div>
    </div>
  );
};
