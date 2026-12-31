import {SECTORS, type Sector} from '@/server/db/schema';

interface SanctionedRow {
  approvedBudget: number | null;
}

interface SectorRow extends SanctionedRow {
  sector: Sector;
  targetBeneficiaries: number | null;
}

export interface SectorTotal {
  sector: Sector;
  projects: number;
  amount: number;
  beneficiaries: number;
}

/** The amount sanctioned to one project. Every figure on the home page uses it, so its panels add up to "Total Sanctioned". */
export function sanctionedOf(row: SanctionedRow): number {
  return row.approvedBudget ?? 0;
}

/** Projects, sanctioned amount and beneficiaries of every sector, also of those without a project. */
export function sectorTotals(rows: readonly SectorRow[]): SectorTotal[] {
  return SECTORS.map((sector) => {
    const own = rows.filter((row) => row.sector === sector);
    return {
      sector,
      projects: own.length,
      amount: own.reduce((sum, row) => sum + sanctionedOf(row), 0),
      beneficiaries: own.reduce((sum, row) => sum + (row.targetBeneficiaries ?? 0), 0),
    };
  });
}
