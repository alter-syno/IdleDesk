import crypto from "node:crypto";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { getAgentApi } from "@/Lib/Api/Client";
import { getDefaultAvatarForUser } from "@/Lib/Auth/Avatars";
import { verifyPassword } from "@/Lib/Auth/Password";
import { getEnv, isGoogleConfigured } from "@/Lib/Config/Env";
import { prisma } from "@/Lib/Database/Prisma";
import { signInSchema } from "@/Lib/Security/Validation";

function buildUsernameBase(email: string): string {
  const prefix = email.split("@")[0] ?? "user";
  const cleaned = prefix
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 20);
  return cleaned.length >= 3 ? cleaned : `user_${cleaned}`;
}

async function generateUniqueUsername(email: string): Promise<string> {
  const base = buildUsernameBase(email);
  const existing = await prisma.user.findUnique({ where: { username: base } });
  if (!existing) {
    return base;
  }
  for (let i = 0; i < 5; i++) {
    const candidate = `${base.slice(0, 22)}_${crypto.randomBytes(3).toString("hex")}`;
    const taken = await prisma.user.findUnique({ where: { username: candidate } });
    if (!taken) {
      return candidate;
    }
  }
  return `user_${crypto.randomBytes(6).toString("hex")}`;
}

const env = getEnv();

const providers = [
  Credentials({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(rawCredentials) {
      const parsed = signInSchema.safeParse(rawCredentials);
      if (!parsed.success) {
        return null;
      }
      const { email, password } = parsed.data;
      const user = await prisma.user.findUnique({
        where: { email },
      });
      if (!user || !user.passwordHash) {
        return null;
      }
      const valid = await verifyPassword(user.passwordHash, password);
      if (!valid) {
        return null;
      }
      if (!user.emailVerified && !env.ALLOW_UNVERIFIED_SIGNUP) {
        throw new Error("EMAIL_NOT_VERIFIED");
      }
      return {
        id: user.id,
        email: user.email,
        name: user.name ?? user.username,
        username: user.username,
        image: user.image ?? getDefaultAvatarForUser(user.id),
        profileCompleted: user.profileCompleted,
        sessionVersion: user.sessionVersion,
      };
    },
  }),
  ...(isGoogleConfigured(env)
    ? [
        Google({
          clientId: env.AUTH_GOOGLE_ID ?? "",
          clientSecret: env.AUTH_GOOGLE_SECRET ?? "",
        }),
      ]
    : []),
];

export const { handlers, auth, signIn, signOut } = NextAuth({
  secret: env.AUTH_SECRET,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: {
    signIn: "/sign-in",
    error: "/sign-in",
  },
  providers,
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") {
        return true;
      }
      const emailVerified = Boolean(
        (profile as { email_verified?: boolean } | undefined)?.email_verified
      );
      if (!user.email || !emailVerified) {
        return "/sign-in?error=EmailNotVerified";
      }

      const email = user.email.toLowerCase().trim();
      const existingAccount = await prisma.account.findUnique({
        where: {
          provider_providerAccountId: {
            provider: "google",
            providerAccountId: account.providerAccountId,
          },
        },
        include: { user: true },
      });

      if (existingAccount) {
        const dbUser = existingAccount.user;
        user.id = dbUser.id;
        user.name = dbUser.name ?? dbUser.username;
        user.image = dbUser.image ?? getDefaultAvatarForUser(dbUser.id);
        (user as { sessionVersion?: number }).sessionVersion = dbUser.sessionVersion;
        return true;
      }

      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        if (existingUser.passwordHash) {
          return "/sign-in?error=LinkPasswordRequired";
        }
        await prisma.account.create({
          data: {
            userId: existingUser.id,
            type: account.type,
            provider: account.provider,
            providerAccountId: account.providerAccountId,
            refresh_token: account.refresh_token,
            access_token: account.access_token,
            expires_at: account.expires_at,
            token_type: account.token_type,
            scope: account.scope,
            id_token: account.id_token,
            session_state: typeof account.session_state === "string" ? account.session_state : null,
          },
        });
        user.id = existingUser.id;
        user.name = existingUser.name ?? existingUser.username;
        user.image = existingUser.image ?? getDefaultAvatarForUser(existingUser.id);
        (user as { sessionVersion?: number }).sessionVersion = existingUser.sessionVersion;
        return true;
      }

      if (!env.ALLOW_SIGNUP) {
        return "/sign-in?error=SignupDisabled";
      }

      const username = await generateUniqueUsername(email);
      const displayName = user.name?.trim() || username;

      const created = await prisma.$transaction(async (tx) => {
        const newUser = await tx.user.create({
          data: {
            email,
            username,
            name: displayName,
            image: user.image ?? null,
            emailVerified: new Date(),
          },
        });
        await tx.account.create({
          data: {
            userId: newUser.id,
            type: account.type,
            provider: account.provider,
            providerAccountId: account.providerAccountId,
            refresh_token: account.refresh_token,
            access_token: account.access_token,
            expires_at: account.expires_at,
            token_type: account.token_type,
            scope: account.scope,
            id_token: account.id_token,
            session_state: typeof account.session_state === "string" ? account.session_state : null,
          },
        });
        return newUser;
      });

      await getAgentApi()
        .updateRecipient(created.id, { email: created.email, displayName })
        .catch(() => {});

      user.id = created.id;
      user.name = created.name ?? created.username;
      user.image = created.image ?? getDefaultAvatarForUser(created.id);
      (user as { sessionVersion?: number }).sessionVersion = created.sessionVersion;
      return true;
    },

    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.sub = user.id;
        token.sessionVersion = (user as { sessionVersion?: number }).sessionVersion ?? 0;
        token.email = user.email;
        token.name = user.name;
        token.picture = user.image;
        token.lastReauthAt = Date.now();
        return token;
      }

      if (trigger === "update" && session) {
        const reauth = (session as { reauthenticatedAt?: number }).reauthenticatedAt;
        if (typeof reauth === "number") {
          token.lastReauthAt = reauth;
        }
      }

      if (!token.sub) {
        return null;
      }

      const dbUser = await prisma.user.findUnique({
        where: { id: token.sub },
        select: {
          sessionVersion: true,
          email: true,
          name: true,
          username: true,
          image: true,
          profileCompleted: true,
        },
      });

      if (!dbUser || dbUser.sessionVersion !== token.sessionVersion) {
        return null;
      }

      token.email = dbUser.email;
      token.name = dbUser.name;
      token.username = dbUser.username;
      token.picture = dbUser.image ?? getDefaultAvatarForUser(token.sub);
      token.profileCompleted = dbUser.profileCompleted;
      return token;
    },

    async session({ session, token }) {
      if (token?.sub && session.user) {
        session.user.id = token.sub;
        session.user.email = token.email ?? "";
        session.user.name = token.name ?? "";
        session.user.image = token.picture ?? getDefaultAvatarForUser(token.sub);
        (session.user as { username?: string }).username =
          (token.username as string | undefined) ?? "";
        (session.user as { profileCompleted?: boolean }).profileCompleted = Boolean(
          token.profileCompleted
        );
        (session as { lastReauthAt?: number }).lastReauthAt =
          (token.lastReauthAt as number | undefined) ?? 0;
      }
      return session;
    },
  },
});
