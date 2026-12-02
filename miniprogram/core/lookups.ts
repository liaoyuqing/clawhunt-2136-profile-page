import { INDUSTRY_OPTIONS, RESOURCE_OPTIONS, DEMAND_OPTIONS, STAFF_SCALE_OPTIONS, STREET_OPTIONS } from './mock-data';

export interface EnterpriseLookups {
  tagLabel(value: string): string;
  scaleLabel(value: string): string;
  streetLabel(code: string): string;
}

const TAG_LABELS: Record<string, string> = {};
for (const group of [INDUSTRY_OPTIONS, RESOURCE_OPTIONS, DEMAND_OPTIONS]) {
  for (const option of group) TAG_LABELS[option.value] = option.label;
}

const SCALE_LABELS: Record<string, string> = {};
for (const option of STAFF_SCALE_OPTIONS) SCALE_LABELS[option.value] = option.label;

const STREET_LABELS: Record<string, string> = {};
for (const option of STREET_OPTIONS) STREET_LABELS[option.value] = option.label;

export const lookups: EnterpriseLookups = {
  tagLabel(value: string): string {
    return TAG_LABELS[value] || value;
  },
  scaleLabel(value: string): string {
    return SCALE_LABELS[value] || value || '未选择';
  },
  streetLabel(code: string): string {
    return STREET_LABELS[code] || code || '未选择';
  },
};
