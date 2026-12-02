import { toggleTag } from '../../core/enterprise';
import type { TagOption } from '../../core/types';

interface OptionView extends TagOption {
  checked: boolean;
}

Component({
  properties: {
    label: { type: String, value: '标签' },
    max: { type: Number, value: 5 },
    options: { type: Array, value: [] as TagOption[] },
    selected: { type: Array, value: [] as string[] },
    readonly: { type: Boolean, value: false },
    pickKey: { type: String, value: 'tags' },
  },

  data: {
    visible: false,
    hint: '',
    optionViews: [] as OptionView[],
    selectedViews: [] as TagOption[],
  },

  observers: {
    'options, selected': function (options: TagOption[], selected: string[]) {
      const chosen = selected || [];
      const views: OptionView[] = (options || []).map((option) => ({
        ...option,
        checked: chosen.indexOf(option.value) >= 0,
      }));
      const selectedViews = (options || []).filter((option) => chosen.indexOf(option.value) >= 0);
      this.setData({ optionViews: views, selectedViews });
    },
  },

  methods: {
    open() {
      if (this.properties.readonly) return;
      this.setData({ visible: true });
    },

    close() {
      this.setData({ visible: false });
    },

    onVisibleChange(event: WechatMiniprogram.CustomEvent<{ visible: boolean }>) {
      this.setData({ visible: Boolean(event.detail && event.detail.visible) });
    },

    onToggle(event: WechatMiniprogram.TouchEvent) {
      const value = String(event.currentTarget.dataset.value || '');
      const selected = (this.properties.selected || []) as string[];
      const result = toggleTag(selected, value, this.properties.max, this.properties.label);
      if (result.limitReached) {
        this.setData({ hint: result.hint });
        this.triggerEvent('limit', { hint: result.hint, label: this.properties.label, max: this.properties.max, value });
        wx.showToast({ title: result.hint, icon: 'none', duration: 2000 });
        return;
      }
      this.setData({ hint: '' });
      this.triggerEvent('change', { value: result.list });
    },

    onRemove(event: WechatMiniprogram.TouchEvent) {
      if (this.properties.readonly) return;
      const value = String(event.currentTarget.dataset.value || '');
      const selected = (this.properties.selected || []) as string[];
      this.setData({ hint: '' });
      this.triggerEvent('change', { value: selected.filter((item) => item !== value) });
    },
  },
});
