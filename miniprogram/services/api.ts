import type { EnterpriseForm, ProfileForm, ReviewRecord, TagOption, ApiErrorPayload } from '../core/types';
import { USE_MOCK } from '../config/env';
import { request } from './http';
import {
  loadEnterpriseMock,
  loadStreetsMock,
  patchMeMock,
  revokeEnterpriseMock,
  submitEnterpriseMock,
  type EnterpriseBundle,
} from '../core/mock-api';
import type { EnterpriseScenario } from '../core/mock-data';

export type { EnterpriseBundle };

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: ApiErrorPayload };

/** PATCH /api/mini/me */
export async function saveProfile(form: ProfileForm): Promise<ApiResult<null>> {
  await delay(320);
  if (USE_MOCK) {
    const result = patchMeMock(form);
    return result.ok ? { ok: true, data: null } : { ok: false, error: result.error };
  }
  const response = await request<null>('PATCH', '/api/mini/me', form);
  return response.ok ? { ok: true, data: null } : { ok: false, error: response.error as ApiErrorPayload };
}

export async function loadEnterprise(role: 'admin' | 'staff', scenario: EnterpriseScenario): Promise<EnterpriseBundle> {
  await delay(200);
  if (USE_MOCK) return loadEnterpriseMock(role, scenario);
  const response = await request<EnterpriseBundle>('GET', '/api/mini/me/enterprise');
  return (response.data as EnterpriseBundle) || loadEnterpriseMock(role, scenario);
}

/** POST /api/mini/enterprise/submissions */
export async function submitEnterprise(form: EnterpriseForm, now: string): Promise<ApiResult<ReviewRecord>> {
  await delay(360);
  if (USE_MOCK) {
    const result = submitEnterpriseMock(form, now);
    return result.ok ? { ok: true, data: result.record } : { ok: false, error: result.error };
  }
  const response = await request<ReviewRecord>('POST', '/api/mini/enterprise/submissions', form);
  return response.ok ? { ok: true, data: response.data as ReviewRecord } : { ok: false, error: response.error as ApiErrorPayload };
}

/** POST /api/mini/enterprise/submissions/{id}/revoke */
export async function revokeEnterprise(): Promise<ApiResult<ReviewRecord>> {
  await delay(240);
  if (USE_MOCK) return { ok: true, data: revokeEnterpriseMock() };
  const response = await request<ReviewRecord>('POST', '/api/mini/enterprise/submissions/current/revoke');
  return response.ok ? { ok: true, data: response.data as ReviewRecord } : { ok: false, error: response.error as ApiErrorPayload };
}

/** GET /api/mini/map/streets */
export async function loadStreets(): Promise<TagOption[]> {
  if (USE_MOCK) return loadStreetsMock();
  const response = await request<TagOption[]>('GET', '/api/mini/map/streets');
  return (response.data as TagOption[]) || [];
}

/** POST /api/mini/uploads (1:1 cropped avatar) */
export async function uploadAvatar(tempFilePath: string): Promise<ApiResult<{ url: string }>> {
  await delay(260);
  if (USE_MOCK) return { ok: true, data: { url: tempFilePath } };
  const response = await request<{ url: string }>('POST', '/api/mini/uploads', { path: tempFilePath });
  return response.ok ? { ok: true, data: response.data as { url: string } } : { ok: false, error: response.error as ApiErrorPayload };
}
