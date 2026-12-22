import { Skeleton } from "@/Components/Ui/Skeleton";

export default function NotificationsLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Skeleton className="h-7 w-40" />
      <Skeleton className="h-64 w-full rounded-[20px]" />
    </div>
  );
}
