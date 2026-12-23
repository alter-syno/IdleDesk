export type LimitType = "FIVE_HOUR" | "WEEKLY" | "MONTHLY";
export type Anchor = "FIXED" | "FIRST_USE";
export type Status = "COOLING" | "READY";
export type Kind = "TODAY" | "SOON" | "RESET";

export interface Limit {
  id: string;
  type: LimitType;
  scope: string;
  anchor: Anchor;
  windowMinutes: number | null;
  nextResetAt: string | null;
  status: Status;
  alertsEnabled: boolean;
}

export interface Agent {
  id: string;
  name: string;
  presetKey: string;
  plan: string;
  logoUrl: string | null;
  purchaseDate: string;
  limits: Limit[];
}

export interface PresetLimit {
  type: LimitType;
  scope: string;
  anchor: Anchor;
  windowMinutes: number | null;
  optional: boolean;
}

export interface PresetPlan {
  key: string;
  label: string;
  limits: PresetLimit[];
}

export interface Preset {
  key: string;
  label: string;
  logoUrl: string | null;
  plans: PresetPlan[];
}

export interface Notification {
  id: string;
  agentId: string;
  limitId: string;
  type: LimitType;
  kind: Kind;
  message: string;
  createdAt: string;
  readAt: string | null;
}

export interface Preferences {
  timezone: string;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  soonMinutes: Record<LimitType, number>;
  quietHours: { start: string; end: string } | null;
}

export interface Widget {
  id: string;
  label: string;
  prefix?: string;
  createdAt: string;
  token?: string;
}

export interface PublicWidgetItem {
  agentName: string;
  logoUrl: string | null;
  type: LimitType;
  scope: string;
  nextResetAt: string | null;
  status: Status;
}

export interface PublicWidget {
  items: PublicWidgetItem[];
}

export interface ApiError {
  error: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
}

export interface CreateAgentLimitInput {
  type: LimitType;
  scope: string;
  nextResetAt: string | null;
}

export interface CreateAgentInput {
  name: string;
  presetKey: string;
  plan: string;
  logoUrl: string | null;
  purchaseDate: string;
  limits: CreateAgentLimitInput[];
}

export type UpdateAgentInput = Partial<CreateAgentInput>;

export interface StartLimitInput {
  startedAt?: string;
}

export interface UpdateLimitInput {
  nextResetAt: string | null;
  alertsEnabled: boolean;
}

export interface NotificationsPage {
  items: Notification[];
  nextCursor: string | null;
}

export interface UpdateRecipientInput {
  email: string;
  displayName: string;
}

export interface CreateWidgetInput {
  label: string;
}

export type HistoryEventType =
  "STARTED" | "LIMIT_HIT" | "RESET" | "EDITED" | "CANCELLED" | "ALERT_SENT";

export interface TimerEventItem {
  id: string;
  agentId: string;
  agentName: string;
  presetKey: string;
  limitId: string;
  modelGroup: string;
  windowType: LimitType;
  eventType: HistoryEventType;
  occurredAt: string;
  nextResetAt: string | null;
  durationMins: number | null;
}

export interface HistoryAnalytics {
  days: 7 | 30;
  timezone: string;
  limitsHit7d: number;
  limitsHitPrev7d: number;
  limitsHitDelta: number;
  totalLockoutMinutes7d: number;
  agentNames: string[];
  dailyStacked: Array<{
    date: string;
    label: string;
    total: number;
    byAgent: Record<string, number>;
  }>;
  heatmap: number[][];
  lockoutByGroup: Array<{
    key: string;
    agentName: string;
    modelGroup: string;
    minutes: number;
  }>;
  insights: string[];
  events: TimerEventItem[];
}
