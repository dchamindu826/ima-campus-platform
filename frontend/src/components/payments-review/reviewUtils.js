import axios from '../../api/axios';

/** Main sections, in the order finance works through them. Pending is always first. */
export const SECTIONS = [
  { key: 'Pending', label: 'Pending', hint: 'New payments to review' },
  { key: 'Approved', label: 'Approved', hint: 'Quick / normal approvals' },
  { key: 'Institute', label: 'Institute', hint: 'Paid at the institute' },
  { key: 'Post Pay', label: 'Post Pay', hint: '5-day temporary access' },
  { key: 'Free Card', label: 'Free Card', hint: 'Free with a reason' },
  { key: 'Discount', label: 'Discount', hint: 'Custom subject prices' },
  { key: 'Adjusted', label: 'Adjusted', hint: 'Under / over paid, corrected' },
];
export const MORE_SECTIONS = [
  { key: 'Rejected', label: 'Rejected' },
  { key: 'Upcoming', label: 'Upcoming dues' },
  { key: 'Trash', label: 'Trash' },
];

/** Which review section a payment belongs to. */
export function sectionOf(p) {
  switch (p.status) {
    case 'Trash': return 'Trash';
    case 'Rejected':
    case 'Non Paid': return 'Rejected';
    case 'Post Pay': return 'Post Pay';
    case 'Upcoming': return 'Upcoming';
    case 'Pending': return 'Pending';
    case 'Free Card': return 'Free Card';
    case 'Discount': return 'Discount';
    case 'Approved': {
      const adjusted = p.isAdjusted || (p.remark || '').includes('[ADJUSTED]') || Number(p.excessAmount) > 0 || Number(p.arrearsAmount) > 0;
      if (adjusted) return 'Adjusted';
      if (p.isInstitute || (p.remark || '').includes('[Institute Payment]')) return 'Institute';
      return 'Approved';
    }
    default: return 'Pending';
  }
}

export const isOpenForAction = (p) => ['Pending', 'Post Pay', 'Rejected', 'Upcoming'].includes(p.status) || p.status === 'Non Paid';
export const isApprovedLike = (p) => ['Approved', 'Free Card', 'Discount'].includes(p.status);

export const lkr = (n) => `LKR ${Number(parseFloat(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export const ts = (p) => new Date(p.createdAt || p.date || 0).getTime() || 0;

export const fmtDateTime = (v) => {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Colombo' });
};

export const waitingFor = (v) => {
  const ms = Date.now() - new Date(v).getTime();
  if (Number.isNaN(ms) || ms < 0) return '';
  const m = Math.floor(ms / 60000);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
};

export const countdown = (until, now = Date.now()) => {
  if (!until) return { label: '—', expired: false, pct: 0 };
  const diff = new Date(until).getTime() - now;
  if (diff <= 0) return { label: 'Expired', expired: true, pct: 0 };
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff / 3600000) % 24);
  const m = Math.floor((diff / 60000) % 60);
  return { label: d > 0 ? `${d}d ${h}h left` : `${h}h ${m}m left`, expired: false, pct: Math.min(100, (diff / (5 * 86400000)) * 100) };
};

export const isOnline = (p) => ['PayHere', 'Online', 'Paycorp', 'IPG'].includes(p.method);
export const isMismatch = (p) => p.type !== 'Installment' && Math.round(Number(p.systemTotal) || 0) !== Math.round(Number(p.amount) || 0);

export const slipUrl = (file) => {
  const base = String(axios.defaults.baseURL || '/api').replace(/\/$/, '');
  return `${base}/storage/documents/${file}`;
};

export const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

export const subjectsOf = (p) => (p.subjectsList || p.subjects || []).map((s) => ({
  id: parseInt(s.id ?? s.course_id, 10),
  name: s.name || s.courseName || 'Subject',
  code: s.code || '',
  price: parseFloat(s.price || 0),
  courseType: s.courseType,
}));

/** Readable remark: drop machine tags like [CUSTOM_PRICES:{...}]. */
export const cleanRemark = (r = '') => r.replace(/\[CUSTOM_PRICES:\{.*?\}\]/g, '').trim();
