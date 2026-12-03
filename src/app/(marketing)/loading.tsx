import { Skeleton } from "@/components/ui/skeleton";
import { CardGridSkeleton } from "@/components/ui/skeletons";

// Marketing landing page loading skeleton
export default function MarketingLoading() {
  return (
    <>
      <section className="bg-sidebar">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-6 py-14 md:py-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
          <div>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="mt-5 h-12 w-full max-w-lg" />
            <Skeleton className="mt-3 h-12 w-3/4 max-w-md" />
            <Skeleton className="mt-7 h-5 w-full max-w-xl" />
            <Skeleton className="mt-3 h-5 w-2/3 max-w-md" />
            <div className="mt-8 flex gap-3">
              <Skeleton className="h-12 w-36" />
              <Skeleton className="h-12 w-36" />
            </div>
          </div>
          <Skeleton className="h-[28rem] w-full rounded-3xl" />
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-6 py-20 md:py-24">
        <Skeleton className="mb-10 h-10 w-56" />
        <CardGridSkeleton
          count={3}
          cover
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        />
      </section>
    </>
  );
}
