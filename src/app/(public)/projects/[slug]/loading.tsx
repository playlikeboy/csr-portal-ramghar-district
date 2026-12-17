import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function ProjectDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <Skeleton shape="text" className="h-4 w-56 rounded-none" />
      <div className="space-y-4 border border-separator-border bg-background-primary-default p-6">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-28 rounded-none" />
          <Skeleton className="h-6 w-32 rounded-none" />
          <Skeleton className="h-6 w-24 rounded-none" />
        </div>
        <Skeleton shape="text" className="h-8 w-4/5 rounded-none" />
        <SkeletonText lines={2} />
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {Array.from({length: 7}).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-none" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <Skeleton className="h-56 w-full rounded-none" />
          <Skeleton className="h-44 w-full rounded-none" />
        </div>
        <div className="space-y-4 lg:col-span-5">
          <Skeleton className="h-60 w-full rounded-none" />
          <Skeleton className="h-48 w-full rounded-none" />
        </div>
      </div>
    </div>
  );
}
