import 'server-only';
import {and, asc, desc, eq, inArray} from 'drizzle-orm';
import {PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage} from 'pdf-lib';
import * as XLSX from 'xlsx';
import {getDb, schema} from '../db';
import {STATUS_META} from '../workflow';
import {SECTOR_META, MILESTONE_LABEL, READINESS_LABEL, todayIST} from '@/lib/format';
import {
  aggregate,
  applyFilters,
  DATE_BASIS_LABEL,
  factDate,
  financialYear,
  fyQuarter,
  loadProjectFacts,
  MEASURES,
  type AnalyticsFilters,
  type ProjectFact,
} from './analytics';

/* ───────────────────────── Report model ───────────────────────── */

export type ColumnKind = 'text' | 'money' | 'number' | 'percent' | 'date';
export interface ReportColumn {
  key: string;
  label: string;
  kind: ColumnKind;
  width?: number; // relative width for PDF
}
export type Cell = string | number | null;
export interface ReportTable {
  title: string;
  description: string;
  columns: ReportColumn[];
  rows: Array<Record<string, Cell>>;
  totals?: Record<string, Cell>;
  notes: string[];
  filtersText: string;
  hasDemoData: boolean;
}

export const REPORT_TYPES = {
  portfolio: {title: 'Project portfolio report', description: 'Every project in scope with sector, location, status, readiness and cost categories.'},
  block: {title: 'Block-wise report', description: 'Projects, costs, beneficiaries and progress summarised by block.'},
  sector: {title: 'Sector-wise report', description: 'Projects, costs, beneficiaries and progress summarised by sector.'},
  department: {title: 'Department-wise report', description: 'Proposals and portfolio by responsible department.'},
  organization: {title: 'Organization-wise report', description: 'Partner organizations (CSR funders and implementing agencies) with their projects and reported finances.'},
  financial: {title: 'Financial report', description: 'Seven separate financial categories per project. Categories are never added together.'},
  progress: {title: 'Physical progress report', description: 'Milestones, completion and latest accepted progress update per project.'},
  impact: {title: 'Impact assessment report', description: 'Indicators with baseline, target, latest accepted actual, method and source.'},
  delayed: {title: 'Delayed projects report', description: 'Projects flagged as delayed or with overdue, incomplete milestones.'},
  quarterly: {title: 'Quarterly summary', description: 'Projects and cost categories by financial-year quarter.'},
  annual: {title: 'Annual summary', description: 'Projects and cost categories by financial year (April–March).'},
} as const;
export type ReportType = keyof typeof REPORT_TYPES;
export const isReportType = (t: string): t is ReportType => t in REPORT_TYPES;

const SUMMARY_COLUMNS: ReportColumn[] = [
  {key: 'count', label: 'Projects', kind: 'number', width: 0.7},
  {key: 'estimatedBudget', label: 'Estimated cost', kind: 'money'},
  {key: 'approvedBudget', label: 'Approved cost', kind: 'money'},
  {key: 'csrCommitment', label: 'CSR commitment', kind: 'money'},
  {key: 'fundsReleased', label: 'Funds released (reported)', kind: 'money'},
  {key: 'expenditureReported', label: 'Expenditure reported', kind: 'money'},
  {key: 'expenditureVerified', label: 'Expenditure verified', kind: 'money'},
  {key: 'targetBeneficiaries', label: 'Target beneficiaries', kind: 'number'},
  {key: 'milestoneCompletion', label: 'Milestones done', kind: 'percent', width: 0.8},
];

/** What the public pages say about a listed project, so a public file gives the same year and the same completed count. */
export interface PublicListing {
  fy: string | null;
  completed: boolean;
}
type Listing = ReadonlyMap<string, PublicListing>;

const COMPLETED_COLUMN: ReportColumn = {key: 'completed', label: 'Completed', kind: 'number', width: 0.7};
const summaryColumns = (listing?: Listing): ReportColumn[] => (listing ? [SUMMARY_COLUMNS[0], COMPLETED_COLUMN, ...SUMMARY_COLUMNS.slice(1)] : SUMMARY_COLUMNS);
const completedCell = (facts: ProjectFact[], listing?: Listing): Record<string, Cell> =>
  listing ? {completed: facts.filter((f) => listing.get(f.id)?.completed).length} : {};

const FIN_NOTE = 'Financial categories are separate measures and must not be added together. Values come from the latest non-returned financial report per project. The portal records reported figures only; it does not receive or disburse CSR funds.';
const SOURCE_NOTE = 'Source: Ramgarh CSR Connect project bank (department submissions, partner reports and district verification records).';

function summaryRows(groups: Map<string, {label: string; rows: ProjectFact[]}>, labelKey: string, listing?: Listing) {
  return [...groups.values()]
    .sort((a, b) => a.label.localeCompare(b.label))
    .map((g) => {
      const a = aggregate(g.rows);
      return {
        [labelKey]: g.label,
        count: a.count,
        ...completedCell(g.rows, listing),
        estimatedBudget: a.estimatedBudget,
        approvedBudget: a.coverage.approvedBudget ? a.approvedBudget : null,
        csrCommitment: a.coverage.csrCommitment ? a.csrCommitment : null,
        fundsReleased: a.coverage.fundsReleased ? a.fundsReleased : null,
        expenditureReported: a.coverage.expenditureReported ? a.expenditureReported : null,
        expenditureVerified: a.coverage.expenditureVerified ? a.expenditureVerified : null,
        targetBeneficiaries: a.targetBeneficiaries,
        milestoneCompletion: a.milestoneCompletion,
      } as Record<string, Cell>;
    });
}

function totalsRow(facts: ProjectFact[], labelKey: string, listing?: Listing): Record<string, Cell> {
  const a = aggregate(facts);
  return {
    [labelKey]: 'Total',
    count: a.count,
    ...completedCell(facts, listing),
    estimatedBudget: a.estimatedBudget,
    approvedBudget: a.approvedBudget,
    csrCommitment: a.csrCommitment,
    fundsReleased: a.fundsReleased,
    expenditureReported: a.expenditureReported,
    expenditureVerified: a.expenditureVerified,
    targetBeneficiaries: a.targetBeneficiaries,
    milestoneCompletion: a.milestoneCompletion,
  };
}

function groupBy(facts: ProjectFact[], key: (f: ProjectFact) => Array<{key: string; label: string}>) {
  const m = new Map<string, {label: string; rows: ProjectFact[]}>();
  for (const f of facts)
    for (const k of key(f)) {
      const g = m.get(k.key) ?? {label: k.label, rows: []};
      g.rows.push(f);
      m.set(k.key, g);
    }
  return m;
}

export function describeFilters(f: AnalyticsFilters, lookups?: {departments?: Map<string, string>; orgs?: Map<string, string>}): string {
  const parts: string[] = [];
  if (f.sector.length) parts.push(`Sector: ${f.sector.map((s) => SECTOR_META[s].label).join(', ')}`);
  if (f.block.length) parts.push(`Block: ${f.block.join(', ')}`);
  if (f.department.length) parts.push(`Department: ${f.department.map((d) => lookups?.departments?.get(d) ?? d).join(', ')}`);
  if (f.status.length) parts.push(`Status: ${f.status.map((s) => STATUS_META[s].label).join(', ')}`);
  if (f.stage.length) parts.push(`Stage: ${f.stage.join(', ')}`);
  if (f.readiness.length) parts.push(`Readiness: ${f.readiness.map((r) => READINESS_LABEL[r] ?? r).join(', ')}`);
  if (f.org.length) parts.push(`Organization: ${f.org.map((o) => lookups?.orgs?.get(o) ?? o).join(', ')}`);
  if (f.fy.length) parts.push(`FY: ${f.fy.join(', ')} (${DATE_BASIS_LABEL[f.basis].toLowerCase()})`);
  if (f.budgetMin !== null) parts.push(`Estimated cost ≥ ${f.budgetMin}`);
  if (f.budgetMax !== null) parts.push(`Estimated cost ≤ ${f.budgetMax}`);
  if (f.q) parts.push(`Search: “${f.q}”`);
  return parts.length ? parts.join(' · ') : 'All projects (no filters)';
}

async function lookups() {
  const db = getDb();
  const [depts, orgs] = await Promise.all([
    db.select({id: schema.department.id, name: schema.department.name}).from(schema.department),
    db.select({id: schema.organization.id, name: schema.organization.legalName}).from(schema.organization),
  ]);
  return {departments: new Map(depts.map((d) => [d.id, d.name])), orgs: new Map(orgs.map((o) => [o.id, o.name]))};
}

/**
 * Builds a report dataset. `publicOnly` restricts to published/public projects and public-safe fields.
 * `listing` keeps only the projects in it, and takes their year and completion from the public pages.
 */
export async function buildReport(type: ReportType, filters: AnalyticsFilters, opts: {publicOnly?: boolean; listing?: Listing} = {}): Promise<ReportTable> {
  const {listing} = opts;
  const all = await loadProjectFacts({publicOnly: opts.publicOnly});
  const facts = applyFilters(all, filters).filter((f) => !listing || listing.has(f.id));
  const meta = REPORT_TYPES[type];
  const lk = await lookups();
  const base = {
    title: meta.title,
    description: meta.description,
    filtersText: describeFilters(filters, lk),
    hasDemoData: false,
  };

  switch (type) {
    case 'portfolio':
      return {
        ...base,
        columns: [
          {key: 'ref', label: 'Reference', kind: 'text', width: 1.1},
          {key: 'title', label: 'Project', kind: 'text', width: 2.6},
          {key: 'sector', label: 'Sector', kind: 'text'},
          {key: 'block', label: 'Block', kind: 'text', width: 0.8},
          {key: 'department', label: 'Department', kind: 'text', width: 1.4},
          {key: 'status', label: 'Status', kind: 'text'},
          {key: 'readiness', label: 'Readiness', kind: 'text', width: 0.9},
          {key: 'estimatedBudget', label: 'Estimated cost', kind: 'money'},
          {key: 'approvedBudget', label: 'Approved cost', kind: 'money'},
          {key: 'fundsReleased', label: 'Funds released (reported)', kind: 'money'},
          {key: 'expenditureVerified', label: 'Expenditure verified', kind: 'money'},
          {key: 'targetBeneficiaries', label: 'Target beneficiaries', kind: 'number'},
        ],
        rows: facts
          .sort((a, b) => a.referenceNumber.localeCompare(b.referenceNumber))
          .map((f) => ({
            ref: f.referenceNumber,
            title: f.title,
            sector: SECTOR_META[f.sector].label,
            block: f.blockName,
            department: f.departmentName,
            status: STATUS_META[f.status].label,
            readiness: READINESS_LABEL[f.readiness] ?? f.readiness,
            estimatedBudget: f.estimatedBudget,
            approvedBudget: f.approvedBudget,
            fundsReleased: f.fundsReleased,
            expenditureVerified: f.expenditureVerified,
            targetBeneficiaries: f.targetBeneficiaries,
          })),
        totals: {...totalsRow(facts, 'ref'), title: `${facts.length} projects`},
        notes: [MEASURES.estimatedBudget.definition, MEASURES.approvedBudget.definition, MEASURES.targetBeneficiaries.definition, FIN_NOTE, SOURCE_NOTE],
      };
    case 'block':
    case 'sector':
    case 'department': {
      const labelKey = type;
      const label = type === 'block' ? 'Block' : type === 'sector' ? 'Sector' : 'Department';
      const groups = groupBy(facts, (f) => [type === 'block' ? {key: f.blockName, label: f.blockName} : type === 'sector' ? {key: f.sector, label: SECTOR_META[f.sector].label} : {key: f.departmentId, label: f.departmentName}]);
      return {...base, columns: [{key: labelKey, label, kind: 'text', width: 1.6}, ...summaryColumns(listing)], rows: summaryRows(groups, labelKey, listing), totals: totalsRow(facts, labelKey, listing), notes: [FIN_NOTE, MEASURES.milestoneCompletion.definition, SOURCE_NOTE]};
    }
    case 'organization': {
      const groups = groupBy(facts, (f) => [...f.funders.map((o) => ({key: `F:${o.id}`, label: `${o.name} — CSR funder`})), ...f.agencies.map((o) => ({key: `A:${o.id}`, label: `${o.name} — implementing agency`}))]);
      return {
        ...base,
        columns: [{key: 'organization', label: 'Organization', kind: 'text', width: 2.2}, ...SUMMARY_COLUMNS],
        rows: summaryRows(groups, 'organization'),
        notes: ['Only formalized partnerships (active or completed) are attributed to an organization. A project with several partners appears under each partner, so rows do not add up to a district total.', FIN_NOTE, SOURCE_NOTE],
      };
    }
    case 'financial':
      return {
        ...base,
        columns: [
          {key: 'ref', label: 'Reference', kind: 'text', width: 1.1},
          {key: 'title', label: 'Project', kind: 'text', width: 2.2},
          {key: 'block', label: 'Block', kind: 'text', width: 0.8},
          {key: 'estimatedBudget', label: 'Estimated cost', kind: 'money'},
          {key: 'approvedBudget', label: 'Approved cost', kind: 'money'},
          {key: 'csrCommitment', label: 'CSR commitment', kind: 'money'},
          {key: 'fundsReleased', label: 'Released (reported)', kind: 'money'},
          {key: 'expenditureReported', label: 'Exp. reported', kind: 'money'},
          {key: 'expenditureVerified', label: 'Exp. verified', kind: 'money'},
          {key: 'otherSchemeFunding', label: 'Other scheme funding', kind: 'money'},
        ],
        rows: facts.map((f) => ({ref: f.referenceNumber, title: f.title, block: f.blockName, estimatedBudget: f.estimatedBudget, approvedBudget: f.approvedBudget, csrCommitment: f.csrCommitment, fundsReleased: f.fundsReleased, expenditureReported: f.expenditureReported, expenditureVerified: f.expenditureVerified, otherSchemeFunding: f.otherSchemeFunding})),
        totals: (() => {
          const a = aggregate(facts);
          return {ref: 'Total', estimatedBudget: a.estimatedBudget, approvedBudget: a.approvedBudget, csrCommitment: a.csrCommitment, fundsReleased: a.fundsReleased, expenditureReported: a.expenditureReported, expenditureVerified: a.expenditureVerified, otherSchemeFunding: a.otherSchemeFunding};
        })(),
        notes: [FIN_NOTE, ...(['csrCommitment', 'fundsReleased', 'expenditureReported', 'expenditureVerified', 'otherSchemeFunding'] as const).map((k) => `${MEASURES[k].label}: ${MEASURES[k].definition}`), SOURCE_NOTE],
      };
    case 'progress':
    case 'delayed': {
      const ids = facts.map((f) => f.id);
      const db = getDb();
      const [ms, updates] = ids.length
        ? await Promise.all([
            db.select().from(schema.milestone).where(inArray(schema.milestone.projectId, ids)).orderBy(asc(schema.milestone.sortOrder)),
            db
              .select()
              .from(schema.progressUpdate)
              .where(and(inArray(schema.progressUpdate.projectId, ids), eq(schema.progressUpdate.status, 'ACCEPTED')))
              .orderBy(desc(schema.progressUpdate.periodEnd)),
          ])
        : [[], []];
      const today = todayIST();
      let scope = facts.filter((f) => ms.some((m) => m.projectId === f.id) || f.status === 'DELAYED' || type === 'progress');
      if (type === 'delayed') scope = facts.filter((f) => f.status === 'DELAYED' || ms.some((m) => m.projectId === f.id && m.status !== 'COMPLETED' && (m.dueDate < today || m.status === 'DELAYED')));
      if (type === 'progress') scope = scope.filter((f) => ms.some((m) => m.projectId === f.id));
      return {
        ...base,
        columns: [
          {key: 'ref', label: 'Reference', kind: 'text', width: 1.1},
          {key: 'title', label: 'Project', kind: 'text', width: 2.2},
          {key: 'status', label: 'Status', kind: 'text'},
          {key: 'milestones', label: 'Milestones (done/total)', kind: 'text', width: 0.9},
          {key: 'completion', label: 'Completion', kind: 'percent', width: 0.7},
          {key: 'overdue', label: 'Overdue milestones', kind: 'text', width: 2},
          {key: 'latestUpdate', label: 'Latest accepted update', kind: 'text', width: 2.4},
          {key: 'updatedTo', label: 'Period end', kind: 'date', width: 0.8},
        ],
        rows: scope.map((f) => {
          const mine = ms.filter((m) => m.projectId === f.id);
          const done = mine.filter((m) => m.status === 'COMPLETED').length;
          const overdue = mine.filter((m) => m.status !== 'COMPLETED' && (m.dueDate < today || m.status === 'DELAYED'));
          const u = updates.find((x) => x.projectId === f.id);
          return {
            ref: f.referenceNumber,
            title: f.title,
            status: STATUS_META[f.status].label,
            milestones: `${done}/${mine.length}`,
            completion: mine.length ? done / mine.length : null,
            overdue: overdue.map((m) => `${m.title} (due ${m.dueDate}, ${MILESTONE_LABEL[m.status].label.toLowerCase()})`).join('; ') || '—',
            latestUpdate: u?.narrative ?? '—',
            updatedTo: u?.periodEnd ?? null,
          };
        }),
        notes: ['A milestone is overdue when its due date has passed and it is not completed, or when it is flagged as delayed.', 'Only progress updates accepted by a district or department reviewer are shown.', SOURCE_NOTE],
      };
    }
    case 'impact': {
      const ids = facts.map((f) => f.id);
      const db = getDb();
      const inds = ids.length ? await db.select().from(schema.impactIndicator).where(inArray(schema.impactIndicator.projectId, ids)) : [];
      const obs = inds.length
        ? await db
            .select()
            .from(schema.impactObservation)
            .where(and(inArray(schema.impactObservation.indicatorId, inds.map((i) => i.id)), eq(schema.impactObservation.reviewStatus, 'ACCEPTED')))
            .orderBy(desc(schema.impactObservation.periodEnd))
        : [];
      return {
        ...base,
        columns: [
          {key: 'ref', label: 'Reference', kind: 'text', width: 1.1},
          {key: 'project', label: 'Project', kind: 'text', width: 1.8},
          {key: 'indicator', label: 'Indicator', kind: 'text', width: 1.8},
          {key: 'unit', label: 'Unit', kind: 'text', width: 0.7},
          {key: 'baseline', label: 'Baseline', kind: 'number', width: 0.7},
          {key: 'target', label: 'Target', kind: 'number', width: 0.7},
          {key: 'actual', label: 'Latest actual', kind: 'number', width: 0.8},
          {key: 'achievement', label: 'Achievement', kind: 'percent', width: 0.8},
          {key: 'period', label: 'Reporting period', kind: 'text', width: 1.2},
          {key: 'method', label: 'Methodology', kind: 'text', width: 1.8},
          {key: 'source', label: 'Evidence source', kind: 'text', width: 1.4},
        ],
        rows: inds.map((i) => {
          const f = facts.find((x) => x.id === i.projectId)!;
          const o = obs.find((x) => x.indicatorId === i.id);
          const t = Number(i.target);
          return {
            ref: f.referenceNumber,
            project: f.title,
            indicator: `${i.name} — ${i.definition}`,
            unit: i.unit,
            baseline: i.baseline === null ? null : Number(i.baseline),
            target: i.target === null ? null : t,
            actual: o ? Number(o.actualValue) : null,
            achievement: o && t > 0 ? Math.min(Number(o.actualValue) / t, 1) : null,
            period: o ? `${o.periodStart} to ${o.periodEnd}` : 'No accepted observation',
            method: i.methodology,
            source: o?.evidenceSource ?? i.source ?? '—',
          };
        }),
        notes: [MEASURES.indicatorAchievement.definition, 'Figures describe outputs and reported outcomes. They do not by themselves establish causal social impact; that needs an independent evaluation.', SOURCE_NOTE],
      };
    }
    case 'quarterly':
    case 'annual': {
      const label = type === 'annual' ? 'Financial year' : 'Quarter';
      const listedYears = type === 'annual' ? listing : undefined;
      const groups = groupBy(facts, (f) => {
        const d = factDate(f, filters.basis);
        const year = listedYears ? listedYears.get(f.id)?.fy : d && financialYear(d);
        if (!year) return [{key: 'zz', label: 'Date not recorded'}];
        const k = type === 'quarterly' && d ? `FY ${year} ${fyQuarter(d)}` : `FY ${year}`;
        return [{key: k, label: k}];
      });
      const basis = listedYears ? 'financial year recorded for the project, or the year of its approval' : DATE_BASIS_LABEL[filters.basis].toLowerCase();
      return {
        ...base,
        description: `${meta.description} Period assigned by: ${basis}.`,
        columns: [{key: 'period', label, kind: 'text', width: 1.2}, ...summaryColumns(listing)],
        rows: summaryRows(groups, 'period', listing),
        totals: totalsRow(facts, 'period', listing),
        notes: ['Financial year runs April to March. Q1 = April–June, Q2 = July–September, Q3 = October–December, Q4 = January–March.', FIN_NOTE, SOURCE_NOTE],
      };
    }
  }
}

/* ───────────────────────── Generic table (analytics view, audit, project list) ───────────────────────── */

export function makeTable(input: Omit<ReportTable, 'hasDemoData'> & {hasDemoData?: boolean}): ReportTable {
  return {hasDemoData: true, ...input};
}

/* ───────────────────────── Renderers ───────────────────────── */

const inrPlain = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 0});
const inrPaise = new Intl.NumberFormat('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const numFmt = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 2});

function display(v: Cell, kind: ColumnKind): string {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'string') return v;
  switch (kind) {
    case 'money':
      return `Rs ${(Number.isInteger(v) ? inrPlain : inrPaise).format(v)}`;
    case 'percent':
      return `${(v * 100).toFixed(1)}%`;
    case 'number':
      return numFmt.format(v);
    default:
      return String(v);
  }
}

function headerLines(t: ReportTable): string[] {
  return [
    `Ramgarh CSR Connect — ${t.title}`,
    `Generated: ${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC`,
    `Filters: ${t.filtersText}`,
  ];
}

/** Text that a spreadsheet would run as a formula. A plain negative number is not one. */
const isFormula = (v: string) => /^[=+\-@]/.test(v) && !/^-\d+(\.\d+)?$/.test(v);
const csvCell = (v: string) => (/[",\n\r]/.test(v) || isFormula(v) ? `"${(isFormula(v) ? `'${v}` : v).replace(/"/g, '""')}"` : v);

export function renderCsv(t: ReportTable): Uint8Array {
  const lines: string[] = [];
  for (const h of headerLines(t)) lines.push(csvCell(h));
  lines.push('');
  lines.push(t.columns.map((c) => csvCell(c.label + (c.kind === 'money' ? ' (INR)' : c.kind === 'percent' ? ' (%)' : ''))).join(','));
  const raw = (v: Cell, k: ColumnKind) => (v === null || v === undefined ? '' : typeof v === 'number' ? (k === 'percent' ? (v * 100).toFixed(2) : String(v)) : v);
  for (const r of t.rows) lines.push(t.columns.map((c) => csvCell(raw(r[c.key] ?? null, c.kind))).join(','));
  if (t.totals) lines.push(t.columns.map((c) => csvCell(raw(t.totals![c.key] ?? null, c.kind))).join(','));
  lines.push('');
  for (const n of t.notes) lines.push(csvCell(`Note: ${n}`));
  return new TextEncoder().encode(`﻿${lines.join('\r\n')}\r\n`);
}

export function renderXlsx(t: ReportTable): Uint8Array {
  const aoa: Array<Array<string | number | null>> = headerLines(t).map((h) => [h]);
  aoa.push([]);
  const headerRow = aoa.length;
  aoa.push(t.columns.map((c) => c.label + (c.kind === 'money' ? ' (INR)' : '')));
  for (const r of t.rows) aoa.push(t.columns.map((c) => r[c.key] ?? null));
  if (t.totals) aoa.push(t.columns.map((c) => t.totals![c.key] ?? null));
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  // Number formats for money / percent columns.
  const lastRow = aoa.length;
  t.columns.forEach((c, ci) => {
    if (c.kind !== 'money' && c.kind !== 'percent' && c.kind !== 'number') return;
    for (let r = headerRow + 1; r < lastRow; r++) {
      const cell = ws[XLSX.utils.encode_cell({r, c: ci})];
      if (cell && typeof cell.v === 'number') cell.z = c.kind === 'money' ? (Number.isInteger(cell.v) ? '#,##,##0' : '#,##,##0.00') : c.kind === 'percent' ? '0.0%' : '#,##0.##';
    }
  });
  ws['!cols'] = t.columns.map((c) => ({wch: Math.max(10, Math.round((c.width ?? 1) * 14))}));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Report');
  const notes = XLSX.utils.aoa_to_sheet([['About this report'], [t.description], [], ...t.notes.map((n) => [n])]);
  notes['!cols'] = [{wch: 120}];
  XLSX.utils.book_append_sheet(wb, notes, 'Definitions & notes');
  const out = XLSX.write(wb, {type: 'array', bookType: 'xlsx'}) as ArrayBuffer;
  return new Uint8Array(out);
}

// Helvetica (WinAnsi) cannot draw ₹ or Devanagari; map to safe text.
const WINANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'.split(''));
function pdfSafe(s: string): string {
  return s
    .replace(/₹/g, 'Rs ')
    .replace(/→/g, '->')
    .replace(/≥/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/×/g, 'x')
    .split('')
    .map((ch) => {
      const c = ch.charCodeAt(0);
      if (ch === '\n' || ch === '\t') return ' ';
      if ((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WINANSI_EXTRA.has(ch)) return ch;
      return '?';
    })
    .join('');
}

function fit(text: string, font: PDFFont, size: number, maxWidth: number): string {
  let s = pdfSafe(text);
  if (font.widthOfTextAtSize(s, size) <= maxWidth) return s;
  while (s.length > 1 && font.widthOfTextAtSize(`${s}…`, size) > maxWidth) s = s.slice(0, -1);
  return `${s}…`;
}

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = pdfSafe(text).split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(next, size) > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

export async function renderPdf(t: ReportTable): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(`Ramgarh CSR Connect — ${t.title}`);
  pdf.setProducer('Ramgarh CSR Connect');
  pdf.setCreator('Ramgarh CSR Connect');
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 841.89;
  const H = 595.28; // A4 landscape
  const M = 32;
  const accent = rgb(0.055, 0.369, 0.31);
  const muted = rgb(0.38, 0.4, 0.39);
  const line = rgb(0.85, 0.86, 0.85);
  const fs = 7.5;
  const rowH = 14;
  const totalWeight = t.columns.reduce((s, c) => s + (c.width ?? 1), 0);
  const colW = t.columns.map((c) => ((c.width ?? 1) / totalWeight) * (W - 2 * M));
  const pages: PDFPage[] = [];

  const newPage = (first: boolean) => {
    const page = pdf.addPage([W, H]);
    pages.push(page);
    let y = H - M;
    page.drawRectangle({x: 0, y: H - 6, width: W, height: 6, color: accent});
    page.drawText('Ramgarh CSR Connect', {x: M, y: y - 10, size: 9, font: bold, color: accent});
    page.drawText(pdfSafe('District CSR Partnership, Project Discovery & Impact Monitoring Portal'), {x: M + 100, y: y - 10, size: 7.5, font, color: muted});
    y -= 18;
    if (first) {
      page.drawText(pdfSafe(t.title), {x: M, y: y - 16, size: 16, font: bold});
      y -= 24;
      for (const l of wrap(t.description, font, 8.5, W - 2 * M)) {
        page.drawText(l, {x: M, y: y - 10, size: 8.5, font, color: muted});
        y -= 12;
      }
      for (const l of wrap(`Filters: ${t.filtersText}`, font, 8, W - 2 * M)) {
        page.drawText(l, {x: M, y: y - 10, size: 8, font});
        y -= 11;
      }
      page.drawText(pdfSafe(`Generated ${new Date().toISOString().replace('T', ' ').slice(0, 16)} UTC`), {x: M, y: y - 10, size: 8, font, color: muted});
      y -= 14;
    }
    // table header
    y -= 4;
    page.drawRectangle({x: M, y: y - rowH, width: W - 2 * M, height: rowH, color: rgb(0.93, 0.95, 0.94)});
    let x = M;
    t.columns.forEach((c, i) => {
      const label = fit(c.label, bold, fs, colW[i] - 6);
      const tw = bold.widthOfTextAtSize(label, fs);
      const right = c.kind !== 'text' && c.kind !== 'date';
      page.drawText(label, {x: right ? x + colW[i] - 3 - tw : x + 3, y: y - rowH + 4, size: fs, font: bold});
      x += colW[i];
    });
    return {page, y: y - rowH};
  };

  let {page, y} = newPage(true);
  const drawRow = (r: Record<string, Cell>, isTotal: boolean) => {
    if (y - rowH < M + 20) ({page, y} = newPage(false));
    let x = M;
    t.columns.forEach((c, i) => {
      const f = isTotal ? bold : font;
      const txt = fit(display(r[c.key] ?? null, c.kind), f, fs, colW[i] - 6);
      const tw = f.widthOfTextAtSize(txt, fs);
      const right = c.kind !== 'text' && c.kind !== 'date';
      page.drawText(txt, {x: right ? x + colW[i] - 3 - tw : x + 3, y: y - rowH + 4, size: fs, font: f});
      x += colW[i];
    });
    page.drawLine({start: {x: M, y: y - rowH}, end: {x: W - M, y: y - rowH}, thickness: 0.4, color: line});
    y -= rowH;
  };
  if (t.rows.length === 0) {
    page.drawText('No records match these filters.', {x: M + 3, y: y - 12, size: 9, font, color: muted});
    y -= 18;
  }
  for (const r of t.rows) drawRow(r, false);
  if (t.totals) drawRow(t.totals, true);

  // notes
  y -= 8;
  for (const n of t.notes) {
    for (const l of wrap(`• ${n}`, font, 7.5, W - 2 * M)) {
      if (y - 10 < M + 20) ({page, y} = newPage(false));
      page.drawText(l, {x: M, y: y - 9, size: 7.5, font, color: muted});
      y -= 10;
    }
  }

  pages.forEach((p, i) => {
    p.drawText(pdfSafe(`Page ${i + 1} of ${pages.length}`), {x: W - M - 60, y: 16, size: 7.5, font, color: muted});
    p.drawText(pdfSafe('Ramgarh CSR Connect'), {x: M, y: 16, size: 7.5, font, color: muted});
  });
  return pdf.save();
}

export type ExportFormat = 'csv' | 'xlsx' | 'pdf';
export const isExportFormat = (f: string | null): f is ExportFormat => f === 'csv' || f === 'xlsx' || f === 'pdf';

export async function renderReport(t: ReportTable, format: ExportFormat, baseName: string): Promise<Response> {
  const stamp = todayIST();
  const name = `${baseName}-${stamp}.${format}`;
  const body = format === 'csv' ? renderCsv(t) : format === 'xlsx' ? renderXlsx(t) : await renderPdf(t);
  const type = format === 'csv' ? 'text/csv; charset=utf-8' : format === 'xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/pdf';
  return new Response(body as BodyInit, {
    headers: {
      'Content-Type': type,
      'Content-Disposition': `attachment; filename="${name}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

/** Lightweight read of recent project statuses for the reports page (counts per report). */
export async function reportCounts(filters: AnalyticsFilters) {
  const facts = applyFilters(await loadProjectFacts(), filters);
  const today = todayIST();
  const ms = facts.length ? await getDb().select({projectId: schema.milestone.projectId, status: schema.milestone.status, due: schema.milestone.dueDate}).from(schema.milestone).where(inArray(schema.milestone.projectId, facts.map((f) => f.id))) : [];
  const delayed = facts.filter((f) => f.status === 'DELAYED' || ms.some((m) => m.projectId === f.id && m.status !== 'COMPLETED' && (m.due < today || m.status === 'DELAYED'))).length;
  return {projects: facts.length, delayed, withMilestones: new Set(ms.map((m) => m.projectId)).size, blocks: new Set(facts.map((f) => f.blockName)).size, sectors: new Set(facts.map((f) => f.sector)).size, departments: new Set(facts.map((f) => f.departmentId)).size, orgs: new Set(facts.flatMap((f) => [...f.funders, ...f.agencies].map((o) => o.id))).size};
}

/* ───────────────────────── Audit trail queries ───────────────────────── */

export interface AuditFilters {
  actor: string; // user id
  role: string;
  action: string; // prefix match, e.g. "project." or exact
  targetType: string;
  targetId: string;
  from: string; // YYYY-MM-DD
  to: string;
  q: string;
  page: number;
}

export function parseAuditFilters(sp: Record<string, string | string[] | undefined>): AuditFilters {
  const g = (k: string) => {
    const v = sp[k];
    return ((Array.isArray(v) ? v[0] : v) ?? '').trim().slice(0, 120);
  };
  const date = (v: string) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '');
  return {actor: g('actor'), role: g('role'), action: g('action'), targetType: g('targetType'), targetId: g('targetId'), from: date(g('from')), to: date(g('to')), q: g('q'), page: Math.max(1, Number(g('page')) || 1)};
}

export async function queryAuditEvents(f: AuditFilters, opts: {limit?: number} = {}) {
  const {gte, lte, ilike, or, count, like} = await import('drizzle-orm');
  const e = schema.auditEvent;
  const conds = [];
  if (f.actor) conds.push(eq(e.actorUserId, f.actor));
  if (f.role && (schema.ROLES as readonly string[]).includes(f.role)) conds.push(eq(e.actorRole, f.role as (typeof schema.ROLES)[number]));
  if (f.action) conds.push(f.action.endsWith('.') ? like(e.action, `${f.action}%`) : eq(e.action, f.action));
  if (f.targetType) conds.push(eq(e.targetType, f.targetType));
  if (f.targetId) conds.push(eq(e.targetId, f.targetId));
  if (f.from) conds.push(gte(e.createdAt, new Date(`${f.from}T00:00:00Z`)));
  if (f.to) conds.push(lte(e.createdAt, new Date(`${f.to}T23:59:59Z`)));
  if (f.q) conds.push(or(ilike(e.summary, `%${f.q}%`), ilike(e.action, `%${f.q}%`), ilike(e.targetId, `%${f.q}%`))!);
  const where = conds.length ? and(...conds) : undefined;
  const limit = opts.limit ?? 50;
  const db = getDb();
  const [rows, [{n}]] = await Promise.all([
    db
      .select({ev: e, actorName: schema.user.name, actorEmail: schema.user.email})
      .from(e)
      .leftJoin(schema.user, eq(schema.user.id, e.actorUserId))
      .where(where)
      .orderBy(desc(e.createdAt))
      .limit(limit)
      .offset((f.page - 1) * limit),
    db.select({n: count()}).from(e).where(where),
  ]);
  return {rows, total: n, pageSize: limit};
}

export async function auditFacets() {
  const db = getDb();
  const [actions, targets, actors] = await Promise.all([
    db.selectDistinct({action: schema.auditEvent.action}).from(schema.auditEvent).orderBy(schema.auditEvent.action),
    db.selectDistinct({t: schema.auditEvent.targetType}).from(schema.auditEvent).orderBy(schema.auditEvent.targetType),
    db.select({id: schema.user.id, name: schema.user.name, email: schema.user.email}).from(schema.user).orderBy(schema.user.name),
  ]);
  const prefixes = [...new Set(actions.map((a) => `${a.action.split('.')[0]}.`))];
  return {actions: [...prefixes, ...actions.map((a) => a.action)], targetTypes: targets.map((t) => t.t), actors};
}
