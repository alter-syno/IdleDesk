import { redirect } from "next/navigation";
import { auth } from "@/Lib/Auth/Config";
import { prisma } from "@/Lib/Database/Prisma";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  username: string;
  image: string;
  profileCompleted: boolean;
  lastReauthAt: number;
}

export async function getSessionUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  if (!session?.user?.id) {
    return null;
  }
  const userObj = session.user as {
    id: string;
    email?: string | null;
    name?: string | null;
    username?: string;
    image?: string | null;
    profileCompleted?: boolean;
  };
  return {
    id: userObj.id,
    email: userObj.email ?? "",
    name: userObj.name ?? "",
    username: userObj.username ?? "",
    image: userObj.image ?? "",
    profileCompleted: Boolean(userObj.profileCompleted),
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
