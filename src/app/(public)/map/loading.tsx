import {Skeleton} from '@/components/base/skeleton/skeleton';
import {Spinner} from '@/components/base/spinner/spinner';

export default function MapLoading() {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 px-4 py-8 sm:px-6" aria-busy="true">
      <div className="space-y-2 border-b border-separator-border pb-4">
        <Skeleton shape="text" className="h-4 w-36 rounded-none" />
        <Skeleton shape="text" className="h-8 w-80 rounded-none" />
      </div>
      <Skeleton className="h-28 w-full rounded-none" />
      <div className="relative flex h-[520px] w-full items-center justify-center border border-border-button-default bg-background-secondary-default">
        <Skeleton className="absolute inset-0 rounded-none" />
        <div className="relative z-10 flex items-center gap-3 border border-border-button-default bg-background-primary-default px-4 py-2.5 shadow-sm">
          <Spinner size="sm" aria-hidden />
          <span className="text-body-2-medium text-text-secondary">Loading Ramgarh GIS map…</span>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {Array.from({length: 6}).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-none" />
        ))}
      </div>
    </div>
  );
}
