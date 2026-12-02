import { BIO_MAX, countChars, errorsToMap, isProfileDirty, resolveFieldErrors, validateProfile } from '../../core/profile';
import type { FieldError, ProfileForm } from '../../core/types';
import { mockProfile } from '../../core/mock-api';
import { clearDirty, persistDirty, readDirty, requestLeave, syncNativeUnloadGuard } from '../../utils/leave-guard';
import { saveProfile, uploadAvatar } from '../../services/api';
import { chooseSquareAvatar } from '../../utils/media';

type ProfileCase = 'default' | 'contact' | 'risky' | 'dirty' | 'long';

const CONTACT_CASE_BIO = '合作请发邮件 demo@example.com，或到 3 号楼 201 找我。';
const RISKY_CASE_BIO = '可提供内部渠道与返点，欢迎私聊。';

function initialCase(query: Record<string, string | undefined>): ProfileCase {
  const value = String(query.case || 'default');
  if (value === 'contact' || value === 'risky' || value === 'dirty' || value === 'long') return value;
  return 'default';
}

const PAGE_KEY = 'member/profile';

Page({
  data: {
    form: mockProfile(),
    initial: mockProfile(),
    bioCount: 0,
    bioMax: BIO_MAX,
    errors: {} as Record<string, string>,
    dirty: false,
    saving: false,
    serverMessage: '',
    avatarNote: '',
    draftRestored: false,
  },

  onLoad(query: Record<string, string | undefined>) {
    const scenario = initialCase(query);
    let form: ProfileForm = mockProfile();
    if (scenario === 'contact') form = { ...form, bio: CONTACT_CASE_BIO };
    if (scenario === 'risky') form = { ...form, bio: RISKY_CASE_BIO };
    if (scenario === 'long') form = { ...form, bio: '长'.repeat(BIO_MAX + 12) };
    this.setData({
      form,
      initial: { ...form },
      bioCount: countChars(form.bio),
      dirty: false,
      errors: {},
      serverMessage: '',
    });
    if (scenario === 'dirty') {
      this.applyField('bio', form.bio + ' 同时负责会员活动策划。');
    }
    this.restoreDraftMarker();
    wx.setNavigationBarTitle({ title: '个人资料' });
  },

  /** onHide/onUnload 落盘的脏标记：上次被系统手势打断时，这里补一句提示。 */
  restoreDraftMarker() {
    if (!readDirty(PAGE_KEY)) return;
    clearDirty(PAGE_KEY);
    this.setData({ draftRestored: true });
    wx.showToast({ title: '上次离开时有未保存的修改', icon: 'none' });
  },

  applyField(field: keyof ProfileForm, value: string) {
    const form = { ...this.data.form, [field]: value };
    const dirty = isProfileDirty(this.data.initial, form);
    const errors = { ...this.data.errors };
    delete errors[field];
    this.setData({ form, dirty, errors, bioCount: countChars(form.bio), serverMessage: '' });
    persistDirty(PAGE_KEY, dirty);
    syncNativeUnloadGuard(dirty);
  },

  onNicknameInput(event: WechatMiniprogram.Input) {
    this.applyField('nickname', event.detail.value);
  },

  onJobTitleInput(event: WechatMiniprogram.Input) {
    this.applyField('jobTitle', event.detail.value);
  },

  onBioInput(event: WechatMiniprogram.TextareaInput) {
    this.applyField('bio', event.detail.value);
  },

  async onChooseAvatar() {
    try {
      const picked = await chooseSquareAvatar();
      const uploaded = await uploadAvatar(picked.path);
      if (!uploaded.ok) {
        this.setData({ 'errors.avatar': uploaded.error.message || '头像上传失败' });
        return;
      }
      this.applyField('avatar', uploaded.data.url);
      this.setData({ avatarNote: picked.cropped ? '已按 1:1 裁剪并上传' : '已上传（当前环境不支持离屏裁剪）' });
    } catch (error) {
      const message = error instanceof Error ? error.message : '选择图片失败';
      if (message.indexOf('cancel') < 0) {
        wx.showToast({ title: message, icon: 'none' });
      }
    }
  },

  async onSave() {
    if (this.data.saving) return;
    const clientErrors: FieldError[] = validateProfile(this.data.form);
    if (clientErrors.length > 0) {
      this.setData({ errors: errorsToMap(clientErrors), serverMessage: '' });
      wx.showToast({ title: '请先修正表单', icon: 'none' });
      return;
    }
    this.setData({ saving: true, serverMessage: '' });
    const result = await saveProfile(this.data.form);
    if (result.ok) {
      this.setData({ saving: false, initial: { ...this.data.form }, dirty: false, errors: {} });
      clearDirty(PAGE_KEY);
      syncNativeUnloadGuard(false);
      wx.showToast({ title: '已保存', icon: 'success' });
      return;
    }
    const mapped = resolveFieldErrors(result.error, this.data.form);
    this.setData({
      saving: false,
      errors: errorsToMap(mapped.errors),
      serverMessage: mapped.globalMessage,
    });
    wx.showToast({ title: '保存失败，请检查提示字段', icon: 'none' });
  },

  onBack() {
    requestLeave(PAGE_KEY, this.data.dirty, () => this.leave());
  },

  /** 兜底：页面被隐藏/销毁时把脏标记落盘（不写表单内容）。 */
  onHide() {
    persistDirty(PAGE_KEY, this.data.dirty);
  },

  onUnload() {
    persistDirty(PAGE_KEY, this.data.dirty);
    syncNativeUnloadGuard(false);
  },

  leave() {
    clearDirty(PAGE_KEY);
    syncNativeUnloadGuard(false);
    wx.navigateBack({
      delta: 1,
      fail: () => {
        wx.reLaunch({ url: '/pages/home/index' });
      },
    });
  },
});
