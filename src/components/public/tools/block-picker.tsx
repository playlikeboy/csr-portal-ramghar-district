'use client';

import {useId, useState} from 'react';
import {districtShape} from '@/components/map/block-shapes';
import {BLOCK_COLOR_VAR} from '@/components/map/colors';
import type {Locale} from '@/lib/i18n/config';
import {SUGGESTION_BLOCKS} from '@/lib/suggestion';
import {cx} from '@/utils/cx';

const SHAPE = districtShape(560, 8);

export interface BlockPickerProps {
  legend: string;
  value: string | null;
  onChange: (block: string) => void;
  locale: Locale;
  /** Id of the message that says what is wrong. */
  errorId?: string;
}

/** Picks a block by map or by name. The names are real radio buttons, so the map is only a shortcut for the mouse. */
export function BlockPicker({legend, value, onChange, locale, errorId}: BlockPickerProps) {
  const group = useId();
  const [hovered, setHovered] = useState<string | null>(null);
  const nameOf = (block: string): string => {
    const found = SUGGESTION_BLOCKS.find((b) => b.name === block);
    return locale === 'hi' ? (found?.nameHi ?? block) : block;
  };
  return (
    <fieldset className="flex min-w-0 flex-col gap-4" aria-describedby={errorId}>
      <legend className="sr-only">{legend}</legend>
      <svg viewBox={`0 0 ${SHAPE.width} ${SHAPE.height}`} className="mx-auto h-auto w-full max-w-md" aria-hidden="true">
        <path d={SHAPE.outline} transform="translate(0 7)" fill="var(--color-portal-navy)" opacity="0.18" />
        {SHAPE.blocks.map((block) => {
          const isChosen = value === block.name;
          const isLit = isChosen || hovered === block.name;
          return (
            <g key={block.name} className="cursor-pointer" onClick={() => onChange(block.name)} onPointerEnter={() => setHovered(block.name)} onPointerLeave={() => setHovered(null)}>
              <path
                d={block.path}
                fill={BLOCK_COLOR_VAR[block.name]}
                fillOpacity={isLit ? 1 : value ? 0.28 : 0.65}
                stroke="var(--color-background-primary-default)"
                strokeWidth={2}
                strokeLinejoin="round"
                className="transition-[fill-opacity] duration-200 motion-reduce:transition-none"
              />
              <text
                x={block.labelX}
                y={block.labelY}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={isChosen ? 18 : 15}
                fontWeight={700}
                fill="var(--color-text-primary)"
                stroke="var(--color-background-primary-default)"
                strokeWidth={4}
                strokeLinejoin="round"
                paintOrder="stroke"
              >
                {nameOf(block.name)}
              </text>
            </g>
          );
        })}
        <path d={SHAPE.outline} fill="none" stroke="var(--color-portal-navy)" strokeWidth={3} strokeLinejoin="round" pointerEvents="none" />
      </svg>
      <div className="flex flex-wrap justify-center gap-2">
        {SUGGESTION_BLOCKS.map((b) => (
          <label
            key={b.name}
            className={cx(
              'cursor-pointer border px-3 py-2 text-body-2-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-border-focus-ring',
              value === b.name
                ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                : 'border-border-button-default bg-background-primary-default text-text-primary hover:border-portal-active',
            )}
          >
            <input type="radio" name={group} value={b.name} checked={value === b.name} onChange={() => onChange(b.name)} className="sr-only" />
            {nameOf(b.name)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
