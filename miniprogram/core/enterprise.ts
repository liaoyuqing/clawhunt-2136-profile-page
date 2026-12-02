import type {
  EnterpriseForm,
  FieldError,
  Notice,
  ReviewRecord,
  Role,
  ViewState,
} from './types';
import type { EnterpriseLookups } from './lookups';
import { countChars } from './profile';

export const INDUSTRY_TAG_MAX = 5;
export const RESOURCE_TAG_MAX = 8;
export const DEMAND_TAG_MAX = 8;
export const INTRO_MAX = 500;
export const SHORT_NAME_MAX = 20;

export const ENTERPRISE_FIELD_LABELS: Record<string, string> = {
  logo: '企业 Logo',
  shortName: '企业简称',
  intro: '企业简介',
  industryTags: '行业标签',
  resourceTags: '可提供资源',
  demandTags: '需求标签',
  staffScale: '人员规模',
  streetCode: '所在街道',
};

export const ENTERPRISE_FIELD_ORDER = [
  'logo',
  'shortName',
  'intro',
  'industryTags',
  'resourceTags',
  'demandTags',
  'staffScale',
  'streetCode',
] as const;

export function tagLimitText(label: string, max: number): string {
  return label + '最多选择 ' + max + ' 个，已达上限';
}

export interface ToggleResult {
  list: string[];
  added: boolean;
  removed: boolean;
  limitReached: boolean;
  hint: string;
}

/**
 * Add/remove one tag with a hard cap.
 * Selecting the (max + 1)-th tag never mutates the list and always returns a hint (AC4).
 */
export function toggleTag(list: string[], value: string, max: number, label: string): ToggleResult {
  const current = list || [];
  if (current.includes(value)) {
    return {
      list: current.filter((item) => item !== value),
      added: false,
      removed: true,
      limitReached: false,
      hint: '',
    };
  }
  if (current.length >= max) {
    return {
      list: current.slice(),
      added: false,
      removed: false,
      limitReached: true,
      hint: tagLimitText(label, max),
    };
  }
  return { list: [...current, value], added: true, removed: false, limitReached: false, hint: '' };
}

export function tagLabelText(values: string[], lookups: EnterpriseLookups): string {
  if (!values || values.length === 0) return '未选择';
  return values.map((value) => lookups.tagLabel(value)).join('、');
}

function valueText(key: string, form: EnterpriseForm, lookups: EnterpriseLookups): string {
  switch (key) {
    case 'logo':
      return form.logo ? '已更新 Logo' : '未设置';
    case 'intro':
      return form.intro || '未填写';
    case 'industryTags':
    case 'resourceTags':
    case 'demandTags':
      return tagLabelText(form[key], lookups);
    case 'staffScale':
      return lookups.scaleLabel(form.staffScale);
    case 'streetCode':
      return lookups.streetLabel(form.streetCode);
    default:
      return String(form[key as keyof EnterpriseForm] || '未填写');
  }
}

/** Before/after rows for the pending-confirmation panel; unchanged fields are dropped. */
export function computeEnterpriseDiff(
  before: EnterpriseForm,
  after: EnterpriseForm,
  lookups: EnterpriseLookups,
): { key: string; label: string; beforeText: string; afterText: string }[] {
  const rows: { key: string; label: string; beforeText: string; afterText: string }[] = [];
  for (const key of ENTERPRISE_FIELD_ORDER) {
    const beforeValue = before[key as keyof EnterpriseForm];
    const afterValue = after[key as keyof EnterpriseForm];
    const same = Array.isArray(beforeValue) && Array.isArray(afterValue)
      ? beforeValue.join('|') === afterValue.join('|')
      : beforeValue === afterValue;
    if (same) continue;
    rows.push({
      key,
      label: ENTERPRISE_FIELD_LABELS[key],
      beforeText: valueText(key, before, lookups),
      afterText: valueText(key, after, lookups),
    });
  }
  return rows;
}

export function resolveEnterpriseView(role: Role, record: ReviewRecord): ViewState {
  if (role !== 'admin') return 'readonly';
  switch (record.status) {
    case 'pending':
      return 'pending';
    case 'rejected':
      return 'rejected';
    case 'partial':
      return 'partial';
    default:
      return 'editable';
  }
}

export function canRevoke(state: ViewState): boolean {
  return state === 'pending';
}

export function canReedit(state: ViewState): boolean {
  return state === 'rejected' || state === 'partial';
}

export function showsDiff(state: ViewState): boolean {
  return state === 'pending';
}

/** Notice bar content per state; null when the admin is simply editing. */
export function buildNotice(
  state: ViewState,
  record: ReviewRecord,
  lookups: EnterpriseLookups,
): Notice | null {
  if (state === 'pending') {
    return {
      tone: 'info',
      title: '已提交，等待企业员工确认',
      lines: [
        '提交时间 ' + (record.submittedAt || '-'),
        '确认前资料为只读，可撤回本次提交',
      ],
    };
  }
  if (state === 'rejected' || state === 'partial') {
    const failed = (record.failedFields || [])
      .map((key) => ENTERPRISE_FIELD_LABELS[key] || key)
      .join('、');
    const lines = ['原因：' + (record.rejectedReason || '资料未通过审核')];
    if (failed) lines.push('未通过字段：' + failed);
    if (record.reviewer) lines.push('审核人 ' + record.reviewer + ' · ' + (record.reviewAt || ''));
    return {
      tone: state === 'rejected' ? 'error' : 'warning',
      title: state === 'rejected' ? '审核未通过' : '部分字段已通过',
      lines,
    };
  }
  if (state === 'readonly') {
    return {
      tone: 'info',
      title: '仅企业管理员可编辑',
      lines: ['你当前是普通成员，可查看企业资料；修改请联系企业管理员'],
    };
  }
  void lookups;
  return null;
}

export function validateEnterprise(form: EnterpriseForm): FieldError[] {
  const errors: FieldError[] = [];
  if (!form.shortName.trim()) {
    errors.push({ field: 'shortName', message: '请填写企业简称' });
  } else if (countChars(form.shortName) > SHORT_NAME_MAX) {
    errors.push({ field: 'shortName', message: '企业简称不超过 ' + SHORT_NAME_MAX + ' 个字符' });
  }
  const introCount = countChars(form.intro);
  if (introCount > INTRO_MAX) {
    errors.push({ field: 'intro', message: '企业简介不超过 ' + INTRO_MAX + ' 字，当前 ' + introCount + ' 字' });
  }
  if (!form.industryTags || form.industryTags.length === 0) {
    errors.push({ field: 'industryTags', message: '请至少选择 1 个行业标签' });
  } else if (form.industryTags.length > INDUSTRY_TAG_MAX) {
    errors.push({ field: 'industryTags', message: '行业标签最多 ' + INDUSTRY_TAG_MAX + ' 个' });
  }
  if (form.resourceTags && form.resourceTags.length > RESOURCE_TAG_MAX) {
    errors.push({ field: 'resourceTags', message: '可提供资源最多 ' + RESOURCE_TAG_MAX + ' 个' });
  }
  if (form.demandTags && form.demandTags.length > DEMAND_TAG_MAX) {
    errors.push({ field: 'demandTags', message: '需求标签最多 ' + DEMAND_TAG_MAX + ' 个' });
  }
  if (!form.staffScale) {
    errors.push({ field: 'staffScale', message: '请选择人员规模' });
  }
  if (!form.streetCode) {
    errors.push({ field: 'streetCode', message: '请选择所在街道' });
  }
  return errors;
}
