'use client';

import {useState, type ReactNode} from 'react';
import {RiArrowDownSLine, RiArrowUpSLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';

export function CollapsibleSection({
  title,
  description,
  defaultOpen = false,
  children,
}: {
  title: string;
  description?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className="min-w-0 border border-border-button-default bg-background-primary-default">
      <div className="flex flex-col gap-3 p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:p-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="break-words text-headline-medium text-text-primary">{title}</h2>
          {description ? <p className="break-words text-body-2-regular text-text-secondary">{description}</p> : null}
        </div>
        <Button
          size="small"
          variant="secondary"
          trailingIcon={open ? RiArrowUpSLine : RiArrowDownSLine}
          onClick={() => setOpen((v) => !v)}
          className="w-full sm:w-auto"
        >
          {open ? 'Hide' : 'Show'}
        </Button>
      </div>
      {open ? <div className="min-w-0 border-t border-separator-border p-3 sm:p-4">{children}</div> : null}
    </section>
  );
}
