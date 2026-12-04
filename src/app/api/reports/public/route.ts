import {NextResponse} from 'next/server';
import {parseAnalyticsFilters} from '@/server/services/analytics';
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
  const filters = parseAnalyticsFilters(Object.fromEntries(url.searchParams));
  // Status filters can only narrow within public statuses (enforced by publicOnly in buildReport).
  const table = await buildReport(report, filters, {publicOnly: true});
  table.title = `${table.title} (public listing)`;
  table.notes = ['Only projects approved and published to the public directory are included. Internal proposals, reviews and restricted documents are excluded.', ...table.notes];
  return renderReport(table, format, `ramgarh-csr-public-${report}`);
}
