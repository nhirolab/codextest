export const LEAD_STATUSES = ["NEW", "IN_PROGRESS", "QUALIFIED", "CLOSED"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const LEAD_SOURCES = ["WEB_FORM", "REFERRAL", "EVENT", "OTHER"] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const ACTIVITY_TYPES = ["NOTE", "EMAIL", "STATUS_CHANGE"] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export interface Lead {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string | null;
  source: LeadSource;
  status: LeadStatus;
  inquiry: string | null;
  assignedTo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LeadActivity {
  id: string;
  leadId: string;
  type: ActivityType;
  content: string;
  createdBy: string | null;
  createdAt: string;
}

export interface LeadDetail extends Lead {
  activities: LeadActivity[];
}

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "未対応",
  IN_PROGRESS: "対応中",
  QUALIFIED: "商談化",
  CLOSED: "クローズ",
};

export const SOURCE_LABELS: Record<LeadSource, string> = {
  WEB_FORM: "Webフォーム",
  REFERRAL: "紹介",
  EVENT: "イベント",
  OTHER: "その他",
};
