import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function GalleryLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-36 rounded-none" />
        <Skeleton shape="text" className="h-8 w-64 rounded-none" />
      </div>
      <Skeleton className="h-96 w-full rounded-none" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({length: 6}).map((_, i) => (
          <div key={i} className="space-y-3 border border-border-button-default bg-background-primary-default p-3">
            <Skeleton className="aspect-[16/10] w-full rounded-none" />
            <Skeleton shape="text" className="h-5 w-3/4 rounded-none" />
            <SkeletonText lines={2} />
          </div>
        ))}
      </div>
    </div>
  );
}
