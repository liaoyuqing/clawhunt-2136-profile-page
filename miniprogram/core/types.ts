/**
 * Shared domain types for the member mini program profile pages.
 * Pure TypeScript: no wx.* usage here, so every rule is unit-testable in Node.
 */

export interface ProfileForm {
  avatar: string;
  nickname: string;
  jobTitle: string;
  bio: string;
}

export interface FieldError {
  field: string;
  message: string;
}

/** Error envelope returned by PATCH /api/mini/me and POST /api/mini/enterprise/submissions. */
export interface ApiErrorPayload {
  code: string;
  message?: string;
  /** Field keys the server blames; optional in the contract, the client infers when absent. */
  fields?: string[];
}

export type Role = 'admin' | 'staff';

export interface TagOption {
  value: string;
  label: string;
}

export interface EnterpriseForm {
  logo: string;
  shortName: string;
  intro: string;
  industryTags: string[];
  resourceTags: string[];
  demandTags: string[];
  staffScale: string;
  streetCode: string;
}

/** Fields owned by the member-space back office; the mini program never edits them. */
export interface EnterpriseIdentity {
  fullName: string;
  creditCode: string;
  memberLevel: string;
  memberNo: string;
}

export type ReviewStatus = 'draft' | 'pending' | 'rejected' | 'partial';

export interface ReviewRecord {
  status: ReviewStatus;
  submittedAt?: string;
  reviewAt?: string;
  reviewer?: string;
  rejectedReason?: string;
  /** Field keys that did not pass review (enterprise form keys). */
  failedFields?: string[];
  /** Read-only copy of the values at submission time, used for the before/after diff. */
  snapshot?: EnterpriseForm;
}

export interface Notice {
  tone: 'info' | 'warning' | 'error';
  title: string;
  lines: string[];
}

export type ViewState = 'readonly' | 'editable' | 'pending' | 'rejected' | 'partial';

export interface DiffRow {
  key: string;
  label: string;
  beforeText: string;
  afterText: string;
}
