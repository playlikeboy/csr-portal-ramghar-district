interface Relatable {
  slug: string;
  sector: string;
  blockName: string;
  publishedAt: string | null;
}

const SECTOR_WEIGHT = 2;
const BLOCK_WEIGHT = 1;

/** Projects most like `current`: same sector and block first, then same sector, then same block; newest first within each. */
export function relatedProjects<T extends Relatable>(current: Omit<Relatable, 'publishedAt'>, all: readonly T[], limit = 3): T[] {
  return all
    .filter((p) => p.slug !== current.slug)
    .map((project) => ({
      project,
      score: (project.sector === current.sector ? SECTOR_WEIGHT : 0) + (project.blockName === current.blockName ? BLOCK_WEIGHT : 0),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.project.publishedAt ?? '').localeCompare(a.project.publishedAt ?? ''))
    .slice(0, limit)
    .map((x) => x.project);
}
