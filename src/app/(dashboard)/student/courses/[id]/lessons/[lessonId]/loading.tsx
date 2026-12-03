import { PageHeaderSkeleton } from "@/components/ui/skeletons";
import { Skeleton } from "@/components/ui/skeleton";

export default function StudentLessonLoading() {
  return (
    <>
      <PageHeaderSkeleton />
      <Skeleton className="aspect-video w-full max-w-4xl rounded-xl" />
      <Skeleton className="h-4 w-full max-w-prose" />
      <Skeleton className="h-4 w-2/3 max-w-prose" />
    </>
  );
}
