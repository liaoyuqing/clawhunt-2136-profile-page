import type { ApiErrorPayload, FieldError, ProfileForm } from './types';

export const BIO_MAX = 200;
export const NICKNAME_MAX = 20;
export const JOB_TITLE_MAX = 20;

export const PROFILE_FIELD_LABELS: Record<string, string> = {
  avatar: '头像',
  nickname: '昵称',
  jobTitle: '职务',
  bio: '个人简介',
};

/** Character count by code point, so an emoji still counts as one character. */
export function countChars(input: string): number {
  return Array.from(input || '').length;
}

const PHONE_RE = /(?:\+?86[-\s]?)?1[3-9]\d{9}/;
const LANDLINE_RE = /\d{3,4}-\d{7,8}/;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
const WECHAT_RE = /(?:微信|wechat|weixin|vx|wx)[号:：\s]*[A-Za-z][-_A-Za-z0-9]{5,19}/i;

/** Contact detection mirrored on the client so a rejected field can be located precisely. */
export function detectContact(text: string): 'phone' | 'email' | 'wechat' | null {
  if (!text) return null;
  if (EMAIL_RE.test(text)) return 'email';
  if (WECHAT_RE.test(text)) return 'wechat';
  if (PHONE_RE.test(text) || LANDLINE_RE.test(text)) return 'phone';
  return null;
}

/** Content review mirror: the mock backend rejects these the same way the real one does. */
export const RISKY_WORDS = ['返点', '内幕', '私下交易', '代开发票', '刷单'];

export function detectRisky(text: string): string | null {
  if (!text) return null;
  for (const word of RISKY_WORDS) {
    if (text.includes(word)) return word;
  }
  return null;
}

export const PROFILE_ERROR_TEXT: Record<string, string> = {
  CONTACT_NOT_ALLOWED: '该字段不允许填写手机号、邮箱或微信号',
  CONTENT_RISKY: '内容包含不适合公开展示的表述，请调整后重试',
  PROFILE_LOCKED: '资料正在审核中，暂时无法修改',
};

/** Field order used when the server omits `fields` and the client has to locate the blame. */
const PROFILE_FIELD_ORDER = ['nickname', 'jobTitle', 'bio'];

export function validateProfile(form: ProfileForm): FieldError[] {
  const errors: FieldError[] = [];
  if (!form.nickname.trim()) {
    errors.push({ field: 'nickname', message: '请填写昵称' });
  } else if (countChars(form.nickname) > NICKNAME_MAX) {
    errors.push({ field: 'nickname', message: '昵称不超过 ' + NICKNAME_MAX + ' 个字符' });
  }
  if (countChars(form.jobTitle) > JOB_TITLE_MAX) {
    errors.push({ field: 'jobTitle', message: '职务不超过 ' + JOB_TITLE_MAX + ' 个字符' });
  }
  const bioCount = countChars(form.bio);
  if (bioCount > BIO_MAX) {
    errors.push({ field: 'bio', message: '个人简介不超过 ' + BIO_MAX + ' 字，当前 ' + bioCount + ' 字' });
  }
  return errors;
}

/**
 * Turn a server error envelope into field-scoped errors.
 * The rule that matters for AC2: the message always lands under the offending field,
 * even when the backend only returns a code (no `fields` array).
 */
export function resolveFieldErrors(
  payload: ApiErrorPayload,
  form: ProfileForm,
): { errors: FieldError[]; globalMessage: string } {
  const message = PROFILE_ERROR_TEXT[payload.code] || payload.message || '保存失败，请稍后重试';
  const declared = (payload.fields || []).filter((key) => Object.prototype.hasOwnProperty.call(form, key));
  if (declared.length > 0) {
    return { errors: declared.map((field) => ({ field, message })), globalMessage: '' };
  }
  const inferred = inferField(payload.code, form);
  if (inferred) {
    return { errors: [{ field: inferred, message }], globalMessage: '' };
  }
  return { errors: [], globalMessage: message };
}

function inferField(code: string, form: ProfileForm): string | null {
  for (const field of PROFILE_FIELD_ORDER) {
    const value = String(form[field as keyof ProfileForm] || '');
    if (code === 'CONTACT_NOT_ALLOWED' && detectContact(value)) return field;
    if (code === 'CONTENT_RISKY' && detectRisky(value)) return field;
  }
  return null;
}

export function errorsToMap(errors: FieldError[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const item of errors) {
    if (!map[item.field]) map[item.field] = item.message;
  }
  return map;
}

export function isProfileDirty(initial: ProfileForm, current: ProfileForm): boolean {
  return (
    initial.avatar !== current.avatar ||
    initial.nickname !== current.nickname ||
    initial.jobTitle !== current.jobTitle ||
    initial.bio !== current.bio
  );
}
