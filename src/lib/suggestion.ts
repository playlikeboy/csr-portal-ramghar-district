import {BLOCK_OFFICERS} from './district-profile';

export interface SuggestionText {
  block: string;
  sector: string;
  village?: string | null;
  need: string;
}

export const SUGGESTION_SUBJECT = 'SUGGESTION';

/** The six blocks, by English name with the Hindi name. */
export const SUGGESTION_BLOCKS: readonly {name: string; nameHi: string}[] = BLOCK_OFFICERS.map((b) => ({name: b.block, nameHi: b.blockHi}));

export const isSuggestionBlock = (name: string | null | undefined): name is string => SUGGESTION_BLOCKS.some((b) => b.name === name);

/** How a citizen's suggestion reads in the CSR Cell inbox. */
export function suggestionMessage({block, sector, village, need}: SuggestionText): string {
  const place = village ? `${village}, ${block} block` : `${block} block`;
  return `Place: ${place}\nSector: ${sector}\n\n${need}`;
}
