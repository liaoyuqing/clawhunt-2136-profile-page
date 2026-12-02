import {
  DEMAND_TAG_MAX,
  INDUSTRY_TAG_MAX,
  INTRO_MAX,
  RESOURCE_TAG_MAX,
  buildNotice,
  canReedit,
  canRevoke,
  computeEnterpriseDiff,
  resolveEnterpriseView,
  showsDiff,
  tagLabelText,
  validateEnterprise,
} from '../../core/enterprise';
import { countChars, errorsToMap } from '../../core/profile';
import { lookups } from '../../core/lookups';
import {
  DEMAND_OPTIONS,
  INDUSTRY_OPTIONS,
  MOCK_ENTERPRISE,
  RESOURCE_OPTIONS,
  STAFF_SCALE_OPTIONS,
  type EnterpriseScenario,
} from '../../core/mock-data';
import { isFormDirty } from '../../core/dirty';
import { clearDirty, persistDirty, readDirty, requestLeave, syncNativeUnloadGuard } from '../../utils/leave-guard';
import { loadEnterprise, loadStreets, revokeEnterprise, submitEnterprise } from '../../services/api';
import type { EnterpriseForm, Notice, ReviewRecord, Role, TagOption, ViewState } from '../../core/types';

const SCALE_OPTIONS = STAFF_SCALE_OPTIONS;
const SCALE_LABELS = SCALE_OPTIONS.map((item) => item.label);

export function pad2(value: number): string {
  return value < 10 ? '0' + value : String(value);
}

export function nowText(date: Date = new Date()): string {
  return (
    date.getFullYear() +
    '-' +
    pad2(date.getMonth() + 1) +
    '-' +
    pad2(date.getDate()) +
    ' ' +
    pad2(date.getHours()) +
    ':' +
    pad2(date.getMinutes())
  );
}

function normalizeScenario(value: string | undefined): EnterpriseScenario {
  if (value === 'pending' || value === 'rejected' || value === 'partial') return value;
  return 'editable';
}

/**
 * Entry parameters are documented in README "状态入口".
 * `view` is the preferred single parameter (some launchers split on "&");
 * `scenario` + `role` stay supported for manual links.
 */
export function resolveQuery(query: Record<string, string | undefined>): { role: Role; scenario: EnterpriseScenario } {
  const view = String(query.view || '');
  if (view === 'readonly') return { role: 'staff', scenario: 'editable' };
  if (view === 'editable' || view === 'pending' || view === 'rejected' || view === 'partial') {
    return { role: 'admin', scenario: view };
  }
  const role: Role = query.role === 'staff' ? 'staff' : 'admin';
  return { role, scenario: normalizeScenario(query.scenario) };
}

function cloneForm(form: EnterpriseForm): EnterpriseForm {
  return {
    ...form,
    industryTags: [...form.industryTags],
    resourceTags: [...form.resourceTags],
    demandTags: [...form.demandTags],
  };
}

function indexOfValue(options: TagOption[], value: string): number {
  const index = options.findIndex((item) => item.value === value);
  return index < 0 ? 0 : index;
}

const PAGE_KEY = 'member/enterprise-edit';

function footerTip(view: ViewState, editing: boolean): string {
  if (editing) return '修改后点击「提交员工确认」再次送审';
  if (view === 'pending') return '资料已提交，等待企业员工确认后可撤回';
  if (view === 'readonly') return '普通成员仅可查看，修改请联系企业管理员';
  return '';
}

Page({
  data: {
    loading: true,
    role: 'admin' as Role,
    roleLabel: '企业管理员',
    view: 'editable' as ViewState,
    editing: false,
    identity: { fullName: '', creditCode: '', memberLevel: '', memberNo: '' },
    form: { ...MOCK_ENTERPRISE } as EnterpriseForm,
    initialForm: { ...MOCK_ENTERPRISE } as EnterpriseForm,
    record: { status: 'draft' } as ReviewRecord,
    notice: null as Notice | null,
    diff: [] as { key: string; label: string; beforeText: string; afterText: string }[],
    errors: {} as Record<string, string>,
    editable: true,
    canRevoke: false,
    canReedit: false,
    showDiff: false,
    footerTip: '',
    draftRestored: false,
    dirty: false,
    saving: false,
    introCount: 0,
    introMax: INTRO_MAX,
    industryMax: INDUSTRY_TAG_MAX,
    resourceMax: RESOURCE_TAG_MAX,
    demandMax: DEMAND_TAG_MAX,
    industryOptions: INDUSTRY_OPTIONS,
    resourceOptions: RESOURCE_OPTIONS,
    demandOptions: DEMAND_OPTIONS,
    scaleLabels: SCALE_LABELS,
    scaleIndex: 0,
    scaleLabel: '',
    streets: [] as TagOption[],
    streetLabels: [] as string[],
    streetIndex: 0,
    streetLabel: '',
    industryText: '',
    resourceText: '',
    demandText: '',
    logoText: '未设置',
  },

  async onLoad(query: Record<string, string | undefined>) {
    const resolved = resolveQuery(query);
    const role: Role = resolved.role;
    const scenario = resolved.scenario;
    const [bundle, streets] = await Promise.all([loadEnterprise(role, scenario), loadStreets()]);
    const form = cloneForm(bundle.form);
    if (query.preset === 'tag-limit' && role === 'admin') {
      form.industryTags = INDUSTRY_OPTIONS.slice(0, 5).map((item) => item.value);
    }
    const view = resolveEnterpriseView(role, bundle.record);
    this.setData({
      loading: false,
      role,
      roleLabel: role === 'admin' ? '企业管理员' : '普通成员',
      view,
      identity: bundle.identity,
      form,
      initialForm: cloneForm(form),
      record: bundle.record,
      streets,
      streetLabels: streets.map((item) => item.label),
      streetIndex: indexOfValue(streets, form.streetCode),
      scaleIndex: indexOfValue(SCALE_OPTIONS, form.staffScale),
    });
    this.refresh(bundle.record, view, false, form);
    if (readDirty(PAGE_KEY)) {
      clearDirty(PAGE_KEY);
      this.setData({ draftRestored: true });
      wx.showToast({ title: '上次离开时有未保存的修改', icon: 'none' });
    }
    wx.setNavigationBarTitle({ title: '企业资料' });
  },

  refresh(record: ReviewRecord, view: ViewState, editing: boolean, form: EnterpriseForm) {
    const effective = editing || view === 'editable';
    this.setData({
      view,
      record,
      editing,
      editable: effective,
      canRevoke: canRevoke(view),
      canReedit: canReedit(view),
      showDiff: showsDiff(view),
      notice: buildNotice(view, record, lookups),
      diff: record.snapshot ? computeEnterpriseDiff(record.snapshot, form, lookups) : [],
      introCount: countChars(form.intro),
      industryText: tagLabelText(form.industryTags, lookups),
      resourceText: tagLabelText(form.resourceTags, lookups),
      demandText: tagLabelText(form.demandTags, lookups),
      scaleLabel: lookups.scaleLabel(form.staffScale),
      streetLabel: lookups.streetLabel(form.streetCode),
      logoText: form.logo ? '已设置' : '未设置',
      footerTip: footerTip(view, editing),
      dirty: isFormDirty(this.data.initialForm, form),
    });
  },

  updateForm(patch: Partial<EnterpriseForm>) {
    const form = { ...this.data.form, ...patch };
    const dirty = isFormDirty(this.data.initialForm, form);
    this.setData({
      form,
      dirty,
      introCount: countChars(form.intro),
      scaleLabel: lookups.scaleLabel(form.staffScale),
      streetLabel: lookups.streetLabel(form.streetCode),
    });
    persistDirty(PAGE_KEY, dirty);
    syncNativeUnloadGuard(dirty);
  },

  onShortNameInput(event: WechatMiniprogram.Input) {
    this.updateForm({ shortName: event.detail.value });
  },

  onIntroInput(event: WechatMiniprogram.TextareaInput) {
    this.updateForm({ intro: event.detail.value });
  },

  onIndustryChange(event: WechatMiniprogram.CustomEvent<{ value: string[] }>) {
    const value = (event.detail && event.detail.value) || [];
    this.updateForm({ industryTags: value });
    if (this.data.errors.industryTags) {
      const errors = { ...this.data.errors };
      delete errors.industryTags;
      this.setData({ errors });
    }
  },

  onResourceChange(event: WechatMiniprogram.CustomEvent<{ value: string[] }>) {
    this.updateForm({ resourceTags: (event.detail && event.detail.value) || [] });
  },

  onDemandChange(event: WechatMiniprogram.CustomEvent<{ value: string[] }>) {
    this.updateForm({ demandTags: (event.detail && event.detail.value) || [] });
  },

  onTagLimit(event: WechatMiniprogram.CustomEvent<{ hint: string; label: string }>) {
    void event;
  },

  onScaleChange(event: WechatMiniprogram.PickerChange) {
    const index = Number(event.detail.value);
    const option = SCALE_OPTIONS[index] || SCALE_OPTIONS[0];
    this.updateForm({ staffScale: option.value });
    this.setData({ scaleIndex: index });
  },

  onStreetChange(event: WechatMiniprogram.PickerChange) {
    const index = Number(event.detail.value);
    const option = this.data.streets[index];
    this.updateForm({ streetCode: option ? option.value : '' });
    this.setData({ streetIndex: index });
  },

  async onChooseLogo() {
    if (!this.data.editable) return;
    try {
      const chosen = await new Promise<string>((resolve, reject) => {
        wx.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sizeType: ['compressed'],
          success(res) {
            const file = res.tempFiles && res.tempFiles[0];
            if (file) resolve(file.tempFilePath);
            else reject(new Error('未选择图片'));
          },
          fail(error) {
            reject(new Error(error.errMsg || '选择图片失败'));
          },
        });
      });
      this.updateForm({ logo: chosen });
    } catch (error) {
      const message = error instanceof Error ? error.message : '选择图片失败';
      if (message.indexOf('cancel') < 0) wx.showToast({ title: message, icon: 'none' });
    }
  },

  async onSubmit() {
    if (this.data.saving || !this.data.editable) return;
    const errors = validateEnterprise(this.data.form);
    if (errors.length > 0) {
      this.setData({ errors: errorsToMap(errors) });
      wx.showToast({ title: errors[0].message, icon: 'none' });
      return;
    }
    this.setData({ saving: true, errors: {} });
    const result = await submitEnterprise(this.data.form, nowText());
    if (!result.ok) {
      this.setData({ saving: false, errors: errorsToMap((result.error.fields || []).map((field) => ({ field, message: result.error.message || '提交失败' }))) });
      wx.showToast({ title: '提交失败，请检查提示字段', icon: 'none' });
      return;
    }
    const form = cloneForm(this.data.form);
    this.setData({ saving: false, form, initialForm: cloneForm(form), dirty: false });
    clearDirty(PAGE_KEY);
    syncNativeUnloadGuard(false);
    this.refresh(result.data, 'pending', false, form);
    wx.showToast({ title: '已提交，等待确认', icon: 'success' });
  },

  onRevoke() {
    wx.showModal({
      title: '撤回本次提交？',
      content: '撤回后资料回到可编辑状态，员工将看不到本次修改。',
      confirmText: '撤回',
      cancelText: '取消',
      success: async (res) => {
        if (!res.confirm) return;
        const result = await revokeEnterprise();
        if (!result.ok) {
          wx.showToast({ title: '撤回失败，请重试', icon: 'none' });
          return;
        }
        const form = cloneForm(this.data.form);
        this.setData({ initialForm: cloneForm(form), dirty: false });
        clearDirty(PAGE_KEY);
        syncNativeUnloadGuard(false);
        this.refresh(result.data, resolveEnterpriseView(this.data.role, result.data), false, form);
        wx.showToast({ title: '已撤回', icon: 'success' });
      },
    });
  },

  onReedit() {
    const form = cloneForm(this.data.form);
    this.setData({ initialForm: cloneForm(form), dirty: false });
    clearDirty(PAGE_KEY);
    syncNativeUnloadGuard(false);
    this.refresh(this.data.record, this.data.view, true, form);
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
