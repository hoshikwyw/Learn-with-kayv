import { Skeleton } from "@/components/ui/skeleton";
import { FormSkeleton, PageHeaderSkeleton } from "@/components/ui/skeletons";

export default function AdminContentLoading() {
  return (
    <>
      <PageHeaderSkeleton />

      {/* Hero / About / Courses / Teachers / News tabs */}
      <Skeleton className="h-10 w-full max-w-md rounded-xl" />

      <FormSkeleton fields={3} className="max-w-2xl" />
    </>
  );
}
