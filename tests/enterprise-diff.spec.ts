import { describe, expect, it } from 'vitest';
import { computeEnterpriseDiff } from '../miniprogram/core/enterprise';
import { lookups } from '../miniprogram/core/lookups';
import { MOCK_ENTERPRISE, PENDING_FORM } from '../miniprogram/core/mock-data';

describe('待员工确认的前后对比', () => {
  it('绕开未变化字段，只有 4 项变更', () => {
    const rows = computeEnterpriseDiff(MOCK_ENTERPRISE, PENDING_FORM, lookups);
    expect(rows.map((row) => row.key)).toEqual(['shortName', 'intro', 'industryTags', 'staffScale']);
  });

  it('每条都有中文标签与前后文本', () => {
    const rows = computeEnterpriseDiff(MOCK_ENTERPRISE, PENDING_FORM, lookups);
    const shortName = rows[0];
    expect(shortName.label).toBe('企业简称');
    expect(shortName.beforeText).toBe('青禾智造');
    expect(shortName.afterText).toBe('青禾智造科技');
    const industry = rows[2];
    expect(industry.beforeText).toBe('智能制造、工业设计');
    expect(industry.afterText).toBe('智能制造、工业设计、供应链服务');
    const scale = rows[3];
    expect(scale.beforeText).toBe('51-100 人');
    expect(scale.afterText).toBe('101-300 人');
  });

  it('没有任何修改时返回空数组', () => {
    expect(computeEnterpriseDiff(MOCK_ENTERPRISE, { ...MOCK_ENTERPRISE }, lookups)).toHaveLength(0);
  });

  it('标签顺序变化也算变更（不做集合化比较）', () => {
    const reordered = {
      ...MOCK_ENTERPRISE,
      industryTags: ['industrial-design', 'manufacturing'],
    };
    const rows = computeEnterpriseDiff(MOCK_ENTERPRISE, reordered, lookups);
    expect(rows).toHaveLength(1);
    expect(rows[0].key).toBe('industryTags');
  });

  it('街道与 Logo 变化被记录', () => {
    const rows = computeEnterpriseDiff(
      MOCK_ENTERPRISE,
      { ...MOCK_ENTERPRISE, streetCode: 'ST_104', logo: 'wxfile://tmp/logo.png' },
      lookups,
    );
    expect(rows.map((row) => row.key)).toEqual(['logo', 'streetCode']);
    expect(rows[0].afterText).toBe('已更新 Logo');
    expect(rows[1].afterText).toBe('湖畔街道');
  });
});
