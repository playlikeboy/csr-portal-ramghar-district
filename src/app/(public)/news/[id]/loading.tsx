import {Skeleton, SkeletonText} from '@/components/base/skeleton/skeleton';

export default function NewsDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-48 rounded-none" />
        <Skeleton shape="text" className="h-8 w-3/4 rounded-none" />
        <Skeleton shape="text" className="h-4 w-64 rounded-none" />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <Skeleton className="h-72 w-full rounded-none" />
          <div className="border border-border-button-default bg-background-primary-default p-5">
            <SkeletonText lines={5} />
          </div>
        </div>
        <div className="space-y-4 lg:col-span-4">
          <Skeleton className="h-40 w-full rounded-none" />
          <Skeleton className="h-56 w-full rounded-none" />
        </div>
      </div>
    </div>
  );
}
