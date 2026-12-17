import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function ProjectsLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-40 rounded-none" />
        <Skeleton shape="text" className="h-8 w-80 rounded-none" />
        <Skeleton shape="text" className="h-4 w-96 rounded-none" />
      </div>

      {/* Filter bar skeleton */}
      <div className="space-y-4 border border-border-button-default bg-background-primary-default p-5">
        <div className="grid gap-3 sm:grid-cols-4">
          <Skeleton className="h-10 w-full rounded-none sm:col-span-2" />
          <Skeleton className="h-10 w-full rounded-none" />
          <Skeleton className="h-10 w-full rounded-none" />
        </div>
        <div className="flex flex-wrap gap-2">
          {Array.from({length: 5}).map((_, i) => (
            <Skeleton key={i} className="h-9 w-36 rounded-none" />
          ))}
        </div>
      </div>

      {/* 6 Project card skeletons */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({length: 6}).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 border border-border-button-default bg-background-primary-default p-4">
            <Skeleton className="h-8 w-full rounded-none" />
            <div className="flex justify-between gap-2">
              <Skeleton className="h-5 w-24 rounded-none" />
              <Skeleton className="h-5 w-24 rounded-none" />
            </div>
            <Skeleton shape="text" className="h-6 w-4/5 rounded-none" />
            <SkeletonText lines={3} />
            <Skeleton className="mt-2 h-10 w-full rounded-none" />
          </div>
        ))}
      </div>
    </div>
  );
}
