import {NextResponse} from 'next/server';
import {parseAnalyticsFilters} from '@/server/services/analytics';
import {filtersToParams, parsePublicFilters, searchPublicProjects} from '@/server/services/public';
import {buildReport, isExportFormat, renderReport, type ReportType} from '@/server/services/reports';

const PUBLIC_REPORTS: ReportType[] = ['portfolio', 'block', 'sector', 'annual'];

/**
 * GET /api/reports/public?report=portfolio|block|sector|annual&format=pdf|csv|xlsx&<filters>
 * No sign-in. Only publicly listed projects (published and later stages) and public-safe columns:
 * no coordinates, no internal reviews, no restricted documents.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const report = (url.searchParams.get('report') ?? 'portfolio') as ReportType;
  const format = url.searchParams.get('format') ?? 'csv';
  if (!PUBLIC_REPORTS.includes(report)) return NextResponse.json({ok: false, error: 'This report is not available publicly.'}, {status: 404});
  if (!isExportFormat(format)) return NextResponse.json({ok: false, error: 'Format must be pdf, csv or xlsx.'}, {status: 400});
  // Apply exactly the filters of the public directory (/projects, /map, /impact), so the download matches what the
  // visitor sees: funding, schedule, progress, village, cost and beneficiary bands, FY, etc. The directory's "Download"
  // button sends `dept` as `department`; accept both.
  const sp = Object.fromEntries(url.searchParams);
  if (sp.department && !sp.dept) sp.dept = sp.department;
  const publicFilters = parsePublicFilters(sp);
  const {allMatching} = await searchPublicProjects({...publicFilters, view: 'map'});
  const listing = new Map(allMatching.map((p) => [p.id, {fy: p.fy, completed: p.schedule === 'COMPLETED'}]));
  // Status filters can only narrow within public statuses (enforced by publicOnly in buildReport).
  const table = await buildReport(report, parseAnalyticsFilters({}), {publicOnly: true, listing});
  const applied = filtersToParams(publicFilters, ['page', 'view', 'sort']);
  table.filtersText = applied.toString() ? [...applied.entries()].map(([k, v]) => `${k}: ${v}`).join(' · ') : 'All publicly listed projects';
  table.title = `${table.title} (public listing)`;
  table.notes = ['Only projects approved and published to the public directory are included. Internal proposals, reviews and restricted documents are excluded.', ...table.notes];
  return renderReport(table, format, `ramgarh-csr-public-${report}`);
}
