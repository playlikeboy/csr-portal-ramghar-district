import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function WorkspaceLoading() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 p-4 sm:p-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-7 w-64 rounded-none" />
        <Skeleton shape="text" className="h-4 w-96 rounded-none" />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({length: 6}).map((_, i) => (
          <div key={i} className="space-y-2 border border-border-button-default bg-background-primary-default p-4">
            <Skeleton shape="text" className="h-3.5 w-24 rounded-none" />
            <Skeleton shape="text" className="h-7 w-20 rounded-none" />
            <Skeleton shape="text" className="h-3 w-32 rounded-none" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-none" />
        <Skeleton className="h-72 w-full rounded-none" />
      </div>
      <div className="border border-border-button-default bg-background-primary-default p-5">
        <SkeletonText lines={4} />
      </div>
    </div>
  );
}
