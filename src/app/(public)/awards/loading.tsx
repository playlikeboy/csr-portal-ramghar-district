import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function AwardsLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-36 rounded-none" />
        <Skeleton shape="text" className="h-8 w-72 rounded-none" />
      </div>
      <div className="flex gap-2">
        {Array.from({length: 3}).map((_, i) => (
          <Skeleton key={i} className="h-8 w-28 rounded-none" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({length: 4}).map((_, i) => (
          <div key={i} className="space-y-3 border border-border-button-default bg-background-primary-default p-5">
            <Skeleton className="h-5 w-32 rounded-none" />
            <Skeleton shape="text" className="h-6 w-4/5 rounded-none" />
            <SkeletonText lines={3} />
          </div>
        ))}
      </div>
    </div>
  );
}
