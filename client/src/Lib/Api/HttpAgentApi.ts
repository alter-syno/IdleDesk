import crypto from "node:crypto";
import { SignJWT, importPKCS8 } from "jose";
import { getEnv } from "@/Lib/Config/Env";
import type {
  Agent,
  ApiError,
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
import { AgentApiError, type AgentApi } from "@/Lib/Api/AgentApi";

const FIRST_CALL_TIMEOUT_MS = 70_000;
const RETRYABLE_STATUSES = new Set([502, 503, 504]);

let cachedPrivateKey: CryptoKey | null = null;

async function getSigningKey(): Promise<CryptoKey> {
  if (cachedPrivateKey) {
    return cachedPrivateKey;
  }
  const env = getEnv();
  const raw = env.JWT_PRIVATE_KEY ?? "";
  const pem = raw.includes("BEGIN PRIVATE KEY") ? raw : Buffer.from(raw, "base64").toString("utf8");
  cachedPrivateKey = await importPKCS8(pem, "EdDSA");
  return cachedPrivateKey;
}

async function signServerJwt(userId: string): Promise<string> {
  const env = getEnv();
  const key = await getSigningKey();
  const iat = Math.floor(Date.now() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "EdDSA", typ: "JWT" })
    .setSubject(userId)
    .setIssuer(env.JWT_ISSUER ?? "")
    .setAudience(env.JWT_AUDIENCE ?? "")
    .setIssuedAt(iat)
    .setExpirationTime(iat + 60)
    .setJti(crypto.randomUUID())
    .sign(key);
}

export class HttpAgentApi implements AgentApi {
  private readonly baseUrl: string;

  constructor() {
    const env = getEnv();
    this.baseUrl = (env.API_URL ?? "").replace(/\/+$/, "");
  }

  private async request<T>(
    method: string,
    path: string,
    options: { userId?: string; body?: unknown } = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (options.userId) {
      headers.Authorization = `Bearer ${await signServerJwt(options.userId)}`;
    }
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }

    const canRetry = method === "GET";
    const attempts = canRetry ? 2 : 1;

    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const response = await fetch(url, {
          method,
          headers,
          body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
          signal: AbortSignal.timeout(FIRST_CALL_TIMEOUT_MS),
          cache: "no-store",
        });

        if (response.status === 204) {
          return undefined as T;
        }

        if (!response.ok) {
          if (canRetry && attempt < attempts && RETRYABLE_STATUSES.has(response.status)) {
            continue;
          }
          let parsed: ApiError | null = null;
          try {
            parsed = (await response.json()) as ApiError;
          } catch {
            parsed = null;
          }
          throw new AgentApiError(
            response.status,
            parsed?.error?.code ?? "UPSTREAM_ERROR",
            parsed?.error?.message ?? `Request failed with status ${response.status}`,
            parsed?.error?.fields
          );
        }

        return (await response.json()) as T;
      } catch (error) {
        if (error instanceof AgentApiError) {
          throw error;
        }
        if (canRetry && attempt < attempts) {
          continue;
        }
        const message = error instanceof Error ? error.message : "Failed to reach backend service";
        throw new AgentApiError(503, "BACKEND_UNAVAILABLE", message);
      }
    }

    throw new AgentApiError(503, "BACKEND_UNAVAILABLE", "Backend unavailable");
  }

  async health(): Promise<void> {
    await this.request<unknown>("GET", "/v1/health");
  }

  async getPresets(userId: string): Promise<Preset[]> {
    return this.request<Preset[]>("GET", "/v1/presets", { userId });
  }

  async listAgents(userId: string): Promise<Agent[]> {
    return this.request<Agent[]>("GET", "/v1/agents", { userId });
  }

  async createAgent(userId: string, input: CreateAgentInput): Promise<Agent> {
    return this.request<Agent>("POST", "/v1/agents", { userId, body: input });
  }

  async getAgent(userId: string, agentId: string): Promise<Agent> {
    return this.request<Agent>("GET", `/v1/agents/${encodeURIComponent(agentId)}`, { userId });
  }

  async updateAgent(userId: string, agentId: string, input: UpdateAgentInput): Promise<Agent> {
    return this.request<Agent>("PATCH", `/v1/agents/${encodeURIComponent(agentId)}`, {
      userId,
      body: input,
    });
  }

  async deleteAgent(userId: string, agentId: string): Promise<void> {
    await this.request<void>("DELETE", `/v1/agents/${encodeURIComponent(agentId)}`, { userId });
  }

  async startLimit(
    userId: string,
    agentId: string,
    limitId: string,
    input?: StartLimitInput
  ): Promise<Agent> {
    return this.request<Agent>(
      "POST",
      `/v1/agents/${encodeURIComponent(agentId)}/limits/${encodeURIComponent(limitId)}/start`,
      { userId, body: input ?? {} }
    );
  }

  async updateLimit(
    userId: string,
    agentId: string,
    limitId: string,
    input: UpdateLimitInput
  ): Promise<Agent> {
    return this.request<Agent>(
      "PUT",
      `/v1/agents/${encodeURIComponent(agentId)}/limits/${encodeURIComponent(limitId)}`,
      { userId, body: input }
    );
  }

  async listNotifications(userId: string, cursor?: string): Promise<NotificationsPage> {
    const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
    return this.request<NotificationsPage>("GET", `/v1/notifications${query}`, { userId });
  }

  async markNotificationRead(userId: string, notificationId: string): Promise<void> {
    await this.request<void>(
      "POST",
      `/v1/notifications/${encodeURIComponent(notificationId)}/read`,
      { userId }
    );
  }

  async markAllNotificationsRead(userId: string): Promise<void> {
    await this.request<void>("POST", "/v1/notifications/read-all", { userId });
  }

  async clearNotifications(userId: string): Promise<void> {
    await this.request<void>("DELETE", "/v1/notifications", { userId });
  }

  async getPreferences(userId: string): Promise<Preferences> {
    return this.request<Preferences>("GET", "/v1/preferences", { userId });
  }

  async updatePreferences(userId: string, input: Preferences): Promise<Preferences> {
    return this.request<Preferences>("PUT", "/v1/preferences", { userId, body: input });
  }

  async updateRecipient(userId: string, input: UpdateRecipientInput): Promise<void> {
    await this.request<void>("PUT", "/v1/recipient", { userId, body: input });
  }

  async listWidgets(userId: string): Promise<Widget[]> {
    return this.request<Widget[]>("GET", "/v1/widgets", { userId });
  }

  async createWidget(userId: string, input: CreateWidgetInput): Promise<Widget> {
    return this.request<Widget>("POST", "/v1/widgets", { userId, body: input });
  }

  async deleteWidget(userId: string, widgetId: string): Promise<void> {
    await this.request<void>("DELETE", `/v1/widgets/${encodeURIComponent(widgetId)}`, { userId });
  }

  async getPublicWidget(token: string): Promise<PublicWidget> {
    return this.request<PublicWidget>("GET", `/v1/public/widgets/${encodeURIComponent(token)}`);
  }

  async unsubscribe(token: string): Promise<void> {
    await this.request<void>("POST", "/v1/public/unsubscribe", { body: { token } });
  }

  async deleteAccount(userId: string): Promise<void> {
    await this.request<void>("DELETE", "/v1/account", { userId });
  }
}
