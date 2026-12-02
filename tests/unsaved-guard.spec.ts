import { describe, expect, it } from 'vitest';
import {
  DIRTY_STORAGE_PREFIX,
  LEAVE_CONFIRM_COPY,
  decideBack,
  dirtySnapshot,
  dirtyStorageKey,
  isDirtySnapshot,
  isFormDirty,
  planLeave,
  stableStringify,
} from '../miniprogram/core/dirty';
import { MOCK_ENTERPRISE } from '../miniprogram/core/mock-data';

describe('AC3 未保存修改返回确认', () => {
  it('无修改直接离开，不弹窗', () => {
    expect(decideBack(false, false)).toBe('leave');
  });

  it('有修改且未确认时要求弹窗', () => {
    expect(decideBack(true, false)).toBe('ask');
  });

  it('弹窗确认后离开，取消则留在页面', () => {
    expect(decideBack(true, true)).toBe('leave');
    expect(decideBack(true, false)).not.toBe('leave');
  });

  it('确认框文案固定，可被截图与测试同时校验', () => {
    expect(LEAVE_CONFIRM_COPY.title).toBe('离开页面？');
    expect(LEAVE_CONFIRM_COPY.confirmText).toBe('放弃修改');
    expect(LEAVE_CONFIRM_COPY.cancelText).toBe('继续编辑');
    expect(LEAVE_CONFIRM_COPY.content).toContain('未保存');
  });

  it('对象键顺序不影响脏检查', () => {
    const reordered = {
      streetCode: MOCK_ENTERPRISE.streetCode,
      shortName: MOCK_ENTERPRISE.shortName,
      logo: MOCK_ENTERPRISE.logo,
      intro: MOCK_ENTERPRISE.intro,
      industryTags: [...MOCK_ENTERPRISE.industryTags],
      resourceTags: [...MOCK_ENTERPRISE.resourceTags],
      demandTags: [...MOCK_ENTERPRISE.demandTags],
      staffScale: MOCK_ENTERPRISE.staffScale,
    };
    expect(stableStringify(reordered)).toBe(stableStringify(MOCK_ENTERPRISE));
    expect(isFormDirty(MOCK_ENTERPRISE, reordered)).toBe(false);
  });

  it('数组顺序变化会被判为有修改', () => {
    const changed = { ...MOCK_ENTERPRISE, industryTags: ['industrial-design', 'manufacturing'] };
    expect(isFormDirty(MOCK_ENTERPRISE, changed)).toBe(true);
  });

  it('新增一个标签即视为修改', () => {
    const changed = { ...MOCK_ENTERPRISE, resourceTags: [...MOCK_ENTERPRISE.resourceTags, 'legal'] };
    expect(isFormDirty(MOCK_ENTERPRISE, changed)).toBe(true);
  });
});
describe('AC3 三路返回拦截（按钮 / 落盘兜底 / 原生增强）', () => {
  it('dirty=true 且未确认：拦截并弹窗，同时落盘与开启原生增强', () => {
    const plan = planLeave({ dirty: true, userConfirmed: false, nativeGuardSupported: true });
    expect(plan.ask).toBe(true);
    expect(plan.leave).toBe(false);
    expect(plan.persistDirty).toBe(true);
    expect(plan.nativeGuard).toBe(true);
  });

  it('dirty=false：直接放行，不弹窗、不落盘、不开原生增强', () => {
    const plan = planLeave({ dirty: false, userConfirmed: false, nativeGuardSupported: true });
    expect(plan.ask).toBe(false);
    expect(plan.leave).toBe(true);
    expect(plan.persistDirty).toBe(false);
    expect(plan.nativeGuard).toBe(false);
  });

  it('dirty=true 且用户确认放弃：放行，不再弹窗', () => {
    const plan = planLeave({ dirty: true, userConfirmed: true, nativeGuardSupported: true });
    expect(plan.leave).toBe(true);
    expect(plan.ask).toBe(false);
  });

  it('基础库不支持原生返回兜底时只降级该项，按钮拦截仍生效', () => {
    const plan = planLeave({ dirty: true, userConfirmed: false, nativeGuardSupported: false });
    expect(plan.ask).toBe(true);
    expect(plan.nativeGuard).toBe(false);
  });

  it('脏标记只落盘一个标记位，不含表单内容', () => {
    expect(dirtySnapshot(true)).toBe('1');
    expect(dirtySnapshot(false)).toBe('');
    expect(isDirtySnapshot('1')).toBe(true);
    expect(isDirtySnapshot('')).toBe(false);
    expect(isDirtySnapshot(undefined)).toBe(false);
  });

  it('脏标记按页面分键存储，互不覆盖', () => {
    expect(dirtyStorageKey('member/profile')).toBe(DIRTY_STORAGE_PREFIX + 'member/profile');
    expect(dirtyStorageKey('member/profile')).not.toBe(dirtyStorageKey('member/enterprise-edit'));
  });
});
