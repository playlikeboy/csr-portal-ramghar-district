/** Display formatting (Indian numbering, INR, dates) and taxonomy labels. Pure — safe on server and client. */
import type {Sector} from '@/server/db/schema';

export const DEMO_LABEL = 'District CSR Record';

const inr = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0});
const num = new Intl.NumberFormat('en-IN');

export function formatINR(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  return inr.format(Number(value));
}

/** ₹48.0 L / ₹2.40 Cr style compact amounts used in cards and KPIs. */
export function formatINRCompact(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(1)} L`;
  return inr.format(n);
}

/** `total − part` in short form, with a minus sign when the part is larger. */
export function formatINRDifference(total: number, part: number): string {
  const left = total - part;
  return left < 0 ? `−${formatINRCompact(-left)}` : formatINRCompact(left);
}

export function formatNumber(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  return num.format(Number(value));
}

/** Portal dates are Indian dates; pinning the zone keeps server and browser output identical. */
export const PORTAL_TIME_ZONE = 'Asia/Kolkata';

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const dateOnly = typeof value === 'string' && value.length === 10;
  const d = typeof value === 'string' ? new Date(dateOnly ? `${value}T00:00:00Z` : value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: dateOnly ? 'UTC' : PORTAL_TIME_ZONE,
  });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: PORTAL_TIME_ZONE,
  });
}

/** Today's date (YYYY-MM-DD) in India, regardless of the server's zone. */
export function todayIST(): string {
  return new Intl.DateTimeFormat('en-CA', {timeZone: PORTAL_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
}

export const SECTOR_META: Record<Sector, {label: string; hi: string; description: string; color: 'blue' | 'cyan' | 'green' | 'orange' | 'pink' | 'purple' | 'red' | 'teal' | 'yellow'}> = {
  EDUCATION: {label: 'Education', hi: 'शिक्षा', description: 'Schools, digital learning, libraries and teacher capacity.', color: 'blue'},
  HEALTHCARE: {label: 'Healthcare', hi: 'स्वास्थ्य', description: 'Primary health, maternal care, mobile units and diagnostics.', color: 'red'},
  NUTRITION: {label: 'Nutrition', hi: 'पोषण', description: 'Anganwadi upgrades, anaemia reduction and child nutrition.', color: 'orange'},
  WATER_SANITATION: {label: 'Water & sanitation', hi: 'जल एवं स्वच्छता', description: 'Drinking water, sanitation and water conservation.', color: 'cyan'},
  ENVIRONMENT: {label: 'Environment', hi: 'पर्यावरण', description: 'Afforestation, pollution control and climate resilience.', color: 'green'},
  LIVELIHOODS: {label: 'Livelihoods', hi: 'आजीविका', description: 'Skills, SHG enterprises and value chains.', color: 'yellow'},
  WOMEN_EMPOWERMENT: {label: 'Women empowerment', hi: 'महिला सशक्तिकरण', description: 'Safety, entitlements, leadership and enterprise.', color: 'pink'},
  SPORTS: {label: 'Sports', hi: 'खेल', description: 'Rural sports infrastructure, coaching and athlete support.', color: 'purple'},
  RURAL_DEVELOPMENT: {label: 'Rural development', hi: 'ग्रामीण विकास', description: 'Community infrastructure and village services.', color: 'teal'},
};

export const sectorLabel = (s: Sector) => SECTOR_META[s].label;

export const READINESS_LABEL: Record<string, string> = {
  CONCEPT: 'Concept',
  DPR_IN_PREPARATION: 'DPR in preparation',
  DPR_READY: 'DPR ready',
  SITE_READY: 'Site ready',
  REVIEW_NEEDED: 'Review needed',
};

export const VERIFICATION_LABEL: Record<string, {label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'error'}> = {
  PENDING: {label: 'Verification pending', tone: 'neutral'},
  IN_REVIEW: {label: 'Under due diligence', tone: 'info'},
  VERIFIED: {label: 'Verified', tone: 'success'},
  REJECTED: {label: 'Not verified', tone: 'error'},
  EXPIRED: {label: 'Verification expired', tone: 'warning'},
};

export const INTEREST_LABEL: Record<string, string> = {
  NEW: 'New',
  ACKNOWLEDGED: 'Acknowledged',
  MEETING_SCHEDULED: 'Meeting scheduled',
  DUE_DILIGENCE: 'Due diligence',
  CONVERTED: 'Converted to partnership',
  CLOSED: 'Closed',
};

export const MILESTONE_LABEL: Record<string, {label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'error'}> = {
  NOT_STARTED: {label: 'Not started', tone: 'neutral'},
  IN_PROGRESS: {label: 'In progress', tone: 'info'},
  AT_RISK: {label: 'At risk', tone: 'warning'},
  DELAYED: {label: 'Delayed', tone: 'error'},
  COMPLETED: {label: 'Completed', tone: 'success'},
};

/** Financial categories — always shown separately, never summed into one figure. */
export const FINANCIAL_CATEGORIES = [
  {key: 'estimatedBudget', label: 'Estimated project cost', help: 'Department estimate at proposal stage.'},
  {key: 'approvedBudget', label: 'Approved project cost', help: 'Cost recorded with the competent-authority decision.'},
  {key: 'csrCommitment', label: 'CSR commitment', help: 'Amount documented in a partnership agreement. Not a transfer.'},
  {key: 'fundsReleased', label: 'Funds released (as reported)', help: 'Reported by the partner. The portal does not handle money.'},
  {key: 'expenditureReported', label: 'Expenditure reported', help: 'Submitted by the implementing agency.'},
  {key: 'expenditureVerified', label: 'Expenditure verified', help: 'Checked by the district team against evidence.'},
  {key: 'otherSchemeFunding', label: 'Other scheme funding', help: 'Convergence funding, kept separate from CSR.'},
] as const;
