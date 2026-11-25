import React, { useEffect, useMemo, useState } from 'react';
import axios from '../../../api/axios';
import { Megaphone, Search, X } from 'lucide-react';
import { PageHead, Pill, Empty, Skeleton, timeAgo, mediaUrl } from './sunrise/ui';

const SEEN_KEY = 'sm48_announcements_seen_at';
const backendBase = () => String(axios.defaults.baseURL || '').replace(/\/api\/?$/, '');

export default function AnnouncementsPage({ active }) {
  const [items, setItems] = useState(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [seenAt] = useState(() => Number(localStorage.getItem(SEEN_KEY) || 0));

  useEffect(() => {
    axios.get('/student/announcements').then((r) => setItems(Array.isArray(r.data) ? r.data : r.data?.items || [])).catch(() => setItems([]));
  }, []);

  // Mark as read whenever the page is opened.
  useEffect(() => {
    if (!active) return;
    localStorage.setItem(SEEN_KEY, String(Date.now()));
    window.dispatchEvent(new Event('sm48-announcements-seen'));
  }, [active, items]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (items || []).filter((a) => !s || `${a.title} ${a.body} ${a.businessName}`.toLowerCase().includes(s));
  }, [items, q]);

  const [featured, ...rest] = list;

  return (
    <div className="sr-page dark-preserve">
      <PageHead eyebrow="Notice board" title="Announcements" subtitle="Exam dates, class changes and news from SM48 and your teachers.">
        <label className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--sr-muted)]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search announcements" className="sr-input !pl-10" />
        </label>
      </PageHead>

      {items === null ? (
        <div className="grid gap-5 lg:grid-cols-3"><Skeleton className="h-72 lg:col-span-2" /><Skeleton className="h-72" /></div>
      ) : list.length === 0 ? (
        <div className="sr-card"><Empty icon={Megaphone} title={q ? 'No matches' : 'No announcements yet'} text={q ? 'Try a different word.' : 'New notices from your class will appear here.'} /></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {featured && (
            <button type="button" onClick={() => setOpen(featured)} className="dark-preserve lg:col-span-2 lg:row-span-2 text-left rounded-[32px] overflow-hidden text-white flex flex-col min-h-[320px] cursor-pointer"
              style={{ background: 'radial-gradient(520px 280px at 100% 0%, rgba(242,107,37,.5), transparent 60%), linear-gradient(135deg, #0B1226, #1A2547)' }}>
              {featured.image && <img src={mediaUrl(backendBase(), 'posts', featured.image)} alt="" className="w-full h-56 object-cover" />}
              <div className="p-6 sm:p-7 flex flex-col gap-3 flex-1">
                <div className="flex flex-wrap gap-2">
                  <Pill tone="solid">Latest</Pill>
                  {new Date(featured.createdAt).getTime() > seenAt && <Pill tone="teal">New</Pill>}
                </div>
                <h2 className="m-0 text-[24px] sm:text-[28px] font-extrabold leading-tight tracking-[-0.02em]">{featured.title || 'Announcement'}</h2>
                {featured.body && <p className="m-0 text-[14.5px] text-white/80 leading-relaxed line-clamp-4 whitespace-pre-line">{featured.body}</p>}
                <div className="mt-auto text-[12.5px] text-white/60 font-semibold">{[featured.businessName, timeAgo(featured.createdAt)].filter(Boolean).join(' · ')}</div>
              </div>
            </button>
          )}

          {rest.map((a, i) => {
            const isNew = new Date(a.createdAt).getTime() > seenAt;
            const tint = ['var(--sr-orange-soft)', 'var(--sr-teal-soft)', 'var(--sr-navy-soft)'][i % 3];
            return (
              <button key={a.id} type="button" onClick={() => setOpen(a)} className="sr-card text-left p-5 flex flex-col gap-2.5 min-h-[180px] cursor-pointer hover:-translate-y-0.5 transition-transform">
                {a.image ? (
                  <img src={mediaUrl(backendBase(), 'posts', a.image)} alt="" className="w-full h-32 object-cover rounded-2xl" loading="lazy" />
                ) : (
                  <span className="w-11 h-11 rounded-2xl flex items-center justify-center text-[var(--sr-text)]" style={{ background: tint }}><Megaphone size={19} /></span>
                )}
                <div className="flex items-center gap-2">
                  <strong className="text-[15.5px] text-[var(--sr-text)] leading-snug line-clamp-2 flex-1">{a.title || 'Announcement'}</strong>
                  {isNew && <Pill tone="orange">New</Pill>}
                </div>
                {a.body && <p className="m-0 text-[13px] text-[var(--sr-muted)] line-clamp-3 leading-relaxed">{a.body}</p>}
                <div className="mt-auto text-[12px] font-semibold text-[var(--sr-muted)]">{[a.isBatchOnly ? 'Your batch' : a.businessName, timeAgo(a.createdAt)].filter(Boolean).join(' · ')}</div>
              </button>
            );
          })}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(null)}>
          <div className="w-full sm:max-w-2xl max-h-[90dvh] overflow-y-auto sr-scroll bg-[var(--sr-card)] rounded-t-[28px] sm:rounded-[28px] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {open.image && <img src={mediaUrl(backendBase(), 'posts', open.image)} alt="" className="w-full max-h-[340px] object-cover" />}
            <div className="p-6 sm:p-7">
              <div className="flex items-start gap-3">
                <h2 className="m-0 flex-1 text-[22px] font-extrabold text-[var(--sr-text)] leading-tight">{open.title || 'Announcement'}</h2>
                <button type="button" onClick={() => setOpen(null)} className="w-10 h-10 rounded-xl bg-[var(--sr-card-2)] text-[var(--sr-text)] flex items-center justify-center cursor-pointer" aria-label="Close"><X size={18} /></button>
              </div>
              <div className="mt-1 text-[12.5px] font-semibold text-[var(--sr-muted)]">{[open.businessName, new Date(open.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })].filter(Boolean).join(' · ')}</div>
              <p className="m-0 mt-4 text-[15px] text-[var(--sr-text)] leading-[1.7] whitespace-pre-line break-words">{open.body}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
