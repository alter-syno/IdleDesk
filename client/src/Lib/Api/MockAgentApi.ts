import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type {
  Agent,
  CreateAgentInput,
  CreateWidgetInput,
  Limit,
  NotificationsPage,
  Notification,
  Preferences,
  Preset,
  PublicWidget,
  StartLimitInput,
  UpdateAgentInput,
  UpdateLimitInput,
  UpdateRecipientInput,
  Widget,
} from "@/Types/Contract";
import { AgentApiError, type AgentApi } from "@/Lib/Api/AgentApi";

interface UserMockStore {
  agents: Agent[];
  notifications: Notification[];
  preferences: Preferences;
  widgets: Array<Widget & { tokenHash: string }>;
  recipient: UpdateRecipientInput | null;
}

const MOCK_STORE_PATH = path.join(os.tmpdir(), "idledesk-mock-store.json");

function hashWidgetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

const PRESETS: Preset[] = [
  {
    key: "claude-code",
    label: "Claude Code",
    logoUrl: null,
    plans: [
      {
        key: "pro",
        label: "Pro",
        limits: [
          {
            type: "FIVE_HOUR",
            scope: "Session",
            anchor: "FIRST_USE",
            windowMinutes: 300,
            optional: false,
          },
          {
            type: "WEEKLY",
            scope: "All models",
            anchor: "FIXED",
            windowMinutes: null,
            optional: false,
          },
        ],
      },
      {
        key: "max-5x",
        label: "Max 5x",
        limits: [
          {
            type: "FIVE_HOUR",
            scope: "Session",
            anchor: "FIRST_USE",
            windowMinutes: 300,
            optional: false,
          },
          {
            type: "WEEKLY",
            scope: "All models",
            anchor: "FIXED",
            windowMinutes: null,
            optional: false,
          },
          { type: "WEEKLY", scope: "Sonnet", anchor: "FIXED", windowMinutes: null, optional: true },
        ],
      },
      {
        key: "max-20x",
        label: "Max 20x",
        limits: [
          {
            type: "FIVE_HOUR",
            scope: "Session",
            anchor: "FIRST_USE",
            windowMinutes: 300,
            optional: false,
          },
          {
            type: "WEEKLY",
            scope: "All models",
            anchor: "FIXED",
            windowMinutes: null,
            optional: false,
          },
        ],
      },
    ],
  },
  {
    key: "cursor",
    label: "Cursor",
    logoUrl: null,
    plans: [
      {
        key: "pro",
        label: "Pro",
        limits: [
          {
            type: "MONTHLY",
            scope: "Fast requests",
            anchor: "FIXED",
            windowMinutes: null,
            optional: false,
          },
        ],
      },
      {
        key: "ultra",
        label: "Ultra",
        limits: [
          {
            type: "MONTHLY",
            scope: "Usage pool",
            anchor: "FIXED",
            windowMinutes: null,
            optional: false,
          },
        ],
      },
    ],
  },
  {
    key: "codex",
    label: "Codex",
    logoUrl: null,
    plans: [
      {
        key: "plus",
        label: "Plus",
        limits: [
          {
            type: "FIVE_HOUR",
            scope: "Tasks",
            anchor: "FIRST_USE",
            windowMinutes: 300,
            optional: false,
          },
          {
            type: "WEEKLY",
            scope: "Cloud tasks",
            anchor: "FIXED",
            windowMinutes: null,
            optional: false,
          },
        ],
      },
      {
        key: "pro",
        label: "Pro",
        limits: [
          {
            type: "FIVE_HOUR",
            scope: "Tasks",
            anchor: "FIRST_USE",
            windowMinutes: 300,
            optional: false,
          },
          {
            type: "WEEKLY",
            scope: "Cloud tasks",
            anchor: "FIXED",
            windowMinutes: null,
            optional: false,
          },
        ],
      },
    ],
  },
  {
    key: "antigravity",
    label: "Antigravity",
    logoUrl: null,
    plans: [
      {
        key: "standard",
        label: "Standard",
        limits: [
          {
            type: "FIVE_HOUR",
            scope: "Quota",
            anchor: "FIRST_USE",
            windowMinutes: 300,
            optional: false,
          },
          {
            type: "WEEKLY",
            scope: "Weekly pool",
            anchor: "FIXED",
            windowMinutes: null,
            optional: false,
          },
        ],
      },
    ],
  },
  {
    key: "custom",
    label: "Custom",
    logoUrl: null,
    plans: [
      {
        key: "custom",
        label: "Custom",
        limits: [
          {
            type: "FIVE_HOUR",
            scope: "Session",
            anchor: "FIRST_USE",
            windowMinutes: 300,
            optional: true,
          },
          { type: "WEEKLY", scope: "Weekly", anchor: "FIXED", windowMinutes: null, optional: true },
          {
            type: "MONTHLY",
            scope: "Monthly",
            anchor: "FIXED",
            windowMinutes: null,
            optional: true,
          },
        ],
      },
    ],
  },
];

const globalStore = globalThis as typeof globalThis & {
  __mockAgentStores?: Map<string, UserMockStore>;
};

function getStores(): Map<string, UserMockStore> {
  if (!globalStore.__mockAgentStores) {
    globalStore.__mockAgentStores = new Map();
    try {
      if (fs.existsSync(MOCK_STORE_PATH)) {
        const raw = JSON.parse(fs.readFileSync(MOCK_STORE_PATH, "utf8")) as Record<
          string,
          UserMockStore
        >;
        for (const [k, v] of Object.entries(raw)) {
          globalStore.__mockAgentStores.set(k, v);
        }
      }
    } catch {}
  }
  return globalStore.__mockAgentStores;
}

function saveStores(): void {
  try {
    const obj = Object.fromEntries(getStores().entries());
    fs.writeFileSync(MOCK_STORE_PATH, JSON.stringify(obj), "utf8");
  } catch {}
}

function refreshStoresFromDisk(): void {
  try {
    if (fs.existsSync(MOCK_STORE_PATH)) {
      const raw = JSON.parse(fs.readFileSync(MOCK_STORE_PATH, "utf8")) as Record<
        string,
        UserMockStore
      >;
      const map = getStores();
      map.clear();
      for (const [k, v] of Object.entries(raw)) {
        map.set(k, v);
      }
    }
  } catch {}
}

function futureIso(minutesFromNow: number): string {
  return new Date(Date.now() + minutesFromNow * 60_000).toISOString();
}

function pastIso(minutesAgo: number): string {
  return new Date(Date.now() - minutesAgo * 60_000).toISOString();
}

function createInitialStore(): UserMockStore {
  const agents: Agent[] = [];
  const notifications: Notification[] = [];

  const preferences: Preferences = {
    timezone: "UTC",
    emailEnabled: true,
    inAppEnabled: true,
    soonMinutes: {
      FIVE_HOUR: 30,
      WEEKLY: 180,
      MONTHLY: 1440,
    },
    quietHours: null,
  };

  return {
    agents,
    notifications,
    preferences,
    widgets: [],
    recipient: null,
  };
}

function getUserStore(userId: string): UserMockStore {
  const stores = getStores();
  let store = stores.get(userId);
  if (!store) {
    store = createInitialStore();
    stores.set(userId, store);
  }
  return store;
}

function refreshLimits(store: UserMockStore): void {
  const now = Date.now();
  for (const agent of store.agents) {
    for (const limit of agent.limits) {
      if (limit.nextResetAt) {
        const target = new Date(limit.nextResetAt).getTime();
        if (target <= now) {
          if (limit.type === "FIVE_HOUR") {
            limit.status = "READY";
            limit.nextResetAt = null;
          } else if (limit.type === "WEEKLY") {
            const next = new Date(target + 7 * 24 * 60 * 60 * 1000);
            limit.nextResetAt = next.toISOString();
            limit.status = "COOLING";
          } else if (limit.type === "MONTHLY") {
            const next = new Date(target);
            next.setUTCMonth(next.getUTCMonth() + 1);
            limit.nextResetAt = next.toISOString();
            limit.status = "COOLING";
          }
        }
      }
    }
  }
}

export class MockAgentApi implements AgentApi {
  async health(): Promise<void> {}

  async getPresets(): Promise<Preset[]> {
    return structuredClone(PRESETS);
  }

  async listAgents(userId: string): Promise<Agent[]> {
    const store = getUserStore(userId);
    refreshLimits(store);
    return structuredClone(store.agents);
  }

  async createAgent(userId: string, input: CreateAgentInput): Promise<Agent> {
    const store = getUserStore(userId);
    const id = `agent_${crypto.randomUUID().slice(0, 8)}`;
    const limits: Limit[] = input.limits.map((lim, idx) => ({
      id: `lim_${id}_${idx}`,
      type: lim.type,
      scope: lim.scope,
      anchor: lim.type === "FIVE_HOUR" ? "FIRST_USE" : "FIXED",
      windowMinutes: lim.type === "FIVE_HOUR" ? 300 : null,
      nextResetAt: lim.nextResetAt,
      status: lim.nextResetAt ? "COOLING" : "READY",
      alertsEnabled: true,
    }));
    const agent: Agent = {
      id,
      name: input.name,
      presetKey: input.presetKey,
      plan: input.plan,
      logoUrl: input.logoUrl,
      purchaseDate: input.purchaseDate,
      limits,
    };
    store.agents.push(agent);
    saveStores();
    return structuredClone(agent);
  }

  async getAgent(userId: string, agentId: string): Promise<Agent> {
    refreshStoresFromDisk();
    const store = getUserStore(userId);
    refreshLimits(store);
    const agent = store.agents.find((item) => item.id === agentId);
    if (!agent) {
      throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
    }
    return structuredClone(agent);
  }

  async updateAgent(userId: string, agentId: string, input: UpdateAgentInput): Promise<Agent> {
    const store = getUserStore(userId);
    const agent = store.agents.find((item) => item.id === agentId);
    if (!agent) {
      throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
    }
    if (input.name !== undefined) agent.name = input.name;
    if (input.presetKey !== undefined) agent.presetKey = input.presetKey;
    if (input.plan !== undefined) agent.plan = input.plan;
    if (input.logoUrl !== undefined) agent.logoUrl = input.logoUrl;
    if (input.purchaseDate !== undefined) agent.purchaseDate = input.purchaseDate;
    if (input.limits !== undefined) {
      agent.limits = input.limits.map((lim, idx) => {
        const existing = agent.limits[idx];
        return {
          id: existing?.id ?? `lim_${agentId}_${idx}`,
          type: lim.type,
          scope: lim.scope,
          anchor: lim.type === "FIVE_HOUR" ? "FIRST_USE" : "FIXED",
          windowMinutes: lim.type === "FIVE_HOUR" ? 300 : null,
          nextResetAt: lim.nextResetAt,
          status: lim.nextResetAt ? "COOLING" : "READY",
          alertsEnabled: existing?.alertsEnabled ?? true,
        };
      });
    }
    return structuredClone(agent);
  }

  async deleteAgent(userId: string, agentId: string): Promise<void> {
    const store = getUserStore(userId);
    const index = store.agents.findIndex((item) => item.id === agentId);
    if (index === -1) {
      throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
    }
    store.agents.splice(index, 1);
    saveStores();
  }

  async startLimit(
    userId: string,
    agentId: string,
    limitId: string,
    input?: StartLimitInput
  ): Promise<Agent> {
    const store = getUserStore(userId);
    const agent = store.agents.find((item) => item.id === agentId);
    if (!agent) {
      throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
    }
    const limit = agent.limits.find((item) => item.id === limitId);
    if (!limit) {
      throw new AgentApiError(404, "NOT_FOUND", "Limit not found");
    }
    const startMs = input?.startedAt ? new Date(input.startedAt).getTime() : Date.now();
    if (Number.isNaN(startMs) || startMs > Date.now() + 60_000) {
      throw new AgentApiError(400, "INVALID_INPUT", "startedAt cannot be in the future");
    }
    const minutes = limit.windowMinutes ?? 300;
    limit.nextResetAt = new Date(startMs + minutes * 60_000).toISOString();
    limit.status = "COOLING";
    saveStores();
    return structuredClone(agent);
  }

  async updateLimit(
    userId: string,
    agentId: string,
    limitId: string,
    input: UpdateLimitInput
  ): Promise<Agent> {
    const store = getUserStore(userId);
    const agent = store.agents.find((item) => item.id === agentId);
    if (!agent) {
      throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
    }
    const limit = agent.limits.find((item) => item.id === limitId);
    if (!limit) {
      throw new AgentApiError(404, "NOT_FOUND", "Limit not found");
    }
    limit.nextResetAt = input.nextResetAt;
    limit.status = input.nextResetAt ? "COOLING" : "READY";
    limit.alertsEnabled = input.alertsEnabled;
    saveStores();
    return structuredClone(agent);
  }

  async listNotifications(userId: string, cursor?: string): Promise<NotificationsPage> {
    const store = getUserStore(userId);
    const start = cursor ? Number.parseInt(cursor, 10) || 0 : 0;
    const pageSize = 20;
    const items = store.notifications.slice(start, start + pageSize);
    const nextCursor =
      start + pageSize < store.notifications.length ? String(start + pageSize) : null;
    return {
      items: structuredClone(items),
      nextCursor,
    };
  }

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    const store = getUserStore(userId);
    const notif = store.notifications.find((item) => item.id === notificationId);
    if (!notif) {
      throw new AgentApiError(404, "NOT_FOUND", "Notification not found");
    }
    notif.readAt = notif.readAt ?? new Date().toISOString();
  }

  async getPreferences(userId: string): Promise<Preferences> {
    const store = getUserStore(userId);
    return structuredClone(store.preferences);
  }

  async updatePreferences(userId: string, input: Preferences): Promise<Preferences> {
    const store = getUserStore(userId);
    store.preferences = structuredClone(input);
    return structuredClone(store.preferences);
  }

  async updateRecipient(userId: string, input: UpdateRecipientInput): Promise<void> {
    const store = getUserStore(userId);
    store.recipient = { ...input };
  }

  async listWidgets(userId: string): Promise<Widget[]> {
    refreshStoresFromDisk();
    const store = getUserStore(userId);
    return store.widgets.map(({ id, label, createdAt }) => ({ id, label, createdAt }));
  }

  async createWidget(userId: string, input: CreateWidgetInput): Promise<Widget> {
    refreshStoresFromDisk();
    const store = getUserStore(userId);
    const rawToken = crypto.randomBytes(32).toString("base64url");
    const widget: Widget & { tokenHash: string } = {
      id: `widget_${crypto.randomUUID().slice(0, 8)}`,
      label: input.label,
      createdAt: new Date().toISOString(),
      tokenHash: hashWidgetToken(rawToken),
    };
    store.widgets.unshift(widget);
    saveStores();
    return {
      id: widget.id,
      label: widget.label,
      createdAt: widget.createdAt,
      token: rawToken,
    };
  }

  async deleteWidget(userId: string, widgetId: string): Promise<void> {
    refreshStoresFromDisk();
    const store = getUserStore(userId);
    const index = store.widgets.findIndex((item) => item.id === widgetId);
    if (index === -1) {
      throw new AgentApiError(404, "NOT_FOUND", "Widget not found");
    }
    store.widgets.splice(index, 1);
    saveStores();
  }

  async getPublicWidget(token: string): Promise<PublicWidget> {
    refreshStoresFromDisk();
    const targetHash = hashWidgetToken(token);
    const stores = getStores();
    for (const store of stores.values()) {
      const match = store.widgets.find((item) => item.tokenHash === targetHash);
      if (match) {
        refreshLimits(store);
        return {
          items: store.agents.flatMap((agent) =>
            agent.limits.map((limit) => ({
              agentName: agent.name,
              logoUrl: agent.logoUrl,
              type: limit.type,
              scope: limit.scope,
              nextResetAt: limit.nextResetAt,
              status: limit.status,
            }))
          ),
        };
      }
    }
    throw new AgentApiError(404, "NOT_FOUND", "Widget token not found");
  }

  async unsubscribe(token: string): Promise<void> {
    if (!token || token.length < 8) {
      throw new AgentApiError(400, "INVALID_TOKEN", "Invalid unsubscribe token");
    }
  }

  async deleteAccount(userId: string): Promise<void> {
    getStores().delete(userId);
  }
}
