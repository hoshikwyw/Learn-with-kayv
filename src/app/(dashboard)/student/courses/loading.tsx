import { CardGridSkeleton, PageHeaderSkeleton } from "@/components/ui/skeletons";

export default function StudentCoursesLoading() {
  return (
    <>
      <PageHeaderSkeleton />
      <CardGridSkeleton
        count={6}
        cover
        className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3"
      />
    </>
  );
}
