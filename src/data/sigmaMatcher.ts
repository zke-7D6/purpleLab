import type { DetectionRule, LogEntry } from '../types';

interface SelectionCriteria {
  fieldSpec: string;
  values: string[];
}

function stripQuotes(val: string): string {
  if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
    return val.slice(1, -1).replace(/\\"/g, '"').replace(/\\'/g, "'");
  }
  return val;
}

function extractDetectionBlocks(yaml: string): {
  selections: Record<string, SelectionCriteria[]>;
  condition: string;
} {
  const lines = yaml.split('\n');
  const selections: Record<string, SelectionCriteria[]> = {};
  let condition = '';
  let inDetection = false;
  let currentSel: string | null = null;
  let currentField: SelectionCriteria | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (/^detection:\s*$/.test(trimmed)) {
      inDetection = true;
      continue;
    }

    if (inDetection && /^[a-zA-Z0-9_-]+:/.test(rawLine)) {
      break;
    }

    if (!inDetection) continue;

    const selMatch = rawLine.match(/^ {2}(selection[\w-]*):\s*$/);
    if (selMatch) {
      currentSel = selMatch[1];
      selections[currentSel] = [];
      currentField = null;
      continue;
    }

    const condMatch = rawLine.match(/^ {2}condition:\s*(.+)$/);
    if (condMatch) {
      condition = condMatch[1].trim();
      currentSel = null;
      currentField = null;
      continue;
    }

    if (currentSel) {
      const fieldMatch = rawLine.match(/^ {4}([\w|.-]+):\s*(.*)$/);
      if (fieldMatch) {
        const [, fieldSpec, inlineVal] = fieldMatch;
        currentField = { fieldSpec, values: [] };
        selections[currentSel].push(currentField);
        if (inlineVal && inlineVal.trim() !== '') {
          currentField.values.push(stripQuotes(inlineVal.trim()));
        }
        continue;
      }

      const listMatch = rawLine.match(/^ {6}-\s*(.+)$/);
      if (listMatch && currentField) {
        currentField.values.push(stripQuotes(listMatch[1].trim()));
      }
    }
  }

  return { selections, condition };
}

function getLogFieldText(log: LogEntry, fieldSpec: string): string {
  const field = fieldSpec.split('|')[0].toLowerCase();
  switch (field) {
    case 'cs-useragent':
      return `${log.userAgent || ''} ${log.rawLine || ''}`.toLowerCase();
    case 'cs-uri':
    case 'cs-uri-query':
      return `${log.requestPath || ''} ${log.rawLine || ''} ${log.iocAnnotation || ''}`.toLowerCase();
    case 'sc-status':
      return String(log.statusCode ?? '');
    default:
      return `${log.rawLine || ''} ${log.requestPath || ''} ${log.userAgent || ''} ${log.iocAnnotation || ''}`.toLowerCase();
  }
}

function matchSelection(log: LogEntry, criteriaList: SelectionCriteria[]): boolean {
  if (!criteriaList || criteriaList.length === 0) return false;
  return criteriaList.every(({ fieldSpec, values }) => {
    if (!values || values.length === 0) return false;
    const haystack = getLogFieldText(log, fieldSpec);
    return values.some(needle => haystack.includes(String(needle).toLowerCase()));
  });
}

export function evaluateRuleAgainstLog(rule: DetectionRule, log: LogEntry): boolean {
  const { selections, condition } = extractDetectionBlocks(rule.sigmaYaml || '');
  const selNames = Object.keys(selections);
  if (selNames.length === 0) return false;

  const baseCondition = condition.split('|')[0].trim().toLowerCase();
  const evalSel = (name: string) => matchSelection(log, selections[name]);

  if (baseCondition.includes(' and ')) {
    const parts = baseCondition.split(/\s+and\s+/).map(p => p.trim());
    return parts.every(part => (selections[part] ? evalSel(part) : false));
  }

  if (baseCondition.includes(' or ')) {
    const parts = baseCondition.split(/\s+or\s+/).map(p => p.trim());
    return parts.some(part => (selections[part] ? evalSel(part) : false));
  }

  if (selections[baseCondition]) {
    return evalSel(baseCondition);
  }

  return selNames.some(name => evalSel(name));
}

export function findMatchingRules(rules: DetectionRule[], log: LogEntry, onlyEnabled = true): DetectionRule[] {
  return rules.filter(rule => {
    if (onlyEnabled && !rule.enabled) return false;
    return evaluateRuleAgainstLog(rule, log);
  });
}

export function findMatchingLogs(rule: DetectionRule, logs: LogEntry[]): LogEntry[] {
  return logs.filter(log => evaluateRuleAgainstLog(rule, log));
}
