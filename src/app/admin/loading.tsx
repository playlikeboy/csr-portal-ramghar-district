import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function AdminLoading() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 sm:p-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-7 w-64 rounded-none" />
        <Skeleton shape="text" className="h-4 w-96 rounded-none" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({length: 4}).map((_, i) => (
          <div key={i} className="space-y-2 border border-border-button-default bg-background-primary-default p-4">
            <Skeleton shape="text" className="h-3.5 w-24 rounded-none" />
            <Skeleton shape="text" className="h-7 w-20 rounded-none" />
          </div>
        ))}
      </div>
      <div className="border border-border-button-default bg-background-primary-default p-5">
        <SkeletonText lines={5} />
      </div>
    </div>
  );
}
