import {
  LEAVE_CONFIRM_COPY,
  dirtySnapshot,
  dirtyStorageKey,
  isDirtySnapshot,
  planLeave,
} from '../core/dirty';

/**
 * wx.enableAlertBeforeUnload / wx.disableAlertBeforeUnload 自基础库 2.12.0 起提供。
 * 3.x 文档已标记不再维护、不同客户端的行为也不一致（滑动返回可能根本不触发），
 * 因此这里只把它当「可选增强」，真正兜底的是：
 *   1) 页面顶部返回按钮的显式拦截（wx.showModal 确认）；
 *   2) onHide / onUnload 把脏标记落盘，下次进入可提示「上次离开时有未保存的修改」。
 */
export const NATIVE_UNLOAD_GUARD_MIN_LIB = '2.12.0';

export function nativeUnloadGuardSupported(): boolean {
  if (typeof wx === 'undefined') return false;
  const api = wx as unknown as Record<string, unknown>;
  return typeof api.enableAlertBeforeUnload === 'function';
}

/** 开启/关闭原生返回兜底；不支持或调用抛错时静默降级，不阻断主链路。 */
export function syncNativeUnloadGuard(dirty: boolean, copy = LEAVE_CONFIRM_COPY): boolean {
  if (!nativeUnloadGuardSupported()) return false;
  try {
    const api = wx as unknown as {
      enableAlertBeforeUnload?: (options: { message: string }) => void;
      disableAlertBeforeUnload?: () => void;
    };
    if (dirty) {
      if (api.enableAlertBeforeUnload) api.enableAlertBeforeUnload({ message: copy.content });
    } else if (api.disableAlertBeforeUnload) {
      api.disableAlertBeforeUnload();
    }
    return true;
  } catch (error) {
    return false;
  }
}

/** 兜底：把「有未保存修改」写成一个标记位（不写表单内容）。 */
export function persistDirty(page: string, dirty: boolean): void {
  try {
    wx.setStorageSync(dirtyStorageKey(page), dirtySnapshot(dirty));
  } catch (error) {
    // storage 写失败不影响页面主流程
  }
}

export function readDirty(page: string): boolean {
  try {
    return isDirtySnapshot(wx.getStorageSync(dirtyStorageKey(page)));
  } catch (error) {
    return false;
  }
}

export function clearDirty(page: string): void {
  try {
    wx.removeStorageSync(dirtyStorageKey(page));
  } catch (error) {
    // 忽略
  }
}

/**
 * 顶部返回按钮的统一入口：脏 → 弹确认框；干净或用户确认 → 清理兜底标记后执行 onLeave。
 */
export function requestLeave(page: string, dirty: boolean, onLeave: () => void): void {
  const plan = planLeave({ dirty, userConfirmed: false, nativeGuardSupported: nativeUnloadGuardSupported() });
  if (plan.ask === false) {
    clearDirty(page);
    onLeave();
    return;
  }
  wx.showModal({
    title: LEAVE_CONFIRM_COPY.title,
    content: LEAVE_CONFIRM_COPY.content,
    confirmText: LEAVE_CONFIRM_COPY.confirmText,
    cancelText: LEAVE_CONFIRM_COPY.cancelText,
    confirmColor: '#d54941',
    success: (res) => {
      if (res.confirm) {
        clearDirty(page);
        onLeave();
      }
    },
  });
}
