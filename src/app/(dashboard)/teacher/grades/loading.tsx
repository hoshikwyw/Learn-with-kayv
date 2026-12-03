import {
  FormSkeleton,
  ListSkeleton,
  PageHeaderSkeleton,
} from "@/components/ui/skeletons";

/** Mirrors page.tsx: form card on the left, recent grades on the right. */
export default function TeacherGradesLoading() {
  return (
    <>
      <PageHeaderSkeleton />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <FormSkeleton fields={3} />
        <ListSkeleton rows={5} avatar={false} trailing={false} />
      </div>
    </>
  );
}
