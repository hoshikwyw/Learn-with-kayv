import { ListSkeleton, PageHeaderSkeleton } from "@/components/ui/skeletons";

export default function StudentGradesLoading() {
  return (
    <>
      <PageHeaderSkeleton />
      <div className="grid items-start gap-6 xl:grid-cols-2">
        <ListSkeleton rows={3} avatar={false} />
        <ListSkeleton rows={3} avatar={false} />
      </div>
    </>
  );
}
