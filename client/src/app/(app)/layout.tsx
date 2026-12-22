import { Suspense } from "react";
import { AppShell } from "@/Components/Shell/AppShell";
import { Skeleton } from "@/Components/Ui/Skeleton";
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

function WorkspaceSkeleton() {
  return (
    <div className="flex min-h-screen bg-background">
      <div className="hidden w-56 border-r border-border bg-sidebar p-3 md:block space-y-4">
        <Skeleton className="h-7 w-28" />
        <div className="space-y-2">
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
      <div className="flex-1">
        <div className="h-12 border-b border-border px-4 flex items-center justify-between">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-8 w-24" />
        </div>
        <div className="mx-auto max-w-5xl p-6 space-y-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-44 w-full rounded-[20px]" />
          <Skeleton className="h-32 w-full rounded-[20px]" />
        </div>
      </div>
    </div>
  );
}

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<WorkspaceSkeleton />}>
      <AuthenticatedLayoutInner>{children}</AuthenticatedLayoutInner>
    </Suspense>
  );
}
