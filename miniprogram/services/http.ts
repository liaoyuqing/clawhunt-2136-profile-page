import { API_PREFIX, REQUEST_TIMEOUT } from '../config/env';
import { transportFor, type HttpMethod } from '../core/http-method';

export interface HttpResponse<T> {
  ok: boolean;
  status: number;
  data: T | null;
  error: { code: string; message: string; fields?: string[] } | null;
}

/**
 * Thin wx.request wrapper. Business rules live in core/, so pages never depend on transport details.
 * PATCH is tunnelled through POST with X-HTTP-Method-Override, see core/http-method.ts.
 */
export function request<T>(method: HttpMethod, path: string, data?: unknown): Promise<HttpResponse<T>> {
  const plan = transportFor(method);
  return new Promise((resolve) => {
    wx.request({
      url: API_PREFIX + path,
      method: plan.method,
      header: plan.headers,
      data: data as Record<string, unknown> | undefined,
      timeout: REQUEST_TIMEOUT,
      success(res) {
        const body = res.data as Record<string, unknown> | null;
        const status = res.statusCode;
        if (status >= 200 && status < 300) {
          resolve({ ok: true, status, data: body as T, error: null });
          return;
        }
        const error = (body || {}) as { code?: string; message?: string; fields?: string[] };
        resolve({
          ok: false,
          status,
          data: null,
          error: {
            code: error.code || 'HTTP_' + status,
            message: error.message || '请求失败',
            fields: error.fields,
          },
        });
      },
      fail(err) {
        resolve({ ok: false, status: 0, data: null, error: { code: 'NETWORK_ERROR', message: err.errMsg || '网络异常' } });
      },
    });
  });
}
