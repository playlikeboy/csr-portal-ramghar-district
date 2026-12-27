'use client';

import type {ReactNode} from 'react';
import {RiDeleteBinLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {SearchField} from '@/components/base/search-field/search-field';
import {cx} from '@/utils/cx';

export function CmsStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 border border-border-button-default bg-background-primary-default px-3 py-2.5">
      <span className="text-caption-1-medium text-text-tertiary">{label}</span>
      <span className="font-mono text-title-3-semibold tabular-nums text-text-primary">{value}</span>
      {hint ? <span className="truncate text-caption-1-regular text-text-secondary">{hint}</span> : null}
    </div>
  );
}

export function CmsToolbar({
  search,
  onSearch,
  searchPlaceholder,
  filters,
  action,
}: {
  search: string;
  onSearch: (value: string) => void;
  searchPlaceholder: string;
  filters?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-3 border border-border-button-default bg-background-primary-default p-3 sm:p-4">
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 w-full flex-1 lg:max-w-md">
          <SearchField
            aria-label={searchPlaceholder}
            placeholder={searchPlaceholder}
            value={search}
            onChange={onSearch}
            onClear={() => onSearch('')}
            className="w-full min-w-0"
          />
        </div>
        {action ? <div className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 lg:w-auto">{action}</div> : null}
      </div>
      {filters ? <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">{filters}</div> : null}
    </div>
  );
}

export function CmsFilterPill({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'max-w-full cursor-pointer whitespace-normal border px-3 py-1.5 text-left text-caption-1-semibold transition-colors sm:whitespace-nowrap',
        active
          ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
          : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
      )}
    >
      {label}
    </button>
  );
}

export function HindiFields({children}: {children: ReactNode}) {
  return (
    <details className="min-w-0 max-w-full border border-separator-border bg-background-secondary-default px-3 py-2">
      <summary className="cursor-pointer text-body-2-medium text-text-primary">Hindi version (optional)</summary>
      <div className="mt-3 grid min-w-0 grid-cols-1 gap-3">{children}</div>
    </details>
  );
}

export function ConfirmDeleteDialog({
  open,
  title,
  description,
  pending,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  pending?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal isOpen={open} onOpenChange={(next) => !next && onCancel()} size="sm" isDismissable={!pending}>
      <ModalHeader title={title} description={description} />
      <ModalBody>
        <p className="text-body-2-regular text-text-secondary">This cannot be undone from the public portal.</p>
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full min-w-0 flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onCancel} disabled={pending}>
            Cancel
          </Button>
          <Button variant="danger" size="small" leadingIcon={RiDeleteBinLine} disabled={pending} onClick={onConfirm}>
            {pending ? 'Deleting…' : 'Delete'}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

export function CmsEditorBar({
  title,
  description,
  onBack,
  children,
}: {
  title: string;
  description?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 max-w-full flex-col gap-4">
      <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between sm:p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <button
            type="button"
            onClick={onBack}
            className="w-fit cursor-pointer text-caption-1-semibold text-portal-active hover:underline"
          >
            ← Back to list
          </button>
          <h2 className="break-words text-headline-medium text-text-primary">{title}</h2>
          {description ? <p className="break-words text-body-2-regular text-text-secondary">{description}</p> : null}
        </div>
        <div className="flex w-full min-w-0 max-w-full flex-wrap items-center gap-2 sm:w-auto">{children}</div>
      </div>
    </div>
  );
}
