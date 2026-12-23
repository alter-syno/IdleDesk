import type {
  Agent,
  CreateAgentInput,
  CreateWidgetInput,
  NotificationsPage,
  Preferences,
  Preset,
  PublicWidget,
  StartLimitInput,
  UpdateAgentInput,
  UpdateLimitInput,
  UpdateRecipientInput,
  Widget,
} from "@/Types/Contract";

export class AgentApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export interface AgentApi {
  health(): Promise<void>;
  getPresets(userId: string): Promise<Preset[]>;
  listAgents(userId: string): Promise<Agent[]>;
  createAgent(userId: string, input: CreateAgentInput): Promise<Agent>;
  getAgent(userId: string, agentId: string): Promise<Agent>;
  updateAgent(userId: string, agentId: string, input: UpdateAgentInput): Promise<Agent>;
  deleteAgent(userId: string, agentId: string): Promise<void>;
  startLimit(
    userId: string,
    agentId: string,
    limitId: string,
    input?: StartLimitInput
  ): Promise<Agent>;
  updateLimit(
    userId: string,
    agentId: string,
    limitId: string,
    input: UpdateLimitInput
  ): Promise<Agent>;
  listNotifications(userId: string, cursor?: string): Promise<NotificationsPage>;
  markNotificationRead(userId: string, notificationId: string): Promise<void>;
  markAllNotificationsRead(userId: string): Promise<void>;
  clearNotifications(userId: string): Promise<void>;
  getPreferences(userId: string): Promise<Preferences>;
  updatePreferences(userId: string, input: Preferences): Promise<Preferences>;
  updateRecipient(userId: string, input: UpdateRecipientInput): Promise<void>;
  listWidgets(userId: string): Promise<Widget[]>;
  createWidget(userId: string, input: CreateWidgetInput): Promise<Widget>;
  deleteWidget(userId: string, widgetId: string): Promise<void>;
  getPublicWidget(token: string): Promise<PublicWidget>;
  unsubscribe(token: string): Promise<void>;
  deleteAccount(userId: string): Promise<void>;
}
