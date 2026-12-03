import { Skeleton } from "@/components/ui/skeleton";

export default function PublicCourseDetailLoading() {
  return (
    <>
      <div className="bg-sidebar">
        <div className="mx-auto w-full max-w-7xl px-6 pb-12 pt-6 md:pb-16">
          <Skeleton className="h-5 w-28" />
          <div className="mt-6 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <Skeleton className="h-5 w-20" />
              <Skeleton className="mt-3 h-12 w-4/5" />
              <Skeleton className="mt-5 h-5 w-full max-w-xl" />
              <Skeleton className="mt-3 h-5 w-3/4 max-w-xl" />
              <Skeleton className="mt-8 h-12 w-40" />
            </div>
            <Skeleton className="aspect-[16/9] w-full rounded-2xl" />
          </div>
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-7xl gap-12 px-6 py-12 md:grid-cols-2 md:py-16">
        {[0, 1].map((i) => (
          <div key={i} className="space-y-4">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ))}
      </div>
    </>
  );
}
