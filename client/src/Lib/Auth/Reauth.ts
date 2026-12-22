import { verifyPassword } from "@/Lib/Auth/Password";
import { getSessionUser } from "@/Lib/Auth/Session";
import { prisma } from "@/Lib/Database/Prisma";

const OAUTH_REAUTH_WINDOW_MS = 5 * 60 * 1000;

export async function verifyReauth(
  userId: string,
  password?: string
): Promise<{ ok: boolean; reason?: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });

  if (!user) {
    return { ok: false, reason: "Account not found" };
  }

  if (user.passwordHash) {
    if (!password) {
      return { ok: false, reason: "Password confirmation is required" };
    }
    const valid = await verifyPassword(user.passwordHash, password);
    if (!valid) {
      return { ok: false, reason: "Incorrect password" };
    }
    return { ok: true };
  }

  const sessionUser = await getSessionUser();
  if (!sessionUser || sessionUser.id !== userId) {
    return { ok: false, reason: "Authentication required" };
  }

  if (Date.now() - sessionUser.lastReauthAt > OAUTH_REAUTH_WINDOW_MS) {
    return { ok: false, reason: "Please re-authenticate with Google" };
  }

  return { ok: true };
}
