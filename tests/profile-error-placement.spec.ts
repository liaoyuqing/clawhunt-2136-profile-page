import { describe, expect, it } from 'vitest';
import { PROFILE_ERROR_TEXT, resolveFieldErrors } from '../miniprogram/core/profile';
import type { ProfileForm } from '../miniprogram/core/types';

const form: ProfileForm = {
  avatar: '',
  nickname: '张示例',
  jobTitle: '招商经理',
  bio: '合作请发邮件 demo@example.com',
};

describe('AC2 服务端错误落到对应字段（CONTACT_NOT_ALLOWED / CONTENT_RISKY）', () => {
  it('服务端点名 bio 时，错误只挂在 bio', () => {
    const result = resolveFieldErrors({ code: 'CONTACT_NOT_ALLOWED', fields: ['bio'] }, form);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].field).toBe('bio');
    expect(result.errors[0].message).toBe(PROFILE_ERROR_TEXT.CONTACT_NOT_ALLOWED);
    expect(result.globalMessage).toBe('');
  });

  it('服务端只回 code 时，客户端按内容推断出 bio', () => {
    const result = resolveFieldErrors({ code: 'CONTACT_NOT_ALLOWED' }, form);
    expect(result.errors[0].field).toBe('bio');
  });

  it('联系方式出现在职务字段时，推断结果为 jobTitle', () => {
    const messy: ProfileForm = { ...form, jobTitle: '招商经理 微信: abc12345', bio: '正常简介' };
    const result = resolveFieldErrors({ code: 'CONTACT_NOT_ALLOWED' }, messy);
    expect(result.errors[0].field).toBe('jobTitle');
  });

  it('CONTENT_RISKY 定位到含敏感表述的字段', () => {
    const risky: ProfileForm = { ...form, bio: '可提供内部渠道与返点' };
    const result = resolveFieldErrors({ code: 'CONTENT_RISKY' }, risky);
    expect(result.errors[0].field).toBe('bio');
    expect(result.errors[0].message).toContain('不适合公开展示');
  });

  it('无法定位字段时降级为页面级提示，不误挂字段', () => {
    const result = resolveFieldErrors({ code: 'PROFILE_LOCKED' }, form);
    expect(result.errors).toHaveLength(0);
    expect(result.globalMessage).toBe(PROFILE_ERROR_TEXT.PROFILE_LOCKED);
  });

  it('未知错误码使用服务端 message', () => {
    const result = resolveFieldErrors({ code: 'SOMETHING_ELSE', message: '服务繁忙' }, form);
    expect(result.globalMessage).toBe('服务繁忙');
  });
});
