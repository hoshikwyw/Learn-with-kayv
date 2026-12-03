import { CourseDetailSkeleton, ListSkeleton } from "@/components/ui/skeletons";

export default function StudentCourseLoading() {
  return (
    <>
      <CourseDetailSkeleton action />
      <ListSkeleton rows={5} trailing={false} />
    </>
  );
}
