import {Skeleton} from '@/components/base/skeleton/skeleton';

export default function ImpactLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-40 rounded-none" />
        <Skeleton shape="text" className="h-8 w-72 rounded-none" />
      </div>
      <Skeleton className="h-28 w-full rounded-none" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({length: 4}).map((_, i) => (
          <div key={i} className="space-y-2 border border-border-button-default bg-background-primary-default p-4">
            <Skeleton shape="text" className="h-4 w-28 rounded-none" />
            <Skeleton shape="text" className="h-8 w-24 rounded-none" />
            <Skeleton shape="text" className="h-3 w-36 rounded-none" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 w-full rounded-none" />
        <Skeleton className="h-72 w-full rounded-none" />
      </div>
      <Skeleton className="h-64 w-full rounded-none" />
    </div>
  );
}
