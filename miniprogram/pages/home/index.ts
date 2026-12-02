interface Entry {
  key: string;
  title: string;
  desc: string;
  url: string;
}

const ENTRIES: Entry[] = [
  {
    key: 'profile',
    title: '个人资料（即时保存）',
    desc: '头像 1:1 裁剪、微信昵称、职务、简介 200 字',
    url: '/pkg-member/profile/index',
  },
  {
    key: 'enterprise-editable',
    title: '企业资料 · 管理员可编辑',
    desc: '标签上限、街道选择器、只读身份字段',
    url: '/pkg-member/enterprise-edit/index?view=editable',
  },
  {
    key: 'enterprise-pending',
    title: '企业资料 · 待员工确认（含前后对比）',
    desc: '提交时间提示条 + 字段前后对比 + 撤回',
    url: '/pkg-member/enterprise-edit/index?view=pending',
  },
  {
    key: 'enterprise-rejected',
    title: '企业资料 · 已驳回',
    desc: '提示条显示原因与未通过字段',
    url: '/pkg-member/enterprise-edit/index?view=rejected',
  },
  {
    key: 'enterprise-partial',
    title: '企业资料 · 部分通过',
    desc: '部分字段需修改',
    url: '/pkg-member/enterprise-edit/index?view=partial',
  },
  {
    key: 'enterprise-readonly',
    title: '企业资料 · 普通成员只读',
    desc: '无编辑入口，提示仅管理员可编辑',
    url: '/pkg-member/enterprise-edit/index?view=readonly',
  },
];

Page({
  data: { entries: ENTRIES },
  onOpen(e: WechatMiniprogram.TouchEvent) {
    const url = String(e.currentTarget.dataset.url || '');
    if (!url) return;
    wx.navigateTo({ url });
  },
});
