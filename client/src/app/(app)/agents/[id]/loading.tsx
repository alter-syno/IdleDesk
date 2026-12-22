import { Skeleton } from "@/Components/Ui/Skeleton";

export default function AgentDetailLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Skeleton className="h-7 w-52" />
      <Skeleton className="h-44 w-full rounded-[20px]" />
      <Skeleton className="h-44 w-full rounded-[20px]" />
    </div>
  );
}
