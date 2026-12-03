import { Skeleton } from "@/components/ui/skeleton";
import { CardGridSkeleton } from "@/components/ui/skeletons";

export default function PublicCoursesLoading() {
  return (
    <>
      <div className="bg-sidebar">
        <div className="mx-auto w-full max-w-7xl px-6 py-14 md:py-16">
          <Skeleton className="h-12 w-64" />
          <Skeleton className="mt-4 h-6 w-full max-w-xl" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-7xl px-6 py-12 md:py-16">
        <CardGridSkeleton
          count={6}
          cover
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        />
      </div>
    </>
  );
}
