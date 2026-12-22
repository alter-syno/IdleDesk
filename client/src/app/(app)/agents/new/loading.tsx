import { Skeleton } from "@/Components/Ui/Skeleton";

export default function NewAgentLoading() {
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <Skeleton className="h-7 w-44" />
      <Skeleton className="h-72 w-full rounded-[20px]" />
    </div>
  );
}
