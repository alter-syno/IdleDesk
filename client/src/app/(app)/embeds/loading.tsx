import { Skeleton } from "@/Components/Ui/Skeleton";

export default function EmbedsLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Skeleton className="h-7 w-44" />
      <Skeleton className="h-28 w-full rounded-[20px]" />
      <Skeleton className="h-40 w-full rounded-[20px]" />
      <Skeleton className="h-80 w-full rounded-[20px]" />
    </div>
  );
}
