import {
  ListSkeleton,
  PageHeaderSkeleton,
  StatGridSkeleton,
} from "@/components/ui/skeletons";

export default function StudentLoading() {
  return (
    <>
      <PageHeaderSkeleton />
      <StatGridSkeleton count={3} className="grid gap-4 sm:grid-cols-3" />
      <div className="grid gap-6 xl:grid-cols-2">
        <ListSkeleton rows={4} avatar={false} />
        <ListSkeleton rows={4} avatar={false} />
      </div>
    </>
  );
}
