import { Skeleton } from "@/components/ui/skeleton";
import {
  CourseDetailSkeleton,
  ListSkeleton,
} from "@/components/ui/skeletons";

export default function AdminCourseDetailLoading() {
  return (
    <>
      <CourseDetailSkeleton action />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem]">
        <ListSkeleton rows={5} avatar={false} />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
    </>
  );
}
