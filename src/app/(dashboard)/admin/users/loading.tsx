import { Skeleton } from "@/components/ui/skeleton";
import { ListSkeleton, PageHeaderSkeleton } from "@/components/ui/skeletons";

export default function AdminUsersLoading() {
  return (
    <>
      <PageHeaderSkeleton action />
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Skeleton className="h-10 w-72 rounded-xl" />
          <Skeleton className="h-10 w-full sm:w-72" />
        </div>
        <ListSkeleton rows={6} />
      </div>
    </>
  );
}
