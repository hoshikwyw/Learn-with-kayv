import { CardGridSkeleton, PageHeaderSkeleton } from "@/components/ui/skeletons";

export default function StudentTimetableLoading() {
  return (
    <>
      <PageHeaderSkeleton />
      <CardGridSkeleton
        count={5}
        className="grid gap-4 md:grid-cols-2 xl:grid-cols-5"
      />
    </>
  );
}
