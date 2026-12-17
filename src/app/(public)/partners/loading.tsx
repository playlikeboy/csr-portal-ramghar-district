import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function PartnersLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-36 rounded-none" />
        <Skeleton shape="text" className="h-8 w-72 rounded-none" />
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({length: 6}).map((_, i) => (
          <div key={i} className="space-y-3 border border-border-button-default bg-background-primary-default p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-11 w-14 rounded-none" />
              <div className="flex-1 space-y-2">
                <Skeleton shape="text" className="h-5 w-40 rounded-none" />
                <Skeleton shape="text" className="h-3 w-28 rounded-none" />
              </div>
            </div>
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
    </div>
  );
}
