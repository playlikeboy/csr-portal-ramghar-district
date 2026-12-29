import {eq} from 'drizzle-orm';
import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {GET} from '@/app/api/reports/public/route';
import {getDb, schema} from '@/server/db';
import {createDirectProject} from '@/server/services/direct-projects';
import {getImpactAnalytics, parsePublicFilters} from '@/server/services/public';
import {actorFor, directProject} from './fixtures';

// Outside a Next.js request there is no cache to read through.
vi.mock('next/cache', () => ({unstable_cache: <T>(read: T) => read, revalidateTag: vi.fn(), updateTag: vi.fn(), revalidatePath: vi.fn()}));

/** A year no other test or demo project uses, long before the project is typed into the portal. */
const YEAR = '2011-12';
const TITLE = `PR-${Date.now()} old project`;
let projectId: string;

const file = async (report: string) => (await (await GET(new Request(`http://localhost/api/reports/public?report=${report}&format=csv`))).text()).split(/\r?\n/);
const cellsOf = (lines: string[], start: string) => lines.find((l) => l.replace(/"/g, '').startsWith(start))?.replace(/"/g, '').split(',');

beforeAll(async () => {
  const nodal = await actorFor('DISTRICT_CSR_NODAL_OFFICER');
  const [department] = await getDb().select().from(schema.department).limit(1);
  const [block] = await getDb().select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK')).limit(1);
  const project = directProject({title: TITLE, departmentId: department.id, blockId: block.id, financialYear: YEAR, progressBucket: 'COMPLETED', releasedAmount: 0});
  ({id: projectId} = await createDirectProject(nodal, project));
});

afterAll(async () => {
  for (const table of [schema.financialReport, schema.csrFundEntry, schema.milestone, schema.projectReview, schema.projectStatusHistory]) await getDb().delete(table).where(eq(table.projectId, projectId));
  await getDb().delete(schema.auditEvent).where(eq(schema.auditEvent.targetId, projectId));
  await getDb().delete(schema.project).where(eq(schema.project.id, projectId));
});

describe('files offered on /reports', () => {
  it('puts a project in the same year as the page, with the same sanctioned and spent money', async () => {
    const lines = await file('annual');
    const header = cellsOf(lines, 'Financial year')!;
    const row = cellsOf(lines, `FY ${YEAR}`)!;
    const cell = (label: string) => Number(row[header.indexOf(label)]);
    const onPage = (await getImpactAnalytics(parsePublicFilters({}))).summary.byYear.find((y) => y.key === YEAR)!;

    expect(onPage).toMatchObject({approved: 1, completed: 1, sanctioned: 500_000, verified: 100_000});
    expect(cell('Projects')).toBe(onPage.approved);
    expect(cell('Completed')).toBe(onPage.completed);
    expect(cell('Approved cost (INR)')).toBe(onPage.sanctioned);
    expect(cell('Expenditure verified (INR)')).toBe(onPage.verified);
  });

  it('gives the money spent on each project in the project list', async () => {
    const lines = await file('portfolio');
    expect(lines.some((l) => l.includes('Expenditure verified'))).toBe(true);
    expect(lines.find((l) => l.includes(TITLE))).toContain('100000');
  });
});
