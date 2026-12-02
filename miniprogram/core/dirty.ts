import type { EnterpriseForm } from './types';

/** Deterministic serialisation (object keys sorted) so dirtiness never depends on key order. */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return '[' + value.map((item) => stableStringify(item)).join(',') + ']';
  }
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record).sort();
    return '{' + keys.map((key) => JSON.stringify(key) + ':' + stableStringify(record[key])).join(',') + '}';
  }
  return JSON.stringify(value) ?? 'null';
}

export function isFormDirty(initial: EnterpriseForm, current: EnterpriseForm): boolean {
  return stableStringify(initial) !== stableStringify(current);
}

export type BackDecision = 'leave' | 'ask' | 'stay';

/**
 * Single decision point for the back button.
 * dirty + not confirmed -> ask; dirty + confirmed -> leave; clean -> leave.
 */
export function decideBack(dirty: boolean, confirmed: boolean): BackDecision {
  if (!dirty) return 'leave';
  return confirmed ? 'leave' : 'ask';
}

export interface LeaveConfirmCopy {
  title: string;
  content: string;
  confirmText: string;
  cancelText: string;
}

export const LEAVE_CONFIRM_COPY: LeaveConfirmCopy = {
  title: '离开页面？',
  content: '当前有未保存的修改，离开后修改将丢失。',
  confirmText: '放弃修改',
  cancelText: '继续编辑',
};
/** 返回拦截的完整计划，供页面与单测共用同一套判定。 */
export interface LeavePlan {
  /** 需要弹确认框（脏且未确认）。 */
  ask: boolean;
  /** 可以直接离开。 */
  leave: boolean;
  /** 是否应把脏标记落盘兜底（脏就需要，离开确认后由调用方清除）。 */
  persistDirty: boolean;
  /** 是否需要同时打开原生返回兜底（仅脏且当前基础库支持时）。 */
  nativeGuard: boolean;
}

/**
 * 三路返回拦截的统一判定：
 * 1) 页面顶部返回按钮 → ask/leave；
 * 2) onHide/onUnload → persistDirty，把脏标记落盘；
 * 3) wx.enableAlertBeforeUnload 仅作可选增强，由 nativeGuard 决定是否调用。
 */
export function planLeave(input: { dirty: boolean; userConfirmed: boolean; nativeGuardSupported: boolean }): LeavePlan {
  const dirty = !!input.dirty;
  const leave = decideBack(dirty, !!input.userConfirmed) === 'leave';
  return {
    ask: dirty && !leave,
    leave,
    persistDirty: dirty,
    nativeGuard: dirty && !!input.nativeGuardSupported,
  };
}

export const DIRTY_STORAGE_PREFIX = 'unsaved-draft:';

export function dirtyStorageKey(page: string): string {
  return DIRTY_STORAGE_PREFIX + page;
}

/** 只落盘一个标记位，绝不把表单内容写进 storage。 */
export function dirtySnapshot(dirty: boolean): string {
  return dirty ? '1' : '';
}

export function isDirtySnapshot(raw: unknown): boolean {
  return raw === '1' || raw === 1 || raw === true;
}
