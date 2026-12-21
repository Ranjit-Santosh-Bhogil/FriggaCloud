export const STATUSES = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected'];
export const FILTER_OPTIONS = ['All', ...STATUSES];

export const PLATFORM_SUGGESTIONS = [
  'Campus',
  'LinkedIn',
  'Referral',
  'Company Site',
  'Naukri',
  'Internshala',
];

export const STATUS_META = {
  Applied: {
    label: 'Applied',
    short: 'Sent',
    color: '#2563eb',
    description: 'Submitted and awaiting response',
  },
  OA: {
    label: 'OA',
    short: 'Test',
    color: '#d97706',
    description: 'Online assessment / coding round',
  },
  Interview: {
    label: 'Interview',
    short: 'Rounds',
    color: '#7c3aed',
    description: 'Technical or HR interviews',
  },
  Offer: {
    label: 'Offer',
    short: 'Landed',
    color: '#059669',
    description: 'Congratulations — offer received!',
  },
  Rejected: {
    label: 'Rejected',
    short: 'Closed',
    color: '#dc2626',
    description: 'Not moving forward',
  },
};

const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return DATE_FORMATTER.format(date);
}

export function formatRelativeDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export function getBadgeClass(status) {
  return `status-badge status-${String(status || 'applied').toLowerCase()}`;
}

const AVATAR_PALETTES = [
  { bg: 'rgba(79, 70, 229, 0.14)', fg: '#4338ca' },
  { bg: 'rgba(13, 148, 136, 0.14)', fg: '#0f766e' },
  { bg: 'rgba(217, 119, 6, 0.15)', fg: '#b45309' },
  { bg: 'rgba(219, 39, 119, 0.13)', fg: '#be185d' },
  { bg: 'rgba(37, 99, 235, 0.14)', fg: '#1d4ed8' },
  { bg: 'rgba(124, 58, 237, 0.14)', fg: '#6d28d9' },
  { bg: 'rgba(5, 150, 105, 0.14)', fg: '#047857' },
  { bg: 'rgba(234, 88, 12, 0.14)', fg: '#c2410c' },
];

export function getCompanyInitials(company) {
  const clean = String(company || '').trim();
  if (!clean) return '?';
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function getAvatarPalette(company) {
  const clean = String(company || '');
  let hash = 0;
  for (let i = 0; i < clean.length; i += 1) {
    hash = clean.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportApplicationsToCsv(applications) {
  const headers = ['Company', 'Role', 'Platform', 'Status', 'Notes', 'Created At', 'Updated At'];
  const rows = applications.map((item) => [
    escapeCsvCell(item.company),
    escapeCsvCell(item.role),
    escapeCsvCell(item.platform || 'Campus'),
    escapeCsvCell(item.status),
    escapeCsvCell(item.notes || ''),
    escapeCsvCell(item.createdAt ? new Date(item.createdAt).toISOString() : ''),
    escapeCsvCell(item.updatedAt ? new Date(item.updatedAt).toISOString() : ''),
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.setAttribute('download', `placement-tracker-${stamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
