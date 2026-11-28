export const LEAD_STATUSES = ['New', 'Contacted', 'Interested', 'Converted', 'Lost'];

export const LEAD_SOURCES = [
  'Website',
  'LinkedIn',
  'Referral',
  'Cold Outreach',
  'Event',
  'Partner',
  'Other',
];

export const STATUS_STYLES = {
  New: {
    badge: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20',
    dot: 'bg-sky-500',
  },
  Contacted: {
    badge: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
    dot: 'bg-amber-500',
  },
  Interested: {
    badge: 'bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-600/20',
    dot: 'bg-violet-500',
  },
  Converted: {
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
  Lost: {
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
    dot: 'bg-rose-500',
  },
};

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const normalized = dateStr.includes('T') || dateStr.includes(' ')
    ? dateStr.replace(' ', 'T')
    : `${dateStr}T00:00:00`;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function isOverdue(dateStr, status) {
  if (!dateStr || status === 'Converted' || status === 'Lost') return false;
  const today = new Date().toISOString().slice(0, 10);
  return dateStr.slice(0, 10) < today;
}
