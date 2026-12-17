import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function PublicSectionLoading() {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      {/* Hero / header shimmer */}
      <div className="space-y-3 border border-separator-border bg-background-primary-default p-6">
        <Skeleton shape="text" className="h-3.5 w-44 rounded-none" />
        <Skeleton shape="text" className="h-8 w-2/3 rounded-none" />
        <SkeletonText lines={2} />
      </div>

      {/* KPI strip skeleton */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {Array.from({length: 5}).map((_, idx) => (
          <div key={idx} className="space-y-2.5 border border-separator-border border-t-2 border-t-portal-panel-header bg-background-primary-default p-4">
            <Skeleton shape="text" className="h-3.5 w-24 rounded-none" />
            <Skeleton shape="text" className="h-8 w-20 rounded-none" />
            <Skeleton shape="text" className="h-3 w-32 rounded-none" />
          </div>
        ))}
      </div>

      {/* Analytics / content panels skeleton */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 border border-separator-border bg-background-primary-default p-5">
          <Skeleton shape="text" className="h-5 w-48 rounded-none" />
          <Skeleton className="h-64 w-full rounded-none" />
        </div>
        <div className="space-y-3 border border-separator-border bg-background-primary-default p-5">
          <Skeleton shape="text" className="h-5 w-48 rounded-none" />
          <Skeleton className="h-64 w-full rounded-none" />
        </div>
      </div>
    </div>
  );
}
