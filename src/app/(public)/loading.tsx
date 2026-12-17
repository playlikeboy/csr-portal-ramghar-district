export default function PublicSectionLoading() {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 sm:px-6">
      <div className="space-y-3 border border-separator-border bg-background-primary-default p-6">
        <div className="h-4 w-44 animate-pulse bg-neutral-200" />
        <div className="h-8 w-3/4 animate-pulse bg-neutral-200" />
        <div className="h-4 w-2/3 animate-pulse bg-neutral-100" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({length: 4}).map((_, idx) => (
          <div key={idx} className="space-y-2 border border-separator-border bg-background-primary-default p-4">
            <div className="h-4 w-24 animate-pulse bg-neutral-100" />
            <div className="h-7 w-20 animate-pulse bg-neutral-200" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({length: 6}).map((_, idx) => (
          <div key={idx} className="h-48 animate-pulse border border-separator-border bg-neutral-100" />
        ))}
      </div>
    </div>
  );
}
