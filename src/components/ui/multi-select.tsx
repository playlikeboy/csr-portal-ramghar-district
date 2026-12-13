'use client';

import {useMemo, useState} from 'react';
import {RiArrowDownSLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Popover, PopoverTrigger} from '@/components/base/popover/popover';
import {SearchField} from '@/components/base/search-field/search-field';
import {ScrollFade, useScrollFade} from '@/components/foundations/scroll-fade/scroll-fade';
import {cx} from '@/utils/cx';

export interface MultiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export function MultiSelect({
  label,
  options,
  value,
  onChange,
  hasSearch,
  isDisabled,
  className,
}: {
  label: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  hasSearch?: boolean;
  isDisabled?: boolean;
  className?: string;
}) {
  const [query, setQuery] = useState('');
  const fade = useScrollFade();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  const summary = value.length === 0 ? label : `${label} (${value.length})`;

  const toggle = (val: string, checked: boolean) => {
    if (checked) onChange([...value, val]);
    else onChange(value.filter((v) => v !== val));
  };

  return (
    <PopoverTrigger>
      <Button
        variant="secondary"
        size="small"
        trailingIcon={RiArrowDownSLine}
        disabled={isDisabled}
        className={cx('justify-between', className)}
      >
        <span className="truncate">{summary}</span>
      </Button>
      <Popover placement="bottom start" className="w-72" dialogClassName="p-2 gap-2">
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-caption-1-semibold text-text-secondary">{label}</span>
          {value.length > 0 ? (
            <button
              type="button"
              onClick={() => onChange([])}
              className="cursor-pointer text-caption-1-medium text-accent-600 hover:underline"
            >
              Clear
            </button>
          ) : null}
        </div>
        {hasSearch || options.length > 8 ? (
          <SearchField
            size="small"
            aria-label={`Search ${label}`}
            placeholder={`Search ${label.toLowerCase()}…`}
            value={query}
            onChange={setQuery}
          />
        ) : null}
        <div className="relative flex min-h-0 flex-col">
          <div onScroll={fade.onScroll} className="flex max-h-60 flex-col gap-1 overflow-y-auto p-1">
            {filtered.length === 0 ? (
              <p className="px-2 py-3 text-body-2-regular text-text-tertiary">No matching options</p>
            ) : (
              filtered.map((opt) => (
                <div key={opt.value} className="rounded-lg px-1.5 py-1 hover:bg-background-secondary-hover">
                  <Checkbox
                    size="sm"
                    isSelected={value.includes(opt.value)}
                    isDisabled={opt.disabled}
                    onChange={(checked) => toggle(opt.value, checked)}
                  >
                    <span className="truncate text-body-2-regular">{opt.label}</span>
                  </Checkbox>
                </div>
              ))
            )}
          </div>
          <ScrollFade progress={fade.progress} />
        </div>
      </Popover>
    </PopoverTrigger>
  );
}
