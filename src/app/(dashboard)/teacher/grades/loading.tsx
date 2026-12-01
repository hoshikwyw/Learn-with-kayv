import {
  FormSkeleton,
  PageHeaderSkeleton,
  TableSkeleton,
} from "@/components/ui/skeletons";

/** Mirrors page.tsx: form card on the left, recent-grades table on the right. */
export default function TeacherGradesLoading() {
  return (
    <>
      <PageHeaderSkeleton />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,26rem)_1fr]">
        <FormSkeleton fields={3} />
        <TableSkeleton columns={4} rows={5} />
      </div>
    </>
  );
}
