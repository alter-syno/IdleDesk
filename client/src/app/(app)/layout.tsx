import { Suspense } from "react";
import { AppShell } from "@/Components/Shell/AppShell";
import { requireSessionUser } from "@/Lib/Auth/Session";
import { isCloudinaryConfigured } from "@/Lib/Config/Env";

async function AuthenticatedLayoutInner({ children }: { children: React.ReactNode }) {
  const user = await requireSessionUser();
  const cloudinaryEnabled = isCloudinaryConfigured();
  return (
    <AppShell user={user} cloudinaryEnabled={cloudinaryEnabled}>
      {children}
    </AppShell>
  );
}

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
          Loading workspace...
        </div>
      }
    >
      <AuthenticatedLayoutInner>{children}</AuthenticatedLayoutInner>
    </Suspense>
  );
}
