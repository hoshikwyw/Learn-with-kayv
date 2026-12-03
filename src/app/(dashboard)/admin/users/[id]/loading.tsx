import { Skeleton } from "@/components/ui/skeleton";
import { ListSkeleton } from "@/components/ui/skeletons";

export default function AdminUserDetailLoading() {
  return (
    <>
      <Skeleton className="h-8 w-28" />
      <div className="flex items-center gap-5">
        <Skeleton className="size-20 shrink-0 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-56" />
        </div>
      </div>
      <ListSkeleton rows={4} avatar={false} />
    </>
  );
}
