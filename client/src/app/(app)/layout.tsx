import { Suspense } from "react";
import { AppShell } from "@/Components/Shell/AppShell";
import { requireSessionUser } from "@/Lib/Auth/Session";

async function AuthenticatedLayoutInner({ children }: { children: React.ReactNode }) {
  const user = await requireSessionUser();
  return <AppShell user={user}>{children}</AppShell>;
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
