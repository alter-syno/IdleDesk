import { redirect } from "next/navigation";
import { auth } from "@/Lib/Auth/Config";
import { prisma } from "@/Lib/Database/Prisma";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  image: string;
  lastReauthAt: number;
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  return {
    id: session.user.id,
    email: session.user.email ?? "",
    name: session.user.name ?? "",
    image: session.user.image ?? "",
    lastReauthAt: (session as { lastReauthAt?: number }).lastReauthAt ?? 0,
  };
}

export async function requireSessionUser(): Promise<AuthenticatedUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect("/sign-in");
  }
  return user;
}

export async function hasPasswordAuth(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true },
  });
  return Boolean(user?.passwordHash);
}
