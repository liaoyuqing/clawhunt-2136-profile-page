import { describe, expect, it } from 'vitest';
import {
  buildNotice,
  canReedit,
  canRevoke,
  resolveEnterpriseView,
  showsDiff,
  validateEnterprise,
} from '../miniprogram/core/enterprise';
import { lookups } from '../miniprogram/core/lookups';
import { MOCK_ENTERPRISE, scenarioRecord } from '../miniprogram/core/mock-data';

describe('企业资料状态机与权限', () => {
  it('普通成员任何状态都是只读', () => {
    for (const scenario of ['editable', 'pending', 'rejected', 'partial'] as const) {
      expect(resolveEnterpriseView('staff', scenarioRecord(scenario))).toBe('readonly');
    }
  });

  it('管理员：草稿可编辑、待确认、已驳回、部分通过', () => {
    expect(resolveEnterpriseView('admin', scenarioRecord('editable'))).toBe('editable');
    expect(resolveEnterpriseView('admin', scenarioRecord('pending'))).toBe('pending');
    expect(resolveEnterpriseView('admin', scenarioRecord('rejected'))).toBe('rejected');
    expect(resolveEnterpriseView('admin', scenarioRecord('partial'))).toBe('partial');
  });

  it('只有待确认可撤回，只有驳回/部分通过可重新编辑', () => {
    expect(canRevoke('pending')).toBe(true);
    expect(canRevoke('editable')).toBe(false);
    expect(canReedit('rejected')).toBe(true);
    expect(canReedit('partial')).toBe(true);
    expect(canReedit('pending')).toBe(false);
    expect(showsDiff('pending')).toBe(true);
    expect(showsDiff('rejected')).toBe(false);
  });

  it('待确认提示条带提交时间与撤回说明', () => {
    const notice = buildNotice('pending', scenarioRecord('pending'), lookups);
    expect(notice).not.toBeNull();
    expect(notice?.tone).toBe('info');
    expect(notice?.title).toBe('已提交，等待企业员工确认');
    expect(notice?.lines[0]).toBe('提交时间 2026-12-02 21:40');
  });

  it('已驳回提示条带原因与未通过字段的中文名', () => {
    const notice = buildNotice('rejected', scenarioRecord('rejected'), lookups);
    expect(notice?.tone).toBe('error');
    expect(notice?.lines[0]).toContain('企业简介含未证实的资质表述');
    expect(notice?.lines[1]).toBe('未通过字段：企业简介、行业标签');
  });

  it('部分通过用 warning 色调', () => {
    const notice = buildNotice('partial', scenarioRecord('partial'), lookups);
    expect(notice?.tone).toBe('warning');
    expect(notice?.lines[1]).toBe('未通过字段：行业标签');
  });

  it('只读态提示仅管理员可编辑，编辑态没有提示条', () => {
    expect(buildNotice('readonly', scenarioRecord('editable'), lookups)?.title).toBe('仅企业管理员可编辑');
    expect(buildNotice('editable', scenarioRecord('editable'), lookups)).toBeNull();
  });
});

describe('企业资料提交前校验', () => {
  it('合法表单 0 条错误', () => {
    expect(validateEnterprise(MOCK_ENTERPRISE)).toHaveLength(0);
  });

  it('简称、简介、行业标签、街道逐项校验', () => {
    const errors = validateEnterprise({
      ...MOCK_ENTERPRISE,
      shortName: ' ',
      intro: '字'.repeat(501),
      industryTags: [],
      streetCode: '',
    });
    expect(errors.map((item) => item.field)).toEqual(['shortName', 'intro', 'industryTags', 'streetCode']);
  });

  it('行业标签超过 5 个与资源超过 8 个都能报错', () => {
    const errors = validateEnterprise({
      ...MOCK_ENTERPRISE,
      industryTags: ['a', 'b', 'c', 'd', 'e', 'f'],
      resourceTags: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    });
    expect(errors.map((item) => item.field)).toEqual(['industryTags', 'resourceTags']);
  });
});
