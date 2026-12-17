export default function ProjectDetailLoading() {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 sm:px-6">
      <div className="h-4 w-56 animate-pulse bg-neutral-200" />
      <div className="space-y-4 border border-separator-border bg-background-primary-default p-6">
        <div className="flex gap-2">
          <div className="h-6 w-28 animate-pulse bg-neutral-200" />
          <div className="h-6 w-32 animate-pulse bg-neutral-100" />
        </div>
        <div className="h-9 w-4/5 animate-pulse bg-neutral-200" />
        <div className="h-4 w-2/3 animate-pulse bg-neutral-100" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="h-40 animate-pulse border border-separator-border bg-neutral-100" />
          <div className="h-56 animate-pulse border border-separator-border bg-neutral-100" />
        </div>
        <div className="space-y-4">
          <div className="h-48 animate-pulse border border-separator-border bg-neutral-100" />
          <div className="h-36 animate-pulse border border-separator-border bg-neutral-100" />
        </div>
      </div>
    </div>
  );
}
