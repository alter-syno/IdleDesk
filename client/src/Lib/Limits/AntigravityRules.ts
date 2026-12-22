import type { Agent, Limit, PresetPlan } from "@/Types/Contract";

export const ANTIGRAVITY_PRESET_KEY = "antigravity";

export const ANTIGRAVITY_PLANS: PresetPlan[] = [
  {
    key: "free",
    label: "Free",
    limits: [
      {
        type: "WEEKLY",
        scope: "Gemini models",
        anchor: "FIXED",
        windowMinutes: null,
        optional: false,
      },
    ],
  },
  {
    key: "ai-plus",
    label: "Google AI Plus",
    limits: [
      {
        type: "WEEKLY",
        scope: "Gemini models",
        anchor: "FIXED",
        windowMinutes: null,
        optional: false,
      },
    ],
  },
  {
    key: "ai-pro",
    label: "Google AI Pro",
    limits: [
      {
        type: "FIVE_HOUR",
        scope: "Gemini models",
        anchor: "FIRST_USE",
        windowMinutes: 300,
        optional: false,
      },
      {
        type: "WEEKLY",
        scope: "Gemini models",
        anchor: "FIXED",
        windowMinutes: null,
        optional: false,
      },
      {
        type: "FIVE_HOUR",
        scope: "Claude & GPT models",
        anchor: "FIRST_USE",
        windowMinutes: 300,
        optional: false,
      },
      {
        type: "WEEKLY",
        scope: "Claude & GPT models",
        anchor: "FIXED",
        windowMinutes: null,
        optional: false,
      },
    ],
  },
  {
    key: "ai-ultra",
    label: "Google AI Ultra",
    limits: [
      {
        type: "FIVE_HOUR",
        scope: "Gemini models",
        anchor: "FIRST_USE",
        windowMinutes: 300,
        optional: false,
      },
      {
        type: "WEEKLY",
        scope: "Gemini models",
        anchor: "FIXED",
        windowMinutes: null,
        optional: false,
      },
      {
        type: "FIVE_HOUR",
        scope: "Claude & GPT models",
        anchor: "FIRST_USE",
        windowMinutes: 300,
        optional: false,
      },
      {
        type: "WEEKLY",
        scope: "Claude & GPT models",
        anchor: "FIXED",
        windowMinutes: null,
        optional: false,
      },
    ],
  },
];

export function isFreeAntigravityPlan(planKey: string): boolean {
  const normalized = planKey.toLowerCase();
  return normalized === "free" || normalized === "ai-plus";
}

export function migrateAntigravityAgent(agent: Agent): Agent {
  if (agent.presetKey !== ANTIGRAVITY_PRESET_KEY) {
    return agent;
  }

  let plan = agent.plan;
  if (plan === "standard") {
    plan = "ai-pro";
  }

  const planSpec = ANTIGRAVITY_PLANS.find((p) => p.key === plan) ?? ANTIGRAVITY_PLANS[0];
  const migratedLimits: Limit[] = [];

  for (let idx = 0; idx < planSpec.limits.length; idx++) {
    const spec = planSpec.limits[idx];
    const exactMatch = agent.limits.find((l) => l.type === spec.type && l.scope === spec.scope);
    const legacyMatch =
      exactMatch ??
      (spec.scope === "Gemini models"
        ? agent.limits.find(
            (l) =>
              l.type === spec.type &&
              (l.scope === "Quota" ||
                l.scope === "Weekly pool" ||
                l.scope === "Gemini" ||
                l.scope === "")
          )
        : spec.scope === "Claude & GPT models"
          ? agent.limits.find((l) => l.type === spec.type && l.scope === "Claude/GPT")
          : undefined);

    if (legacyMatch) {
      migratedLimits.push({
        ...legacyMatch,
        scope: spec.scope,
        anchor: spec.anchor,
        windowMinutes: spec.windowMinutes,
      });
    } else {
      migratedLimits.push({
        id: `lim_${agent.id}_${idx}`,
        type: spec.type,
        scope: spec.scope,
        anchor: spec.anchor,
        windowMinutes: spec.windowMinutes,
        nextResetAt: null,
        status: "READY",
        alertsEnabled: true,
      });
    }
  }

  return {
    ...agent,
    plan,
    limits: migratedLimits,
  };
}
