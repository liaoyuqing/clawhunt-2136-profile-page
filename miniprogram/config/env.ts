/**
 * Runtime configuration.
 * USE_MOCK stays true until the member-space gateway is connected; when it flips to false
 * the same call signatures go through services/http.ts (wx.request) unchanged.
 * The gateway prefix is injected by the deployment; no absolute host is hard coded here.
 */
export const USE_MOCK = true;
export const API_PREFIX = '';
export const REQUEST_TIMEOUT = 15000;
export const APP_NAME = '会员空间';
