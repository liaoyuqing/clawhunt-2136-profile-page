import { describe, expect, it } from 'vitest';
import { DEMAND_TAG_MAX, INDUSTRY_TAG_MAX, RESOURCE_TAG_MAX, toggleTag } from '../miniprogram/core/enterprise';

function fill(count: number): string[] {
  return Array.from({ length: count }, (_, index) => 'tag-' + index);
}

describe('AC4 标签上限', () => {
  it('行业标签上限为 5，可选满 5 个', () => {
    expect(INDUSTRY_TAG_MAX).toBe(5);
    let list: string[] = [];
    for (let index = 0; index < 5; index += 1) {
      const result = toggleTag(list, 'tag-' + index, INDUSTRY_TAG_MAX, '行业标签');
      expect(result.limitReached).toBe(false);
      expect(result.hint).toBe('');
      list = result.list;
    }
    expect(list).toHaveLength(5);
  });

  it('第 6 个不写入、返回上限提示', () => {
    const result = toggleTag(fill(5), 'tag-5', INDUSTRY_TAG_MAX, '行业标签');
    expect(result.list).toHaveLength(5);
    expect(result.list).not.toContain('tag-5');
    expect(result.limitReached).toBe(true);
    expect(result.hint).toBe('行业标签最多选择 5 个，已达上限');
  });

  it('已选中的标签再点一次是取消，不会误判上限', () => {
    const result = toggleTag(fill(5), 'tag-2', INDUSTRY_TAG_MAX, '行业标签');
    expect(result.removed).toBe(true);
    expect(result.list).toHaveLength(4);
    expect(result.limitReached).toBe(false);
  });

  it('可提供资源上限 8，第 9 个被拒', () => {
    const allowed = toggleTag(fill(7), 'extra', RESOURCE_TAG_MAX, '可提供资源');
    expect(allowed.list).toHaveLength(8);
    const denied = toggleTag(allowed.list, 'extra-2', RESOURCE_TAG_MAX, '可提供资源');
    expect(denied.limitReached).toBe(true);
    expect(denied.hint).toContain('8');
  });

  it('需求标签上限 8，第 9 个被拒', () => {
    const denied = toggleTag(fill(8), 'extra', DEMAND_TAG_MAX, '需求标签');
    expect(denied.limitReached).toBe(true);
    expect(denied.list).toHaveLength(8);
  });

  it('上限拒绝不修改原数组（纯函数）', () => {
    const source = fill(5);
    toggleTag(source, 'tag-9', INDUSTRY_TAG_MAX, '行业标签');
    expect(source).toHaveLength(5);
  });
});
