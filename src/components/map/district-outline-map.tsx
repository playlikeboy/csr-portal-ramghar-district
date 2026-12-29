import {districtShape} from './block-shapes';
import {BLOCK_COLOR_VAR} from './colors';

const SHAPE = districtShape(560, 8);

export interface DistrictOutlineMapProps {
  label: string;
  /** Block name shown on the map, by English name. */
  names: Readonly<Record<string, string>>;
  /** Page each block opens, with the block in its address. */
  basePath?: string;
}

/** Still map of the district and its blocks. Each block opens the project map zoomed to it, or `basePath`. Needs no script. */
export function DistrictOutlineMap({label, names, basePath = '/map'}: DistrictOutlineMapProps) {
  return (
    <svg viewBox={`0 0 ${SHAPE.width} ${SHAPE.height}`} className="h-auto w-full" role="group" aria-label={label}>
      <path d={SHAPE.outline} transform="translate(0 7)" fill="var(--color-portal-navy)" opacity="0.22" />
      {SHAPE.blocks.map((block) => (
        <a key={block.name} href={`${basePath}?block=${encodeURIComponent(block.name)}`} className="group outline-none" aria-label={names[block.name] ?? block.name}>
          <path
            d={block.path}
            fill={BLOCK_COLOR_VAR[block.name]}
            stroke="var(--color-background-primary-default)"
            strokeWidth={2}
            strokeLinejoin="round"
            className="[fill-opacity:0.72] transition-[fill-opacity] duration-200 group-hover:[fill-opacity:1] group-focus-visible:[fill-opacity:1] group-focus-visible:[stroke-width:5] group-focus-visible:[stroke:var(--color-text-primary)]"
          />
          <text
            x={block.labelX}
            y={block.labelY}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={15}
            fontWeight={700}
            fill="var(--color-text-primary)"
            stroke="var(--color-background-primary-default)"
            strokeWidth={4}
            strokeLinejoin="round"
            paintOrder="stroke"
          >
            {names[block.name] ?? block.name}
          </text>
        </a>
      ))}
      <path d={SHAPE.outline} fill="none" stroke="var(--color-portal-navy)" strokeWidth={3} strokeLinejoin="round" pointerEvents="none" />
    </svg>
  );
}
