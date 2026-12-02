import {
  ListSkeleton,
  PageHeaderSkeleton,
  StatGridSkeleton,
} from "@/components/ui/skeletons";

export default function AdminLoading() {
  return (
    <>
      <PageHeaderSkeleton />
      <StatGridSkeleton
        count={4}
        className="grid grid-cols-2 gap-4 xl:grid-cols-4"
      />
      <ListSkeleton rows={4} />
    </>
  );
}
