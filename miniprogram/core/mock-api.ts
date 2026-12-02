import type { ApiErrorPayload, EnterpriseForm, ProfileForm, ReviewRecord, TagOption } from './types';
import { detectContact, detectRisky, validateProfile } from './profile';
import { validateEnterprise } from './enterprise';
import {
  INDUSTRY_OPTIONS,
  MOCK_ENTERPRISE,
  MOCK_IDENTITY,
  MOCK_PROFILE,
  RESOURCE_OPTIONS,
  DEMAND_OPTIONS,
  STREET_OPTIONS,
  scenarioForm,
  scenarioRecord,
  type EnterpriseScenario,
} from './mock-data';

/**
 * In-memory mock of the member-space API. Swapped for real HTTP calls in services/api.ts
 * once the gateway is ready (see README section "接口对接点").
 */

export type SaveProfileResult = { ok: true } | { ok: false; error: ApiErrorPayload };
export type SubmitResult = { ok: true; record: ReviewRecord } | { ok: false; error: ApiErrorPayload };

export interface EnterpriseBundle {
  identity: typeof MOCK_IDENTITY;
  form: EnterpriseForm;
  record: ReviewRecord;
}

const store = {
  profile: { ...MOCK_PROFILE },
  enterprise: { ...MOCK_ENTERPRISE } as EnterpriseForm,
  record: { status: 'draft' } as ReviewRecord,
};

export function resetMockStore(): void {
  store.profile = { ...MOCK_PROFILE };
  store.enterprise = { ...MOCK_ENTERPRISE };
  store.record = { status: 'draft' };
}

export function mockProfile(): ProfileForm {
  return { ...store.profile };
}

/** PATCH /api/mini/me */
export function patchMeMock(form: ProfileForm): SaveProfileResult {
  const invalid = validateProfile(form);
  if (invalid.length > 0) {
    return { ok: false, error: { code: 'VALIDATION_FAILED', message: invalid[0].message, fields: [invalid[0].field] } };
  }
  const fields: (keyof ProfileForm)[] = ['nickname', 'jobTitle', 'bio'];
  for (const field of fields) {
    if (detectContact(String(form[field]))) {
      return {
        ok: false,
        error: { code: 'CONTACT_NOT_ALLOWED', message: '个人资料中不允许出现联系方式', fields: [field] },
      };
    }
  }
  for (const field of fields) {
    if (detectRisky(String(form[field]))) {
      return {
        ok: false,
        error: { code: 'CONTENT_RISKY', message: '内容包含不适合公开展示的表述', fields: [field] },
      };
    }
  }
  store.profile = { ...form };
  return { ok: true };
}

/** GET /api/mini/me/enterprise + the current confirmation record */
export function loadEnterpriseMock(role: 'admin' | 'staff', scenario: EnterpriseScenario): EnterpriseBundle {
  const record = scenarioRecord(scenario);
  const form = scenarioForm(scenario);
  store.enterprise = { ...form };
  store.record = record;
  void role;
  return { identity: { ...MOCK_IDENTITY }, form, record };
}

/** POST /api/mini/enterprise/submissions */
export function submitEnterpriseMock(form: EnterpriseForm, now: string): SubmitResult {
  const invalid = validateEnterprise(form);
  if (invalid.length > 0) {
    return {
      ok: false,
      error: {
        code: 'VALIDATION_FAILED',
        message: invalid.map((item) => item.message).join('；'),
        fields: invalid.map((item) => item.field),
      },
    };
  }
  const record: ReviewRecord = {
    status: 'pending',
    submittedAt: now,
    snapshot: { ...store.enterprise },
  };
  store.enterprise = { ...form };
  store.record = record;
  return { ok: true, record };
}

/** POST /api/mini/enterprise/submissions/{id}/revoke */
export function revokeEnterpriseMock(): ReviewRecord {
  const record: ReviewRecord = { status: 'draft', snapshot: { ...store.enterprise } };
  store.record = record;
  return record;
}

/** GET /api/mini/map/streets */
export function loadStreetsMock(): TagOption[] {
  return STREET_OPTIONS.map((item) => ({ ...item }));
}

export function tagOptions(group: 'industry' | 'resource' | 'demand'): TagOption[] {
  const source = group === 'industry' ? INDUSTRY_OPTIONS : group === 'resource' ? RESOURCE_OPTIONS : DEMAND_OPTIONS;
  return source.map((item) => ({ ...item }));
}
