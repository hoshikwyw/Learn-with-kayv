import { ListSkeleton, PageHeaderSkeleton } from "@/components/ui/skeletons";

export default function AdminNewsLoading() {
  return (
    <>
      <PageHeaderSkeleton action />
      <ListSkeleton rows={5} avatar={false} />
    </>
  );
}
