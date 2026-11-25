import React, { useEffect, useMemo, useState } from 'react';
import axios from '../../../api/axios';
import {
  Video, BookOpen, Wallet, Truck, Trophy, ArrowRight, Radio, CalendarClock,
  Megaphone, ListChecks, FileText, CreditCard, ChevronRight, Sparkles,
} from 'lucide-react';
import ClassWall from './sunrise/ClassWall';
import { useLiveClasses, joinLiveClass, liveTimeLabel } from './sunrise/useLiveClasses';
import { Card, CardTitle, Button, Empty, Bar, lkr, timeAgo } from './sunrise/ui';

const greetingFor = () => {
  const h = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'Asia/Colombo' })) % 24;
  if (h >= 5 && h < 12) return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 20) return 'Good evening';
  return 'Good night';
};

const readUser = () => { try { return JSON.parse(localStorage.getItem('user') || '{}') || {}; } catch { return {}; } };

function Ring({ value, size = 112, stroke = 12, color = '#1DBDB3' }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value || 0));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--sr-card-2)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c - (c * v) / 100} style={{ transition: 'stroke-dashoffset .9s ease' }} />
    </svg>
  );
}

function StatTile({ icon: Icon, tone, label, value, hint, onClick }) {
  const tones = {
    orange: 'bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)]',
    teal: 'bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)]',
    navy: 'bg-[var(--sr-navy-soft)] text-[var(--sr-navy-ink)]',
    danger: 'bg-[var(--sr-danger-soft)] text-[var(--sr-danger)]',
  };
  return (
    <button type="button" onClick={onClick} className="sr-card text-left p-5 flex flex-col gap-3 min-h-[148px] cursor-pointer transition-transform hover:-translate-y-0.5 group">
      <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ${tones[tone]}`}><Icon size={20} strokeWidth={2.3} /></span>
      <div className="mt-auto">
        <div className="text-[26px] font-extrabold tracking-[-0.02em] text-[var(--sr-text)] leading-none">{value}</div>
        <div className="mt-1.5 text-[13px] font-bold text-[var(--sr-muted)] flex items-center gap-1">
          {label}<ChevronRight size={14} className="opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
        </div>
        {hint && <div className="text-[12px] text-[var(--sr-muted)] opacity-80 mt-0.5 truncate">{hint}</div>}
      </div>
    </button>
  );
}

function LiveHero({ setActiveTab }) {
  const { liveNow, next, loading, reload } = useLiveClasses();
  const user = readUser();
  const name = user.firstName || user.fname || (user.name || '').split(' ')[0] || 'there';
  const live = liveNow || next;

  return (
    <section className="dark-preserve relative overflow-hidden rounded-[32px] p-6 sm:p-8 text-white min-h-[260px] flex flex-col"
      style={{ background: liveNow
        ? 'radial-gradient(600px 300px at 100% 0%, rgba(255,170,122,.55), transparent 60%), linear-gradient(135deg, #F26B25 0%, #D9521A 100%)'
        : 'radial-gradient(560px 300px at 100% 0%, rgba(242,107,37,.45), transparent 60%), radial-gradient(420px 260px at 0% 100%, rgba(29,189,179,.30), transparent 60%), linear-gradient(135deg, #0B1226 0%, #16203D 100%)' }}>
      <div className="absolute -right-10 -bottom-16 w-64 h-64 rounded-full border-[28px] border-white/10 pointer-events-none" />
      <div className="relative">
        <div className="text-[13px] font-bold text-white/75">{greetingFor()},</div>
        <h1 className="m-0 mt-1 text-[32px] sm:text-[40px] font-extrabold tracking-[-0.03em] leading-[1.05]">{name} 👋</h1>
      </div>

      <div className="relative mt-auto pt-6">
        {loading ? (
          <div className="h-[86px] rounded-3xl bg-white/10 animate-pulse" />
        ) : live ? (
          <div className="rounded-3xl bg-white/12 backdrop-blur-md p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4" style={{ background: 'rgba(255,255,255,.12)' }}>
            <span className={`w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 ${liveNow ? 'bg-white text-[#F26B25]' : 'bg-[#1DBDB3] text-[#0B1226]'}`}>
              {liveNow ? <Radio size={26} className="animate-pulse" /> : <CalendarClock size={26} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-white/80">
                {liveNow ? <><span className="w-2 h-2 rounded-full bg-white animate-ping" /> Live now</> : 'Next live class'}
                {live.attended && <span className="normal-case tracking-normal bg-white/20 px-2 py-0.5 rounded-full">✓ Attendance marked</span>}
              </div>
              <div className="text-[18px] font-extrabold leading-tight mt-1 truncate">{live.title || live.courseName}</div>
              <div className="text-[13px] text-white/75 mt-0.5 truncate">{[live.courseName !== live.title ? live.courseName : null, liveTimeLabel(live)].filter(Boolean).join(' · ')}</div>
            </div>
            {liveNow ? (
              <button type="button" onClick={() => joinLiveClass(liveNow, reload)} className="h-12 px-6 rounded-2xl bg-white text-[#C24A12] font-extrabold text-[14.5px] flex items-center justify-center gap-2 shadow-[0_14px_30px_-12px_rgba(0,0,0,.45)] hover:scale-[1.02] transition-transform cursor-pointer">
                <Video size={18} /> Join on Zoom
              </button>
            ) : (
              <button type="button" onClick={() => setActiveTab('mycourses')} className="h-12 px-5 rounded-2xl bg-white/15 text-white font-extrabold text-[14px] flex items-center justify-center gap-2 hover:bg-white/25 transition-colors cursor-pointer">
                Open classroom <ArrowRight size={16} />
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3">
            <p className="m-0 text-[14.5px] text-white/80 max-w-md">No live classes scheduled right now. Catch up on recordings and papers in your classroom.</p>
            <button type="button" onClick={() => setActiveTab('mycourses')} className="h-11 px-5 rounded-2xl bg-white text-[#0B1226] font-extrabold text-[14px] flex items-center gap-2 cursor-pointer">
              My classroom <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

export default function StudentOverview({ setActiveTab }) {
  const [dash, setDash] = useState(null);
  const [progress, setProgress] = useState(null);
  const [deliveries, setDeliveries] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    axios.get('/student/dashboard').then((r) => setDash(r.data)).catch(() => setDash({}));
    axios.get('/student/progress').then((r) => setProgress(r.data)).catch(() => setProgress({}));
    axios.get('/student/deliveries').then((r) => setDeliveries(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    axios.get('/student/announcements').then((r) => setAnnouncements((r.data?.items || r.data || []).slice?.(0, 3) || [])).catch(() => {});
  }, []);

  const subjects = dash?.enrolledCourses || [];
  const dues = useMemo(() => dash?.duePayments || [], [dash]);
  const overdue = dues.filter((d) => Number(d.diffDays) < 0);
  const nextDue = useMemo(() => [...dues].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0], [dues]);
  const activeDelivery = deliveries.find((d) => !['DELIVERED', 'RECEIVED', 'RETURNED'].includes(String(d.status || '').toUpperCase())) || deliveries[0];
  const att = progress?.attendance;
  const latestPaper = progress?.papers?.items?.find((p) => p.percent !== null);
  const tasks = progress?.tasks || [];

  return (
    <div className="sr-page dark-preserve space-y-5">
      {/* Row 1 — hero + attendance */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8"><LiveHero setActiveTab={setActiveTab} /></div>
        <Card className="xl:col-span-4 flex flex-col" as="section">
          <CardTitle icon={Sparkles} title="My progress" tone="teal" action={
            <button type="button" onClick={() => setActiveTab('progress')} className="text-[13px] font-extrabold text-[var(--sr-orange)] flex items-center gap-1 cursor-pointer">Details <ArrowRight size={14} /></button>
          } />
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              <Ring value={att?.rate ?? 0} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[24px] font-extrabold text-[var(--sr-text)] leading-none">{att?.rate ?? '–'}{att?.rate != null && '%'}</span>
                <span className="text-[11px] font-bold text-[var(--sr-muted)] mt-1">attendance</span>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <div className="flex justify-between text-[12.5px] font-bold text-[var(--sr-muted)] mb-1.5"><span>Live classes</span><span className="text-[var(--sr-text)]">{att ? `${att.attended}/${att.held}` : '–'}</span></div>
                <Bar value={att?.rate || 0} tone="teal" />
              </div>
              <div>
                <div className="flex justify-between text-[12.5px] font-bold text-[var(--sr-muted)] mb-1.5"><span>Paper average</span><span className="text-[var(--sr-text)]">{progress?.papers?.average != null ? `${progress.papers.average}%` : '–'}</span></div>
                <Bar value={progress?.papers?.average || 0} tone="orange" />
              </div>
            </div>
          </div>
          <p className="m-0 mt-auto pt-4 text-[12.5px] text-[var(--sr-muted)]">Last 60 days · join live classes from the sidebar to mark attendance automatically.</p>
        </Card>
      </div>

      {/* Row 2 — quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <StatTile icon={BookOpen} tone="orange" label="My subjects" value={dash ? subjects.length : '–'} hint={subjects.slice(0, 2).map((s) => s.name).join(', ') || 'Enroll to start'} onClick={() => setActiveTab(subjects.length ? 'mycourses' : 'courses')} />
        <StatTile icon={Wallet} tone={overdue.length ? 'danger' : 'teal'} label="Payments" value={!dash ? '–' : dues.length ? `${dues.length} due` : 'All paid'} hint={nextDue ? `${lkr(nextDue.amount)} · ${new Date(nextDue.dueDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}` : 'Nothing pending'} onClick={() => setActiveTab('history')} />
        <StatTile icon={Truck} tone="navy" label="Delivery" value={activeDelivery ? String(activeDelivery.status || 'Pending').replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase()) : 'None'} hint={activeDelivery?.trackingNumber ? `Tracking ${activeDelivery.trackingNumber}` : 'Tutes & books'} onClick={() => setActiveTab('delivery')} />
        <StatTile icon={Trophy} tone="orange" label="Latest paper" value={latestPaper ? `${latestPaper.percent}%` : '–'} hint={latestPaper?.title || 'No marks yet'} onClick={() => setActiveTab('progress')} />
      </div>

      {/* Row 3 — wall + side column */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8"><ClassWall /></div>

        <div className="xl:col-span-4 space-y-5">
          <Card>
            <CardTitle icon={ListChecks} title="To do" tone="navy" />
            {tasks.length === 0 ? (
              <p className="m-0 text-[13.5px] text-[var(--sr-muted)]">You're all caught up. 🎉</p>
            ) : (
              <ul className="m-0 p-0 list-none space-y-2">
                {tasks.slice(0, 4).map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => setActiveTab(t.type === 'PAYMENT' ? 'history' : 'mycourses')} className="w-full text-left flex items-center gap-3 p-3 rounded-2xl bg-[var(--sr-card-2)] hover:brightness-95 dark:hover:brightness-125 cursor-pointer">
                      <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${t.type === 'PAYMENT' ? 'bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)]' : 'bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)]'}`}>
                        {t.type === 'PAYMENT' ? <CreditCard size={16} /> : <FileText size={16} />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-bold text-[var(--sr-text)] truncate">{t.title}</span>
                        <span className="block text-[12px] text-[var(--sr-muted)] truncate">{[t.meta, t.due ? new Date(t.due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : null].filter(Boolean).join(' · ')}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardTitle icon={BookOpen} title="My subjects" tone="orange" action={
              <button type="button" onClick={() => setActiveTab('courses')} className="text-[13px] font-extrabold text-[var(--sr-orange)] cursor-pointer">+ Enroll</button>
            } />
            {subjects.length === 0 ? (
              <Empty icon={BookOpen} title="No subjects yet" text="Pick your grade and batch to start learning." action={<Button onClick={() => setActiveTab('courses')} className="mt-2">Explore courses <ArrowRight size={16} /></Button>} />
            ) : (
              <ul className="m-0 p-0 list-none space-y-2">
                {subjects.slice(0, 6).map((c, i) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setActiveTab('mycourses')} className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[var(--sr-card-2)] text-left cursor-pointer">
                      <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-[11px] font-extrabold shrink-0 ${['bg-[#F26B25] text-white', 'bg-[#1DBDB3] text-[#0B1226]', 'bg-[#0B1226] text-white dark:bg-[#24324F]'][i % 3]}`}>
                        {(c.code || c.name || 'S').slice(0, 3).toUpperCase()}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] font-bold text-[var(--sr-text)] truncate">{c.name}</span>
                        <span className="block text-[12px] text-[var(--sr-muted)] truncate">{c.lecturerName || c.group?.name || 'SM48'}</span>
                      </span>
                      <ChevronRight size={16} className="text-[var(--sr-muted)]" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardTitle icon={Megaphone} title="Announcements" tone="teal" action={
              <button type="button" onClick={() => setActiveTab('announcements')} className="text-[13px] font-extrabold text-[var(--sr-orange)] cursor-pointer">See all</button>
            } />
            {announcements.length === 0 ? (
              <p className="m-0 text-[13.5px] text-[var(--sr-muted)]">No announcements right now.</p>
            ) : (
              <ul className="m-0 p-0 list-none space-y-2">
                {announcements.map((a) => (
                  <li key={a.id}>
                    <button type="button" onClick={() => setActiveTab('announcements')} className="w-full text-left p-3 rounded-2xl bg-[var(--sr-card-2)] hover:brightness-95 dark:hover:brightness-125 cursor-pointer">
                      <span className="flex items-center gap-2">
                        <span className="text-[13.5px] font-bold text-[var(--sr-text)] truncate flex-1">{a.title || 'Announcement'}</span>
                        <span className="text-[11.5px] text-[var(--sr-muted)] shrink-0">{timeAgo(a.createdAt)}</span>
                      </span>
                      {a.body && <span className="block text-[12.5px] text-[var(--sr-muted)] mt-1 line-clamp-2">{a.body}</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
