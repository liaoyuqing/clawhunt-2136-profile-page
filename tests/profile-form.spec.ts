import { describe, expect, it } from 'vitest';
import { BIO_MAX, countChars, isProfileDirty, validateProfile } from '../miniprogram/core/profile';
import type { ProfileForm } from '../miniprogram/core/types';

const base: ProfileForm = {
  avatar: '',
  nickname: '张示例',
  jobTitle: '招商经理',
  bio: '负责会员空间招商。',
};

describe('个人资料表单校验', () => {
  it('按码点计数：emoji 只算 1 个字', () => {
    expect(countChars('ab')).toBe(2);
    expect(countChars('会员🙂')).toBe(3);
  });

  it('恰好 200 字通过，201 字报错且提示当前字数', () => {
    const ok = validateProfile({ ...base, bio: '字'.repeat(BIO_MAX) });
    expect(ok).toHaveLength(0);
    const over = validateProfile({ ...base, bio: '字'.repeat(BIO_MAX + 1) });
    expect(over).toHaveLength(1);
    expect(over[0].field).toBe('bio');
    expect(over[0].message).toContain('201');
  });

  it('昵称为空报错，超过 20 字报错', () => {
    expect(validateProfile({ ...base, nickname: '   ' })[0].message).toBe('请填写昵称');
    const long = validateProfile({ ...base, nickname: '名'.repeat(21) });
    expect(long[0].field).toBe('nickname');
  });

  it('职务超过 20 字报错', () => {
    const errors = validateProfile({ ...base, jobTitle: '职'.repeat(21) });
    expect(errors).toHaveLength(1);
    expect(errors[0].field).toBe('jobTitle');
  });

  it('保存成功后以当前值为基线，重复保存不变脏', () => {
    expect(isProfileDirty(base, { ...base })).toBe(false);
    expect(isProfileDirty(base, { ...base, bio: base.bio + '！' })).toBe(true);
    expect(isProfileDirty(base, { ...base, avatar: 'wxfile://tmp/a.jpg' })).toBe(true);
  });
});
