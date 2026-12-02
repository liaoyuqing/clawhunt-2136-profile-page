import type { EnterpriseForm, EnterpriseIdentity, ProfileForm, ReviewRecord, TagOption } from './types';

/** Every value below is fictional demo data; no real company, person or contact is used. */

export const MOCK_PROFILE: ProfileForm = {
  avatar: '',
  nickname: '张示例',
  jobTitle: '招商经理',
  bio: '负责会员空间招商与资源对接，关注智能制造与供应链协同。',
};

export const MOCK_IDENTITY: EnterpriseIdentity = {
  fullName: '示例青禾智造有限公司',
  creditCode: '91310000TEST000001',
  memberLevel: '金卡会员',
  memberNo: 'MEM-2026-0001',
};

export const INDUSTRY_OPTIONS: TagOption[] = [
  { value: 'manufacturing', label: '智能制造' },
  { value: 'industrial-design', label: '工业设计' },
  { value: 'supply-chain', label: '供应链服务' },
  { value: 'software', label: '软件开发' },
  { value: 'new-energy', label: '新能源' },
  { value: 'exhibition', label: '会展服务' },
  { value: 'ip-service', label: '知识产权' },
  { value: 'finance', label: '金融服务' },
  { value: 'logistics', label: '现代物流' },
  { value: 'culture', label: '文化创意' },
  { value: 'testing', label: '检测认证' },
  { value: 'hr', label: '人力资源' },
];

export const RESOURCE_OPTIONS: TagOption[] = [
  { value: 'showroom', label: '共享展厅' },
  { value: 'meeting-room', label: '会议室' },
  { value: 'prototype', label: '打样设备' },
  { value: 'testing-lab', label: '检测认证' },
  { value: 'warehouse', label: '仓储物流' },
  { value: 'legal', label: '法律咨询' },
  { value: 'tax', label: '财税服务' },
  { value: 'funding', label: '融资对接' },
  { value: 'recruiting', label: '人才招聘' },
  { value: 'marketing', label: '市场推广' },
];

export const DEMAND_OPTIONS: TagOption[] = [
  { value: 'supply', label: '供应链合作' },
  { value: 'talent', label: '人才招聘' },
  { value: 'capital', label: '融资对接' },
  { value: 'tech', label: '技术合作' },
  { value: 'promotion', label: '市场推广' },
  { value: 'venue', label: '场地合作' },
  { value: 'policy', label: '政策申报' },
  { value: 'overseas', label: '海外拓展' },
];

export const STAFF_SCALE_OPTIONS: TagOption[] = [
  { value: 'SCALE_1_10', label: '1-10 人' },
  { value: 'SCALE_11_50', label: '11-50 人' },
  { value: 'SCALE_51_100', label: '51-100 人' },
  { value: 'SCALE_101_300', label: '101-300 人' },
  { value: 'SCALE_300_PLUS', label: '300 人以上' },
];

export const STREET_OPTIONS: TagOption[] = [
  { value: 'ST_101', label: '云创街道' },
  { value: 'ST_102', label: '星河街道' },
  { value: 'ST_103', label: '智谷街道' },
  { value: 'ST_104', label: '湖畔街道' },
  { value: 'ST_105', label: '望江街道' },
];

/** Server-side (already stored) enterprise profile used as the "before" side of every diff. */
export const MOCK_ENTERPRISE: EnterpriseForm = {
  logo: '',
  shortName: '青禾智造',
  intro: '专注智能制造装备与产线集成，为会员企业提供共享展厅与打样服务。',
  industryTags: ['manufacturing', 'industrial-design'],
  resourceTags: ['showroom', 'meeting-room', 'prototype'],
  demandTags: ['supply', 'talent'],
  staffScale: 'SCALE_51_100',
  streetCode: 'ST_102',
};

export type EnterpriseScenario = 'editable' | 'pending' | 'rejected' | 'partial';

export const ENTERPRISE_SCENARIOS: EnterpriseScenario[] = ['editable', 'pending', 'rejected', 'partial'];

export function scenarioRecord(scenario: EnterpriseScenario): ReviewRecord {
  switch (scenario) {
    case 'pending':
      return {
        status: 'pending',
        submittedAt: '2026-12-02 21:40',
        snapshot: { ...MOCK_ENTERPRISE },
      };
    case 'rejected':
      return {
        status: 'rejected',
        submittedAt: '2026-12-01 10:05',
        reviewAt: '2026-12-02 18:20',
        reviewer: '王审核',
        rejectedReason: '企业简介含未证实的资质表述，行业标签与登记信息不一致',
        failedFields: ['intro', 'industryTags'],
        snapshot: { ...MOCK_ENTERPRISE },
      };
    case 'partial':
      return {
        status: 'partial',
        submittedAt: '2026-12-01 10:05',
        reviewAt: '2026-12-02 18:20',
        reviewer: '王审核',
        rejectedReason: '企业简称与简介已通过，行业标签需要补充说明',
        failedFields: ['industryTags'],
        snapshot: { ...MOCK_ENTERPRISE },
      };
    default:
      return { status: 'draft', snapshot: { ...MOCK_ENTERPRISE } };
  }
}

/** The "after" form for the pending scenario: exactly four changed fields. */
export const PENDING_FORM: EnterpriseForm = {
  logo: '',
  shortName: '青禾智造科技',
  intro: '专注智能制造装备与产线集成，为会员企业提供共享展厅、打样与检测认证服务，年服务会员企业 60 家。',
  industryTags: ['manufacturing', 'industrial-design', 'supply-chain'],
  resourceTags: ['showroom', 'meeting-room', 'prototype'],
  demandTags: ['supply', 'talent'],
  staffScale: 'SCALE_101_300',
  streetCode: 'ST_102',
};

export function scenarioForm(scenario: EnterpriseScenario): EnterpriseForm {
  if (scenario === 'pending') return { ...PENDING_FORM, industryTags: [...PENDING_FORM.industryTags], resourceTags: [...PENDING_FORM.resourceTags], demandTags: [...PENDING_FORM.demandTags] };
  return {
    ...MOCK_ENTERPRISE,
    industryTags: [...MOCK_ENTERPRISE.industryTags],
    resourceTags: [...MOCK_ENTERPRISE.resourceTags],
    demandTags: [...MOCK_ENTERPRISE.demandTags],
  };
}
