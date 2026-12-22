import { Skeleton } from "@/Components/Ui/Skeleton";

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Skeleton className="h-8 w-36 sm:w-44" />
          <Skeleton className="h-4 w-56 sm:w-72" />
        </div>
        <Skeleton className="h-9 w-28 rounded-[12px]" />
      </div>

      <div className="rounded-[20px] border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-8 w-32 rounded-[12px]" />
        </div>
        <div className="space-y-2.5">
          {[1, 2, 3].map((row) => (
            <div
              key={row}
              className="grid grid-cols-1 gap-2 sm:grid-cols-[160px_1fr] sm:items-center sm:gap-3"
            >
              <div className="flex items-center gap-2">
                <Skeleton className="size-6 rounded-full" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-10 w-full rounded-[12px]" />
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>
          <div className="divide-y divide-border rounded-[20px] border border-border bg-card overflow-hidden">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <Skeleton className="size-7 rounded-full" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32 sm:w-44" />
                    <Skeleton className="h-3.5 w-40 sm:w-56" />
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <Skeleton className="h-7 w-14 rounded-[8px]" />
                  <Skeleton className="size-7 rounded-[8px]" />
                  <Skeleton className="size-7 rounded-[8px]" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-4 w-14" />
          </div>
          <div className="rounded-[20px] border border-border bg-card p-4 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function EmbedsSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-44" />
        <Skeleton className="h-4 w-64 sm:w-96" />
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-3">
        <Skeleton className="h-4 w-36" />
        <div className="flex flex-col gap-2 sm:flex-row">
          <Skeleton className="h-9 flex-1 rounded-[8px]" />
          <Skeleton className="h-9 w-full sm:w-24 rounded-[12px]" />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="divide-y divide-border">
          {[1, 2].map((row) => (
            <div key={row} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-3.5 w-24" />
              </div>
              <Skeleton className="h-8 w-20 rounded-[12px]" />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-9 w-full rounded-[8px]" />
          <Skeleton className="h-9 w-full rounded-[8px]" />
        </div>
        <Skeleton className="h-56 w-full rounded-[12px]" />
      </div>
    </div>
  );
}

export function NotificationsSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-60" />
      </div>
      <div className="divide-y divide-border rounded-lg border border-border bg-card overflow-hidden">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-14 rounded-full" />
                <Skeleton className="h-5 w-16 rounded-full" />
              </div>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-40" />
            </div>
            <Skeleton className="h-8 w-24 rounded-[12px]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-2">
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-4 w-64 sm:w-80" />
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <Skeleton className="h-5 w-24" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-full rounded-[8px]" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-full rounded-[8px]" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-9 w-full rounded-[8px]" />
        </div>
        <div className="flex items-center gap-4 pt-2">
          <Skeleton className="size-16 rounded-full shrink-0" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-8 w-44 rounded-[12px]" />
          </div>
        </div>
        <div className="flex justify-end">
          <Skeleton className="h-9 w-28 rounded-[12px]" />
        </div>
      </div>

      <div className="rounded-lg border border-border bg-card p-5 space-y-4">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-9 w-full rounded-[8px]" />
        <div className="flex items-center justify-between py-1">
          <div className="space-y-1">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="h-5 w-9 rounded-full" />
        </div>
        <div className="flex items-center justify-between py-1">
          <div className="space-y-1">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="h-5 w-9 rounded-full" />
        </div>
        <div className="flex justify-end">
          <Skeleton className="h-9 w-36 rounded-[12px]" />
        </div>
      </div>
    </div>
  );
}

export function AgentDetailSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-md" />
          <Skeleton className="size-10 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="h-4 w-24" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-20 rounded-[12px]" />
          <Skeleton className="h-8 w-20 rounded-[12px]" />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {[1, 2].map((card) => (
          <div key={card} className="rounded-lg border border-border bg-card p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3.5 w-36" />
              </div>
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-6 w-24" />
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <Skeleton className="h-8 w-28 rounded-[12px]" />
                <Skeleton className="h-8 w-20 rounded-[12px]" />
              </div>
              <Skeleton className="h-5 w-9 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AgentWizardSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <Skeleton className="h-7 w-32" />
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="flex items-center gap-1.5">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-7 rounded-full" />
        </div>
      </div>
      <div className="rounded-lg border border-border bg-card p-5 space-y-5">
        <Skeleton className="h-4 w-16" />
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-12 w-full rounded-md" />
          ))}
        </div>
        <div className="flex justify-end">
          <Skeleton className="h-9 w-20 rounded-[12px]" />
        </div>
      </div>
    </div>
  );
}
