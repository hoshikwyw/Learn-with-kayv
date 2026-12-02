import {
  CardGridSkeleton,
  PageHeaderSkeleton,
  StatGridSkeleton,
} from "@/components/ui/skeletons";

export default function TeacherLoading() {
  return (
    <>
      <PageHeaderSkeleton action />
      <StatGridSkeleton count={3} className="grid gap-4 sm:grid-cols-3" />
      <CardGridSkeleton
        count={3}
        cover
        lines={1}
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      />
    </>
  );
}
