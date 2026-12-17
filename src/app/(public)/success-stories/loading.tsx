import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function SuccessStoriesLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-44 rounded-none" />
        <Skeleton shape="text" className="h-8 w-64 rounded-none" />
        <Skeleton shape="text" className="h-4 w-96 rounded-none" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({length: 4}).map((_, i) => (
          <div key={i} className="space-y-2 border border-border-button-default bg-background-primary-default p-4">
            <Skeleton shape="text" className="h-3.5 w-28 rounded-none" />
            <Skeleton shape="text" className="h-7 w-20 rounded-none" />
            <Skeleton shape="text" className="h-3 w-36 rounded-none" />
          </div>
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-none" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({length: 3}).map((_, i) => (
          <div key={i} className="flex flex-col gap-3 border border-border-button-default bg-background-primary-default p-4">
            <Skeleton className="aspect-[16/10] w-full rounded-none" />
            <SkeletonText lines={3} />
          </div>
        ))}
      </div>
    </div>
  );
}
