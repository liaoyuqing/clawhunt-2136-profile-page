import { describe, expect, it } from 'vitest';
import { transportFor } from '../miniprogram/core/http-method';

describe('请求方法与 PATCH 隧道', () => {
  it('PATCH 走 POST + 覆盖头', () => {
    const plan = transportFor('PATCH');
    expect(plan.method).toBe('POST');
    expect(plan.headers['X-HTTP-Method-Override']).toBe('PATCH');
    expect(plan.headers['content-type']).toBe('application/json');
  });

  it('GET/POST/DELETE 原样透传，不带覆盖头', () => {
    for (const method of ['GET', 'POST', 'DELETE'] as const) {
      const plan = transportFor(method);
      expect(plan.method).toBe(method);
      expect(plan.headers['X-HTTP-Method-Override']).toBeUndefined();
    }
  });
});
