import { z } from "zod";
import { getEnv } from "@/Lib/Config/Env";
import { isAllowedAvatarImage } from "@/Lib/Auth/Avatars";

const PASSWORD_MIN_LENGTH = 12;

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(128, "Password is too long");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address")
  .max(254);

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_-]{3,30}$/, "Username must be 3-30 characters (a-z, 0-9, _, -)");

export function createAvatarImageSchema(currentUserImage?: string | null) {
  const cloudName = getEnv().CLOUDINARY_CLOUD_NAME;
  return z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((value) => isAllowedAvatarImage(value, cloudName, currentUserImage), {
      message: "Invalid profile image selection",
    });
}

export const completeProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  username: usernameSchema,
  password: passwordSchema,
  image: z.string().trim().min(1, "Profile picture is required"),
});

export const signUpSchema = z.object({
  email: emailSchema,
  username: usernameSchema,
  name: z.string().trim().min(1, "Name is required").max(80),
  password: passwordSchema,
  image: z.string().trim().nullable().optional(),
});

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(128),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(128),
  newPassword: passwordSchema,
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  username: usernameSchema,
  image: z.string().trim().nullable().optional(),
});

export const reauthPasswordSchema = z.object({
  password: z.string().min(1, "Password is required").max(128),
});

export const limitTypeSchema = z.enum(["FIVE_HOUR", "WEEKLY", "MONTHLY"]);

export const createAgentSchema = z.object({
  name: z.string().trim().min(1, "Agent name is required").max(80),
  presetKey: z.string().trim().min(1).max(60),
  plan: z.string().trim().min(1).max(60),
  logoUrl: z.string().trim().url().nullable().optional().or(z.literal(null)),
  purchaseDate: z.string().datetime(),
  limits: z
    .array(
      z.object({
        type: limitTypeSchema,
        scope: z.string().trim().min(1).max(80),
        nextResetAt: z.string().datetime().nullable(),
      })
    )
    .min(1, "At least one limit is required")
    .max(10),
});

export const updateAgentSchema = createAgentSchema.partial();

export const startLimitSchema = z.object({
  startedAt: z.string().datetime().optional(),
});

export const updateLimitSchema = z.object({
  nextResetAt: z.string().datetime().nullable(),
  alertsEnabled: z.boolean(),
});

export const preferencesSchema = z.object({
  timezone: z.string().trim().min(1).max(100),
  emailEnabled: z.boolean(),
  inAppEnabled: z.boolean(),
  soonMinutes: z.object({
    FIVE_HOUR: z.number().int().min(1).max(300),
    WEEKLY: z.number().int().min(1).max(10080),
    MONTHLY: z.number().int().min(1).max(43200),
  }),
  quietHours: z
    .object({
      start: z.string().regex(/^\d{2}:\d{2}$/),
      end: z.string().regex(/^\d{2}:\d{2}$/),
    })
    .nullable(),
});

export const createWidgetSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(60),
});

export const unsubscribeSchema = z.object({
  token: z.string().min(1, "Token is required").max(512),
});
