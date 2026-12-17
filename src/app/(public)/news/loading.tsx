import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function NewsLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-36 rounded-none" />
        <Skeleton shape="text" className="h-8 w-64 rounded-none" />
      </div>
      <div className="flex gap-2">
        {Array.from({length: 5}).map((_, i) => (
          <Skeleton key={i} className="h-8 w-24 rounded-none" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({length: 4}).map((_, i) => (
          <div key={i} className="space-y-3 border border-border-button-default bg-background-primary-default p-5">
            <Skeleton className="h-5 w-28 rounded-none" />
            <Skeleton shape="text" className="h-6 w-3/4 rounded-none" />
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
    </div>
  );
}
