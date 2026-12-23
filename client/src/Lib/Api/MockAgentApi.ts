import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/Lib/Database/Prisma";
import { recordTimerEvent } from "@/Lib/History/Events";
import { sendLimitAlertEmail } from "@/Lib/Mail/Brevo";
import {
  ANTIGRAVITY_PLANS,
  ANTIGRAVITY_PRESET_KEY,
  migrateAntigravityAgent,
} from "@/Lib/Limits/AntigravityRules";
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
  deliveredEmailKeys: string[];
}

interface PendingEmailAlert {
  deliveryKey: string;
  agentName: string;
  modelGroup: string;
  windowLabel: string;
  kind: "RESET" | "SOON" | "TODAY";
  resetLocalTime: string;
}

function isMemoryOnlyMode(): boolean {
  return process.env.VITEST === "true";
}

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
    key: ANTIGRAVITY_PRESET_KEY,
    label: "Antigravity",
    logoUrl: null,
    plans: ANTIGRAVITY_PLANS,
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
  }
  return globalStore.__mockAgentStores;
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
    deliveredEmailKeys: [],
  };
}

async function loadUserStore(userId: string): Promise<UserMockStore> {
  if (isMemoryOnlyMode()) {
    const stores = getStores();
    let store = stores.get(userId);
    if (!store) {
      store = createInitialStore();
      stores.set(userId, store);
    }
    return store;
  }

  const row = await prisma.mockWorkspace.findUnique({
    where: { userId },
  });
  if (!row) {
    return createInitialStore();
  }
  const parsed = row.data as unknown as Partial<UserMockStore>;
  const base = createInitialStore();
  const agents = Array.isArray(parsed.agents)
    ? parsed.agents.map((a) => migrateAntigravityAgent(a))
    : base.agents;
  return {
    agents,
    notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
    preferences: parsed.preferences ?? base.preferences,
    widgets: Array.isArray(parsed.widgets) ? parsed.widgets : [],
    recipient: parsed.recipient ?? null,
    deliveredEmailKeys: Array.isArray(parsed.deliveredEmailKeys) ? parsed.deliveredEmailKeys : [],
  };
}

async function persistUserStore(userId: string, store: UserMockStore): Promise<void> {
  if (isMemoryOnlyMode()) {
    getStores().set(userId, store);
    return;
  }
  const payload = store as unknown as Prisma.InputJsonValue;
  await prisma.mockWorkspace.upsert({
    where: { userId },
    create: { userId, data: payload },
    update: { data: payload },
  });
}

const USER_LOCKS = new Map<string, Promise<void>>();

async function withUserLock<T>(userId: string, task: () => Promise<T>): Promise<T> {
  const previous = USER_LOCKS.get(userId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current);
  USER_LOCKS.set(userId, chained);
  await previous;
  try {
    return await task();
  } finally {
    release();
    if (USER_LOCKS.get(userId) === chained) {
      USER_LOCKS.delete(userId);
    }
  }
}

function isSameLocalDay(a: Date, b: Date, timezone: string): boolean {
  try {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return fmt.format(a) === fmt.format(b);
  } catch {
    return a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
  }
}

function formatShortReset(iso: string, timezone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function labelForLimit(type: Limit["type"]): string {
  if (type === "FIVE_HOUR") return "5-hour";
  if (type === "WEEKLY") return "weekly";
  return "monthly";
}

function pushUniqueNotification(
  userId: string,
  store: UserMockStore,
  agent: Agent,
  limit: Limit,
  kind: Notification["kind"],
  targetMs: number,
  message: string,
  nowMs: number
): boolean {
  const id = `notif_${agent.id}_${limit.id}_${kind}_${targetMs}`;
  if (store.notifications.some((n) => n.id === id)) {
    return false;
  }
  store.notifications.unshift({
    id,
    agentId: agent.id,
    limitId: limit.id,
    type: limit.type,
    kind,
    message,
    createdAt: new Date(nowMs).toISOString(),
    readAt: null,
  });
  if (store.notifications.length > 100) {
    store.notifications.length = 100;
  }
  void recordTimerEvent({
    userId,
    agentId: agent.id,
    agentName: agent.name,
    presetKey: agent.presetKey,
    limitId: limit.id,
    modelGroup: limit.scope,
    windowType: limit.type,
    eventType: "ALERT_SENT",
    occurredAt: new Date(nowMs),
    nextResetAt: limit.nextResetAt ? new Date(limit.nextResetAt) : null,
    dedupKey: `alert:${userId}:${id}`,
  });
  return true;
}

function refreshLimits(userId: string, store: UserMockStore): {
  changed: boolean;
  pendingEmails: PendingEmailAlert[];
} {
  const now = Date.now();
  const tz = store.preferences.timezone || "UTC";
  let changed = false;
  const pendingEmails: PendingEmailAlert[] = [];

  for (const agent of store.agents) {
    for (const limit of agent.limits) {
      if (limit.nextResetAt) {
        const target = new Date(limit.nextResetAt).getTime();
        if (target <= now) {
          if (limit.alertsEnabled) {
            if (store.preferences.inAppEnabled) {
              if (
                pushUniqueNotification(
                  userId,
                  store,
                  agent,
                  limit,
                  "RESET",
                  target,
                  `${agent.name} ${limit.scope} ${labelForLimit(limit.type)} limit reset`,
                  now
                )
              ) {
                changed = true;
              }
            }
            const emailKey = `email_${agent.id}_${limit.id}_RESET_${target}`;
            if (
              store.preferences.emailEnabled &&
              !store.deliveredEmailKeys.includes(emailKey)
            ) {
              pendingEmails.push({
                deliveryKey: emailKey,
                agentName: agent.name,
                modelGroup: limit.scope,
                windowLabel: labelForLimit(limit.type),
                kind: "RESET",
                resetLocalTime: formatShortReset(limit.nextResetAt, tz),
              });
            }
          }
          void recordTimerEvent({
            userId,
            agentId: agent.id,
            agentName: agent.name,
            presetKey: agent.presetKey,
            limitId: limit.id,
            modelGroup: limit.scope,
            windowType: limit.type,
            eventType: "RESET",
            occurredAt: new Date(target),
            nextResetAt: null,
            dedupKey: `reset:${userId}:${agent.id}:${limit.id}:${target}`,
          });
          if (limit.type === "FIVE_HOUR") {
            limit.status = "READY";
            limit.nextResetAt = null;
            changed = true;
          } else if (limit.type === "WEEKLY") {
            const next = new Date(target + 7 * 24 * 60 * 60 * 1000);
            limit.nextResetAt = next.toISOString();
            limit.status = "COOLING";
            changed = true;
          } else if (limit.type === "MONTHLY") {
            const next = new Date(target);
            next.setUTCMonth(next.getUTCMonth() + 1);
            limit.nextResetAt = next.toISOString();
            limit.status = "COOLING";
            changed = true;
          }
          continue;
        }

        if (limit.alertsEnabled) {
          const soonMins = store.preferences.soonMinutes[limit.type] ?? 30;
          if (soonMins > 0 && now >= target - soonMins * 60_000) {
            if (store.preferences.inAppEnabled) {
              if (
                pushUniqueNotification(
                  userId,
                  store,
                  agent,
                  limit,
                  "SOON",
                  target,
                  `${agent.name} ${limit.scope} ${labelForLimit(limit.type)} limit resets soon (${formatShortReset(
                    limit.nextResetAt,
                    tz
                  )})`,
                  now
                )
              ) {
                changed = true;
              }
            }
            const soonEmailKey = `email_${agent.id}_${limit.id}_SOON_${target}`;
            if (
              store.preferences.emailEnabled &&
              !store.deliveredEmailKeys.includes(soonEmailKey)
            ) {
              pendingEmails.push({
                deliveryKey: soonEmailKey,
                agentName: agent.name,
                modelGroup: limit.scope,
                windowLabel: labelForLimit(limit.type),
                kind: "SOON",
                resetLocalTime: formatShortReset(limit.nextResetAt, tz),
              });
            }
          }
          if (
            (limit.type === "WEEKLY" || limit.type === "MONTHLY") &&
            isSameLocalDay(new Date(now), new Date(target), tz)
          ) {
            if (store.preferences.inAppEnabled) {
              if (
                pushUniqueNotification(
                  userId,
                  store,
                  agent,
                  limit,
                  "TODAY",
                  target,
                  `${agent.name} ${limit.scope} ${labelForLimit(limit.type)} limit resets today (${formatShortReset(
                    limit.nextResetAt,
                    tz
                  )})`,
                  now
                )
              ) {
                changed = true;
              }
            }
            const todayEmailKey = `email_${agent.id}_${limit.id}_TODAY_${target}`;
            if (
              store.preferences.emailEnabled &&
              !store.deliveredEmailKeys.includes(todayEmailKey)
            ) {
              pendingEmails.push({
                deliveryKey: todayEmailKey,
                agentName: agent.name,
                modelGroup: limit.scope,
                windowLabel: labelForLimit(limit.type),
                kind: "TODAY",
                resetLocalTime: formatShortReset(limit.nextResetAt, tz),
              });
            }
          }
        }
      }
    }
  }
  return { changed, pendingEmails };
}

async function dispatchPendingEmails(
  userId: string,
  store: UserMockStore,
  pending: PendingEmailAlert[]
): Promise<boolean> {
  if (pending.length === 0 || isMemoryOnlyMode()) {
    return false;
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true, username: true },
  });
  const toEmail = user?.email || store.recipient?.email;
  const toName = user?.name || user?.username || store.recipient?.displayName || "IdleDesk user";
  if (!toEmail) {
    console.warn("[alert-email] skipped: no email address for user", { userId });
    return false;
  }

  let updated = false;
  for (const item of pending) {
    try {
      const result = await sendLimitAlertEmail({
        toEmail,
        toName,
        agentName: item.agentName,
        modelGroup: item.modelGroup,
        windowLabel: item.windowLabel,
        kind: item.kind,
        resetLocalTime: item.resetLocalTime,
      });
      if (!result.skipped) {
        store.deliveredEmailKeys.push(item.deliveryKey);
        if (store.deliveredEmailKeys.length > 500) {
          store.deliveredEmailKeys = store.deliveredEmailKeys.slice(-500);
        }
        updated = true;
      }
    } catch (error) {
      console.error("[alert-email] send failed; will retry on next check", {
        userId,
        deliveryKey: item.deliveryKey,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return updated;
}

export class MockAgentApi implements AgentApi {
  async health(): Promise<void> {}

  async getPresets(): Promise<Preset[]> {
    return structuredClone(PRESETS);
  }

  async listAgents(userId: string): Promise<Agent[]> {
    return withUserLock(userId, async () => {
      const store = await loadUserStore(userId);
      const { changed, pendingEmails } = refreshLimits(userId, store);
      const emailsSent = await dispatchPendingEmails(userId, store, pendingEmails);
      if (changed || emailsSent) {
        await persistUserStore(userId, store);
      }
      return structuredClone(store.agents);
    });
  }

  async createAgent(userId: string, input: CreateAgentInput): Promise<Agent> {
    return withUserLock(userId, async () => {
      const store = await loadUserStore(userId);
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
      const agent: Agent = migrateAntigravityAgent({
        id,
        name: input.name,
        presetKey: input.presetKey,
        plan: input.plan,
        logoUrl: input.logoUrl,
        purchaseDate: input.purchaseDate,
        limits,
      });
      store.agents.push(agent);
      await persistUserStore(userId, store);
      return structuredClone(agent);
    });
  }

  async getAgent(userId: string, agentId: string): Promise<Agent> {
    const store = await loadUserStore(userId);
    if (refreshLimits(userId, store)) {
      await persistUserStore(userId, store);
    }
    const agent = store.agents.find((item) => item.id === agentId);
    if (!agent) {
      throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
    }
    return structuredClone(agent);
  }

  async updateAgent(userId: string, agentId: string, input: UpdateAgentInput): Promise<Agent> {
    const store = await loadUserStore(userId);
    const idx = store.agents.findIndex((item) => item.id === agentId);
    if (idx === -1) {
      throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
    }
    const agent = store.agents[idx];
    if (input.name !== undefined) agent.name = input.name;
    if (input.presetKey !== undefined) agent.presetKey = input.presetKey;
    if (input.plan !== undefined) agent.plan = input.plan;
    if (input.logoUrl !== undefined) agent.logoUrl = input.logoUrl;
    if (input.purchaseDate !== undefined) agent.purchaseDate = input.purchaseDate;
    if (input.limits !== undefined) {
      agent.limits = input.limits.map((lim, limIdx) => {
        const existing = agent.limits.find((l) => l.type === lim.type && l.scope === lim.scope);
        return {
          id: existing?.id ?? `lim_${agentId}_${limIdx}`,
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
    store.agents[idx] = migrateAntigravityAgent(agent);
    await persistUserStore(userId, store);
    return structuredClone(store.agents[idx]);
  }

  async deleteAgent(userId: string, agentId: string): Promise<void> {
    const store = await loadUserStore(userId);
    const index = store.agents.findIndex((item) => item.id === agentId);
    if (index === -1) {
      throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
    }
    store.agents.splice(index, 1);
    await persistUserStore(userId, store);
  }

  async startLimit(
    userId: string,
    agentId: string,
    limitId: string,
    input?: StartLimitInput
  ): Promise<Agent> {
    return withUserLock(userId, async () => {
      const store = await loadUserStore(userId);
      const agent = store.agents.find((item) => item.id === agentId);
      if (!agent) {
        throw new AgentApiError(404, "NOT_FOUND", "Agent not found");
      }
      const limit = agent.limits.find((item) => item.id === limitId);
      if (!limit) {
        throw new AgentApiError(404, "NOT_FOUND", "Limit not found");
      }
      if (limit.type !== "FIVE_HOUR") {
        throw new AgentApiError(400, "INVALID_INPUT", "Only 5-hour limits can be started");
      }
      if (
        limit.status === "COOLING" &&
        limit.nextResetAt &&
        new Date(limit.nextResetAt).getTime() > Date.now()
      ) {
        throw new AgentApiError(409, "CONFLICT", "This 5-hour window is already running");
      }
      const startMs = input?.startedAt ? new Date(input.startedAt).getTime() : Date.now();
      if (Number.isNaN(startMs) || startMs > Date.now() + 60_000) {
        throw new AgentApiError(400, "INVALID_INPUT", "startedAt cannot be in the future");
      }
      const minutes = limit.windowMinutes ?? 300;
      limit.nextResetAt = new Date(startMs + minutes * 60_000).toISOString();
      limit.status = "COOLING";
      await persistUserStore(userId, store);
      return structuredClone(agent);
    });
  }

  async updateLimit(
    userId: string,
    agentId: string,
    limitId: string,
    input: UpdateLimitInput
  ): Promise<Agent> {
    const store = await loadUserStore(userId);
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
    await persistUserStore(userId, store);
    return structuredClone(agent);
  }

  async listNotifications(userId: string, cursor?: string): Promise<NotificationsPage> {
    return withUserLock(userId, async () => {
      const store = await loadUserStore(userId);
      const { changed, pendingEmails } = refreshLimits(userId, store);
      const emailsSent = await dispatchPendingEmails(userId, store, pendingEmails);
      if (changed || emailsSent) {
        await persistUserStore(userId, store);
      }
      const start = cursor ? Number.parseInt(cursor, 10) || 0 : 0;
      const pageSize = 20;
      const items = store.notifications.slice(start, start + pageSize);
      const nextCursor =
        start + pageSize < store.notifications.length ? String(start + pageSize) : null;
      return {
        items: structuredClone(items),
        nextCursor,
      };
    });
  }

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    return withUserLock(userId, async () => {
      const store = await loadUserStore(userId);
      const notif = store.notifications.find((item) => item.id === notificationId);
      if (!notif) {
        throw new AgentApiError(404, "NOT_FOUND", "Notification not found");
      }
      notif.readAt = notif.readAt ?? new Date().toISOString();
      await persistUserStore(userId, store);
    });
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    return withUserLock(userId, async () => {
      const store = await loadUserStore(userId);
      const nowIso = new Date().toISOString();
      let changed = false;
      for (const notif of store.notifications) {
        if (!notif.readAt) {
          notif.readAt = nowIso;
          changed = true;
        }
      }
      if (changed) {
        await persistUserStore(userId, store);
      }
    });
  }

  async clearNotifications(userId: string): Promise<void> {
    return withUserLock(userId, async () => {
      const store = await loadUserStore(userId);
      store.notifications = [];
      await persistUserStore(userId, store);
    });
  }

  async getPreferences(userId: string): Promise<Preferences> {
    const store = await loadUserStore(userId);
    return structuredClone(store.preferences);
  }

  async updatePreferences(userId: string, input: Preferences): Promise<Preferences> {
    const store = await loadUserStore(userId);
    store.preferences = structuredClone(input);
    await persistUserStore(userId, store);
    return structuredClone(store.preferences);
  }

  async updateRecipient(userId: string, input: UpdateRecipientInput): Promise<void> {
    const store = await loadUserStore(userId);
    store.recipient = { ...input };
    await persistUserStore(userId, store);
  }

  async listWidgets(userId: string): Promise<Widget[]> {
    if (isMemoryOnlyMode()) {
      const store = await loadUserStore(userId);
      return store.widgets.map(({ id, label, prefix, createdAt }) => ({
        id,
        label,
        prefix,
        createdAt,
      }));
    }
    const rows = await prisma.mockWidgetToken.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      prefix: row.prefix,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  async createWidget(userId: string, input: CreateWidgetInput): Promise<Widget> {
    const rawToken = crypto.randomBytes(32).toString("base64url");
    const prefix = rawToken.slice(0, 8);
    const id = `widget_${crypto.randomUUID().slice(0, 8)}`;
    const tokenHash = hashWidgetToken(rawToken);

    if (isMemoryOnlyMode()) {
      const store = await loadUserStore(userId);
      const createdAt = new Date().toISOString();
      store.widgets.unshift({ id, label: input.label, prefix, createdAt, tokenHash });
      await persistUserStore(userId, store);
      return { id, label: input.label, prefix, createdAt, token: rawToken };
    }

    const row = await prisma.mockWidgetToken.create({
      data: {
        id,
        userId,
        label: input.label,
        prefix,
        tokenHash,
      },
    });
    return {
      id: row.id,
      label: row.label,
      prefix: row.prefix,
      createdAt: row.createdAt.toISOString(),
      token: rawToken,
    };
  }

  async deleteWidget(userId: string, widgetId: string): Promise<void> {
    if (isMemoryOnlyMode()) {
      const store = await loadUserStore(userId);
      const index = store.widgets.findIndex((item) => item.id === widgetId);
      if (index === -1) {
        throw new AgentApiError(404, "NOT_FOUND", "Widget not found");
      }
      store.widgets.splice(index, 1);
      await persistUserStore(userId, store);
      return;
    }

    const deleted = await prisma.mockWidgetToken.deleteMany({
      where: { id: widgetId, userId },
    });
    if (deleted.count === 0) {
      throw new AgentApiError(404, "NOT_FOUND", "Widget not found");
    }
  }

  async getPublicWidget(token: string): Promise<PublicWidget> {
    const targetHash = hashWidgetToken(token);

    if (isMemoryOnlyMode()) {
      for (const [uid, store] of getStores().entries()) {
        const match = store.widgets.find((item) => item.tokenHash === targetHash);
        if (match) {
          refreshLimits(uid, store);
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

    const match = await prisma.mockWidgetToken.findUnique({
      where: { tokenHash: targetHash },
    });
    if (!match) {
      throw new AgentApiError(404, "NOT_FOUND", "Widget token not found");
    }
    const store = await loadUserStore(match.userId);
    refreshLimits(match.userId, store);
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

  async unsubscribe(token: string): Promise<void> {
    if (!token || token.length < 8) {
      throw new AgentApiError(400, "INVALID_TOKEN", "Invalid unsubscribe token");
    }
  }

  async deleteAccount(userId: string): Promise<void> {
    if (isMemoryOnlyMode()) {
      getStores().delete(userId);
      return;
    }
    await Promise.all([
      prisma.mockWidgetToken.deleteMany({ where: { userId } }),
      prisma.mockWorkspace.deleteMany({ where: { userId } }),
    ]);
  }
}
