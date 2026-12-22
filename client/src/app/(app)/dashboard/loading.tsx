import { Skeleton } from "@/Components/Ui/Skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-40" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-9 w-28" />
      </div>
      <Skeleton className="h-44 w-full rounded-[20px]" />
      <div className="space-y-2">
        <Skeleton className="h-14 w-full rounded-[12px]" />
        <Skeleton className="h-14 w-full rounded-[12px]" />
        <Skeleton className="h-14 w-full rounded-[12px]" />
      </div>
    </div>
  );
}
