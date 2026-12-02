export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface TransportPlan {
  method: 'GET' | 'POST' | 'DELETE';
  headers: Record<string, string>;
}

/**
 * wx.request only accepts OPTIONS/GET/HEAD/POST/PUT/DELETE/TRACE/CONNECT,
 * so the PATCH calls required by the profile contract travel as POST plus
 * X-HTTP-Method-Override: PATCH (a documented gateway convention).
 */
export function transportFor(method: HttpMethod): TransportPlan {
  if (method === 'PATCH') {
    return { method: 'POST', headers: { 'content-type': 'application/json', 'X-HTTP-Method-Override': 'PATCH' } };
  }
  return { method, headers: { 'content-type': 'application/json' } };
}
