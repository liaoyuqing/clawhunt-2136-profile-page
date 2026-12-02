import { beforeEach, describe, expect, it } from 'vitest';
import { loadEnterpriseMock, loadStreetsMock, patchMeMock, resetMockStore, revokeEnterpriseMock, submitEnterpriseMock } from '../miniprogram/core/mock-api';
import { MOCK_ENTERPRISE, MOCK_PROFILE, scenarioForm, scenarioRecord } from '../miniprogram/core/mock-data';

describe('mock 接口行为', () => {
  beforeEach(() => {
    resetMockStore();
  });

  it('合法资料保存成功', () => {
    expect(patchMeMock({ ...MOCK_PROFILE })).toEqual({ ok: true });
  });

  it('简介含邮箱返回 CONTACT_NOT_ALLOWED 并点名 bio', () => {
    const result = patchMeMock({ ...MOCK_PROFILE, bio: '联系 demo@example.com' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('CONTACT_NOT_ALLOWED');
      expect(result.error.fields).toEqual(['bio']);
    }
  });

  it('含敏感表述返回 CONTENT_RISKY 并点名 bio', () => {
    const result = patchMeMock({ ...MOCK_PROFILE, bio: '可提供返点' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('CONTENT_RISKY');
      expect(result.error.fields).toEqual(['bio']);
    }
  });

  it('超长简介在客户端前置校验阶段就被拦下', () => {
    const result = patchMeMock({ ...MOCK_PROFILE, bio: '字'.repeat(201) });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe('VALIDATION_FAILED');
  });

  it('提交后记录为待确认，快照是提交前的值', () => {
    const result = submitEnterpriseMock({ ...MOCK_ENTERPRISE, shortName: '新简称' }, '2026-12-02 22:10');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.record.status).toBe('pending');
      expect(result.record.submittedAt).toBe('2026-12-02 22:10');
      expect(result.record.snapshot?.shortName).toBe(MOCK_ENTERPRISE.shortName);
    }
  });

  it('校验失败的提交不会产生待确认记录', () => {
    const result = submitEnterpriseMock({ ...MOCK_ENTERPRISE, shortName: '' }, '2026-12-02 22:10');
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.fields).toEqual(['shortName']);
  });

  it('撤回后回到草稿状态', () => {
    submitEnterpriseMock(MOCK_ENTERPRISE, '2026-12-02 22:10');
    const record = revokeEnterpriseMock();
    expect(record.status).toBe('draft');
  });

  it('街道接口返回 5 个选项，均含 code 与名称', () => {
    const streets = loadStreetsMock();
    expect(streets).toHaveLength(5);
    expect(streets.every((item) => /^ST_\d{3}$/.test(item.value) && item.label.length > 0)).toBe(true);
  });

  it('场景数据与状态记录配对', () => {
    expect(scenarioRecord('pending').snapshot?.shortName).toBe('青禾智造');
    expect(scenarioForm('pending').shortName).toBe('青禾智造科技');
    const bundle = loadEnterpriseMock('admin', 'pending');
    expect(bundle.record.status).toBe('pending');
    expect(bundle.form.industryTags).toHaveLength(3);
  });
});
