import { Skeleton } from "@/Components/Ui/Skeleton";

export function DashboardSkeleton() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <section className="rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)] space-y-4 sm:rounded-[20px] sm:p-6">
        <div className="flex w-full items-center justify-between gap-2">
          <Skeleton className="h-7 w-28" />
          <Skeleton className="h-7 w-24 rounded-[10px]" />
        </div>

        <div className="flex flex-col items-center justify-between gap-[var(--mobile-gap)] sm:gap-6 lg:flex-row">
          <div className="w-full min-w-0 space-y-3 sm:space-y-5 lg:max-w-xl">
            <div className="flex items-start gap-2.5">
              <Skeleton className="size-10 shrink-0 rounded-[12px]" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Skeleton className="h-5 w-24" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3.5 w-48 max-w-full" />
              </div>
            </div>

            <div className="flex flex-col items-center gap-3 sm:inline-flex sm:flex-row sm:items-center sm:gap-4">
              <Skeleton className="size-36 shrink-0 rounded-full sm:size-28" />
              <div className="w-full space-y-2 sm:w-auto">
                <Skeleton className="mx-auto h-8 w-44 sm:mx-0 sm:h-9 sm:w-52" />
                <Skeleton className="mx-auto h-1.5 w-44 rounded-full sm:mx-0 sm:w-52" />
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
                <Skeleton className="h-9 w-full rounded-[12px] sm:h-8 sm:w-24" />
                <Skeleton className="h-9 w-full rounded-[12px] sm:h-8 sm:w-24" />
                <Skeleton className="h-9 w-full rounded-[12px] sm:h-8 sm:w-20" />
                <Skeleton className="col-span-3 h-9 w-full rounded-[12px] sm:col-span-1 sm:h-8 sm:w-28" />
              </div>
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 flex-1 rounded-[10px] sm:max-w-[260px]" />
                <Skeleton className="h-8 w-28 shrink-0 rounded-[10px]" />
              </div>
            </div>
          </div>

          <div className="hidden sm:flex flex-col items-center gap-3">
            <Skeleton className="size-[220px] rounded-full" />
            <Skeleton className="h-4 w-44" />
            <div className="flex gap-1.5">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-[var(--mobile-gap)] lg:grid-cols-4">
        {[1, 2, 3, 4].map((card) => (
          <div
            key={card}
            className="min-h-[88px] rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)] space-y-2"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="size-3.5 rounded-full" />
            </div>
            <Skeleton className="h-7 w-14" />
          </div>
        ))}
      </section>

      <section className="rounded-[20px] border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
          <Skeleton className="h-8 w-36 rounded-[12px]" />
        </div>
        <div className="space-y-2 md:hidden">
          {[1, 2].map((row) => (
            <div
              key={row}
              className="flex items-center justify-between gap-2.5 rounded-[12px] border border-border bg-secondary/40 px-3 py-2.5"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <Skeleton className="size-7 shrink-0 rounded-[8px]" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-24" />
                  <Skeleton className="h-3 w-36" />
                </div>
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          ))}
        </div>
        <div className="hidden space-y-2.5 md:block">
          {[1, 2].map((row) => (
            <div key={row} className="grid grid-cols-[160px_1fr] items-center gap-3">
              <div className="flex items-center gap-2">
                <Skeleton className="size-7 rounded-[8px]" />
                <Skeleton className="h-4 w-24" />
              </div>
              <Skeleton className="h-10 w-full rounded-[12px]" />
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-28" />
          </div>
          <div className="divide-y divide-border rounded-[var(--mobile-card-radius)] border border-border bg-card overflow-hidden sm:rounded-[20px]">
            {[1, 2, 3].map((row) => (
              <div
                key={row}
                className="flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3"
              >
                <div className="flex items-start gap-2.5 sm:items-center sm:gap-3">
                  <Skeleton className="size-7 shrink-0 rounded-full" />
                  <Skeleton className="size-7 shrink-0 rounded-[8px]" />
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Skeleton className="h-4 w-24" />
                      <Skeleton className="h-5 w-14 rounded-full" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                    <Skeleton className="h-3 w-44" />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-2 pl-9 sm:justify-end sm:pl-0">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-8 w-24 rounded-[10px]" />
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
            <Skeleton className="h-3 w-3/5" />
          </div>
        </div>
      </div>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-3.5 w-64 max-w-full" />
          </div>
          <Skeleton className="h-8 w-36 rounded-[12px]" />
        </div>
        <div className="grid grid-cols-1 gap-[var(--mobile-gap)] sm:gap-4 lg:grid-cols-2">
          {[1, 2, 3, 4].map((chart) => (
            <div
              key={chart}
              className="rounded-[var(--mobile-card-radius)] border border-border bg-card p-[var(--mobile-card-pad)] space-y-3 sm:rounded-[20px]"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="size-3.5 rounded-full" />
              </div>
              <Skeleton className="h-48 w-full rounded-[12px]" />
            </div>
          ))}
        </div>
        <div className="rounded-[var(--mobile-card-radius)] border border-border bg-card p-4 space-y-3 sm:rounded-[20px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="h-4 w-40" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-8 w-24 rounded-[10px]" />
              <Skeleton className="h-8 w-24 rounded-[10px]" />
              <Skeleton className="h-8 w-24 rounded-[10px]" />
            </div>
          </div>
          <Skeleton className="h-10 w-full rounded-[10px]" />
          <Skeleton className="h-10 w-full rounded-[10px]" />
        </div>
      </section>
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
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-col gap-3 rounded-[16px] border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="size-8 shrink-0 rounded-[10px]" />
          <Skeleton className="size-10 shrink-0 rounded-[12px]" />
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-5 w-14 rounded-full" />
            </div>
            <Skeleton className="h-3.5 w-44" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <Skeleton className="h-8 w-full rounded-[12px] sm:w-24" />
          <Skeleton className="h-8 w-full rounded-[12px] sm:w-20" />
        </div>
      </div>

      <Skeleton className="h-12 w-full rounded-[12px]" />

      <div className="divide-y divide-border rounded-[16px] border border-border bg-card overflow-hidden">
        {[1, 2, 3].map((row) => (
          <div key={row} className="p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-3.5 w-40" />
              </div>
              <Skeleton className="h-5 w-20" />
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <div className="flex gap-2">
                <Skeleton className="h-8 w-28 rounded-[10px]" />
                <Skeleton className="h-8 w-20 rounded-[10px]" />
              </div>
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AgentWizardSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-4 w-48" />
        </div>
        <div className="flex items-center gap-1.5">
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-7 rounded-full" />
          <Skeleton className="size-7 rounded-full" />
        </div>
      </div>

      <div className="rounded-[16px] border border-border bg-card p-4 sm:p-5 space-y-4">
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3.5 w-64 max-w-full" />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-11 w-full rounded-[12px]" />
          ))}
        </div>
        <div className="space-y-2">
          <Skeleton className="h-4 w-20" />
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[1, 2, 3].map((plan) => (
              <Skeleton key={plan} className="h-14 w-full rounded-[12px]" />
            ))}
          </div>
        </div>
        <div className="flex justify-end pt-1">
          <Skeleton className="h-8 w-20 rounded-[12px]" />
        </div>
      </div>
    </div>
  );
}
