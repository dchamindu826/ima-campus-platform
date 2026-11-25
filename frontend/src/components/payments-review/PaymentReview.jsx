import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import {
  Search, SlidersHorizontal, Download, Users, ShieldCheck, Loader2, Clock3, Timer, AlertTriangle, CheckCircle2,
  ChevronRight, MoreHorizontal, X, Inbox, RefreshCw, Layers, Wallet,
} from 'lucide-react';
import axios from '../../api/axios';
import ReviewDrawer, { Chip } from './ReviewDrawer';
import {
  SECTIONS, MORE_SECTIONS, sectionOf, lkr, ts, fmtDateTime, waitingFor, countdown, isOnline, isMismatch, initials,
} from './reviewUtils';
import StaffPerformanceModal from '../common/StaffPerformanceModal';
import ExportReportModal from '../common/ExportReportModal';
import AISlipVerification from '../admin/AISlipVerification';
import './payment-review.css';

const PAGE = 40;
const roleOf = (u) => String(u?.role || '').trim().toUpperCase();

export default function PaymentReview({ loggedInUser }) {
  const role = roleOf(loggedInUser);
  const isSystemAdmin = ['SYSTEM_ADMIN', 'DIRECTOR', 'SUPER'].includes(role);
  const isFinance = String(loggedInUser?.department || '').trim().toUpperCase() === 'FINANCE' || role === 'FINANCE';
  const isAdmin = isSystemAdmin || isFinance;
  const isManager = ['MANAGER', 'ASS MANAGER', 'ASS_MANAGER'].includes(role);
  const canAct = isAdmin || isManager;

  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [businesses, setBusinesses] = useState([]);
  const [allCourses, setAllCourses] = useState([]);
  const [section, setSection] = useState('Pending');
  const [moreOpen, setMoreOpen] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({ search: '', businessId: 'All', batchId: 'All', classType: 'All', method: 'All', dateFrom: '', dateTo: '', flag: 'All' });
  const [limit, setLimit] = useState(PAGE);
  const [openStudent, setOpenStudent] = useState(null);
  const [mode, setMode] = useState('manual');
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState('');
  const [showStaff, setShowStaff] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [ghost, setGhost] = useState(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);

  const load = useCallback(async (quiet = false) => {
    quiet ? setRefreshing(true) : setLoading(true);
    try {
      const r = await axios.get('/admin/payments');
      const list = Array.isArray(r.data) ? r.data : [];
      setPayments(list);
      return list;
    } catch {
      toast.error('Failed to load payments');
      return null;
    } finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => {
    load();
    if (canAct) axios.get('/admin/payments/courses').then((r) => setAllCourses(Array.isArray(r.data) ? r.data : [])).catch(() => {});
    axios.get('/admin/businesses').then((r) => {
      const list = r.data?.businesses || r.data?.data || r.data || [];
      setBusinesses(Array.isArray(list) ? list : []);
    }).catch(() => {});
  }, [load, canAct]);

  useEffect(() => { setLimit(PAGE); }, [section, filters]);

  /* ---------------- filtering ---------------- */
  const batches = useMemo(() => {
    const m = new Map();
    payments.forEach((p) => {
      if (filters.businessId !== 'All' && String(p.businessId) !== filters.businessId) return;
      if (p.batchId && p.batch && p.batch !== 'N/A') m.set(String(p.batchId), p.batch);
    });
    return [...m.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [payments, filters.businessId]);

  const matches = useCallback((p) => {
    const s = filters.search.trim().toLowerCase();
    if (s) {
      const hay = `${p.studentName} ${p.studentNo} ${p.phone} ${p.id}`.toLowerCase();
      if (!hay.includes(s)) return false;
    }
    if (filters.businessId !== 'All' && String(p.businessId) !== filters.businessId) return false;
    if (filters.batchId !== 'All' && String(p.batchId) !== filters.batchId) return false;
    if (filters.classType !== 'All' && String(p.classType) !== filters.classType) return false;
    if (filters.method === 'Online' && !isOnline(p)) return false;
    if (filters.method === 'Slip' && isOnline(p)) return false;
    if (!s && (filters.dateFrom || filters.dateTo)) {
      const d = p.date;
      if (!d || d === '-') return false;
      if (filters.dateFrom && d < filters.dateFrom) return false;
      if (filters.dateTo && d > filters.dateTo) return false;
    }
    if (filters.flag === 'Mismatch' && !isMismatch(p)) return false;
    if (filters.flag === 'Upgrade' && !p.isUpgrade) return false;
    if (filters.flag === 'Installment' && p.type !== 'Installment') return false;
    return true;
  }, [filters]);

  const filtered = useMemo(() => payments.filter(matches), [payments, matches]);

  /** student groups per section */
  const bySection = useMemo(() => {
    const out = {};
    filtered.forEach((p) => {
      const sec = sectionOf(p);
      out[sec] = out[sec] || new Map();
      const g = out[sec].get(p.studentId) || { studentId: p.studentId, studentName: p.studentName, studentNo: p.studentNo, phone: p.phone, items: [] };
      g.items.push(p);
      out[sec].set(p.studentId, g);
    });
    return out;
  }, [filtered]);

  const counts = useMemo(() => Object.fromEntries(Object.entries(bySection).map(([k, m]) => [k, m.size])), [bySection]);

  const rows = useMemo(() => {
    const list = [...(bySection[section]?.values() || [])].map((g) => {
      const items = [...g.items].sort((a, b) => ts(a) - ts(b));
      return {
        ...g, items,
        first: items[0], last: items[items.length - 1],
        total: items.reduce((t, p) => t + (parseFloat(p.amount) || 0), 0),
        expiry: Math.min(...items.map((p) => (p.validUntil ? new Date(p.validUntil).getTime() : Infinity))),
        touched: Math.max(...items.map((p) => new Date(p.updatedAt || p.createdAt || p.date).getTime() || 0)),
      };
    });
    if (section === 'Pending') list.sort((a, b) => ts(a.first) - ts(b.first)); // first come, first served
    else if (section === 'Post Pay') list.sort((a, b) => a.expiry - b.expiry); // ending soonest first
    else if (section === 'Upcoming') list.sort((a, b) => new Date(a.first.dueDate || 0) - new Date(b.first.dueDate || 0));
    else list.sort((a, b) => b.touched - a.touched); // latest first
    return list;
  }, [bySection, section]);

  /* ---------------- top stats ---------------- */
  const stats = useMemo(() => {
    const pend = filtered.filter((p) => sectionOf(p) === 'Pending');
    const oldest = pend.reduce((m, p) => (ts(p) && (!m || ts(p) < m) ? ts(p) : m), 0);
    const pp = filtered.filter((p) => p.status === 'Post Pay');
    const soon = pp.filter((p) => p.validUntil && new Date(p.validUntil).getTime() - now < 86400000).length;
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });
    const approvedToday = filtered.filter((p) => ['Approved', 'Free Card', 'Discount'].includes(p.status) && p.updatedAt && new Date(p.updatedAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' }) === today);
    return {
      pendingPayments: pend.length,
      pendingStudents: counts.Pending || 0,
      oldest,
      mismatch: pend.filter(isMismatch).length,
      postPay: pp.length,
      soon,
      approvedToday: approvedToday.length,
      approvedTodaySum: approvedToday.reduce((t, p) => t + (parseFloat(p.amount) || 0), 0),
    };
  }, [filtered, counts, now]);

  /* ---------------- ghost login (same behaviour as before) ---------------- */
  const [adminSession, setAdminSession] = useState(null);
  const ghostLogin = async (student) => {
    if (!window.confirm(`Open the LMS as ${student.studentName}?`)) return;
    try {
      toast.loading('Opening student view…', { id: 'ghost' });
      const r = await axios.post('/admin/ghost-login', { studentId: student.studentId });
      setAdminSession({ token: localStorage.getItem('token'), user: localStorage.getItem('user') });
      localStorage.setItem('token', r.data.token);
      localStorage.setItem('user', JSON.stringify(r.data.user));
      setGhost('/student/dashboard');
      toast.success('Student view open', { id: 'ghost' });
    } catch { toast.error('Could not open student view', { id: 'ghost' }); }
  };
  const endGhost = () => {
    if (adminSession) { localStorage.setItem('token', adminSession.token); localStorage.setItem('user', adminSession.user); }
    setGhost(null);
    toast.success('Back to your admin session');
  };

  // After an action: refresh, and move on when the student has nothing left in this section.
  const afterAction = async () => {
    const list = await load(true);
    if (!list || !openStudent) return;
    const left = list.some((p) => p.studentId === openStudent.studentId && sectionOf(p) === section);
    if (!left) setOpenStudent(null);
  };

  const allTabs = [...SECTIONS, ...MORE_SECTIONS];
  const activeMeta = allTabs.find((t) => t.key === section);
  const inMore = MORE_SECTIONS.some((m) => m.key === section);
  const sel = 'h-11 px-3 rounded-xl bg-[var(--card)] border border-[var(--line)] text-[var(--text)] text-[13.5px] font-semibold outline-none focus:border-[var(--orange)]';
  const activeFilterCount = ['businessId', 'batchId', 'classType', 'method', 'flag'].filter((k) => filters[k] !== 'All').length + (filters.dateFrom ? 1 : 0) + (filters.dateTo ? 1 : 0);

  return (
    <div className="pr-root dark-preserve w-full pb-12 text-[var(--text)]" style={{ fontFamily: "'Plus Jakarta Sans','Inter',system-ui,sans-serif" }}>
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <div className="text-[12px] font-extrabold tracking-[0.12em] uppercase text-[var(--orangeText)]">Finance</div>
          <h1 className="m-0 mt-0.5 text-[30px] font-extrabold tracking-[-0.02em] leading-tight">Payment review</h1>
          <p className="m-0 mt-1 text-[13.5px] text-[var(--muted)]">New LMS payments arrive in <b className="text-[var(--text)]">Pending</b> in the order they were made. Click a student to review.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex p-1 rounded-2xl bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)]">
            <button type="button" onClick={() => setMode('manual')} className={`h-9 px-3.5 rounded-xl text-[13px] font-extrabold transition-all ${mode === 'manual' ? 'bg-[#F26B25] text-white shadow-md shadow-orange-500/25' : 'text-[var(--muted)] hover:text-[var(--text)]'}`}>Manual</button>
            <button type="button" onClick={() => (mode === 'ai' ? null : setPwOpen(true))} className={`h-9 px-3.5 rounded-xl text-[13px] font-extrabold flex items-center gap-1.5 transition-all ${mode === 'ai' ? 'bg-[var(--teal)] text-[#0B1226]' : 'text-[var(--muted)] hover:text-[var(--text)]'}`}><ShieldCheck size={15} /> AI verify</button>
          </div>
          <button type="button" onClick={() => setShowStaff(true)} className="h-11 px-4 rounded-2xl bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] text-[13px] font-extrabold flex items-center gap-2 hover:border-[#F26B25]/40 transition"><Users size={16} /> Staff</button>
          <button type="button" onClick={() => setShowExport(true)} className="h-11 px-4 rounded-2xl bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] text-[13px] font-extrabold flex items-center gap-2 hover:border-[#F26B25]/40 transition"><Download size={16} /> Export</button>
          <button type="button" onClick={() => load(true)} className="w-11 h-11 rounded-2xl bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] flex items-center justify-center hover:border-[#F26B25]/40 transition" title="Refresh"><RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} /></button>
        </div>
      </div>

      {mode === 'ai' ? (
        <div className="rounded-[28px] bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] overflow-hidden"><AISlipVerification loggedInUser={loggedInUser} /></div>
      ) : (
        <>
          {/* stat tiles */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-5">
            <button type="button" onClick={() => setSection('Pending')} className="text-left rounded-[26px] p-5 text-white min-h-[132px] flex flex-col border border-[#F26B25]/40 shadow-[0_12px_28px_-8px_rgba(242,107,37,0.5)] transition hover:scale-[1.01]" style={{ background: 'radial-gradient(360px 200px at 100% 0%, rgba(255,170,122,.5), transparent 60%), linear-gradient(135deg,#F26B25,#C9501A)' }}>
              <span className="flex items-center gap-2 text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-white/80"><Inbox size={15} /> Waiting for review</span>
              <span className="mt-auto text-[34px] font-extrabold leading-none tracking-[-0.02em]">{stats.pendingStudents}<span className="text-[15px] font-bold text-white/80"> students</span></span>
              <span className="text-[12.5px] text-white/85 font-semibold mt-1">{stats.pendingPayments} payments{stats.oldest ? ` · oldest ${waitingFor(stats.oldest)} ago` : ''}</span>
            </button>
            <button type="button" onClick={() => { setSection('Pending'); setFilters((f) => ({ ...f, flag: 'Mismatch' })); }} className="text-left rounded-[26px] p-5 bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] min-h-[132px] flex flex-col transition hover:border-[#E5384F]/40 hover:shadow-[0_8px_25px_-8px_rgba(229,56,79,0.2)]">
              <span className="w-10 h-10 rounded-xl bg-[rgba(229,56,79,0.12)] text-[#E5384F] flex items-center justify-center"><AlertTriangle size={18} /></span>
              <span className="mt-auto text-[26px] font-extrabold leading-none">{stats.mismatch}</span>
              <span className="text-[12.5px] text-[var(--muted)] font-bold mt-1">Amount mismatches in pending</span>
            </button>
            <button type="button" onClick={() => setSection('Post Pay')} className="text-left rounded-[26px] p-5 bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] min-h-[132px] flex flex-col transition hover:border-[#F26B25]/40 hover:shadow-[0_8px_25px_-8px_rgba(242,107,37,0.2)]">
              <span className="w-10 h-10 rounded-xl bg-[var(--orangeSoft)] text-[#F26B25] flex items-center justify-center"><Timer size={18} /></span>
              <span className="mt-auto text-[26px] font-extrabold leading-none">{stats.postPay}</span>
              <span className="text-[12.5px] text-[var(--muted)] font-bold mt-1">On Post Pay{stats.soon ? ` · ${stats.soon} end within 24h` : ''}</span>
            </button>
            <div className="rounded-[26px] p-5 bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] min-h-[132px] flex flex-col transition hover:border-[#15803D]/40 hover:shadow-[0_8px_25px_-8px_rgba(21,128,61,0.2)]">
              <span className="w-10 h-10 rounded-xl bg-[var(--okSoft)] text-[var(--ok)] flex items-center justify-center"><CheckCircle2 size={18} /></span>
              <span className="mt-auto text-[26px] font-extrabold leading-none">{stats.approvedToday}</span>
              <span className="text-[12.5px] text-[var(--muted)] font-bold mt-1">Approved today · {lkr(stats.approvedTodaySum)}</span>
            </div>
          </div>

          {/* section tabs */}
          <div className="flex items-center gap-2 mb-4 overflow-x-auto pb-1 [scrollbar-width:none]">
            {SECTIONS.map((t) => (
              <button key={t.key} type="button" onClick={() => setSection(t.key)}
                className={`shrink-0 h-12 pl-4 pr-3.5 rounded-2xl text-[14px] font-extrabold flex items-center gap-2.5 transition-all duration-200 border ${
                  section === t.key 
                    ? 'bg-gradient-to-r from-[#F26B25] to-[#D9521A] text-white border-[#F26B25] shadow-[0_10px_24px_-8px_rgba(242,107,37,0.6)]' 
                    : 'bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)] border-[var(--line)] hover:border-[#F26B25]/40 shadow-[var(--tile-shadow)]'
                }`}>
                {t.label}
                <span className={`min-w-[24px] h-6 px-2 rounded-full text-[11.5px] font-black flex items-center justify-center ${
                  section === t.key 
                    ? 'bg-white text-[#F26B25]' 
                    : t.key === 'Pending' && counts.Pending 
                      ? 'bg-[#F26B25] text-white' 
                      : 'bg-[var(--card2)] text-[var(--muted)]'
                }`}>{counts[t.key] || 0}</span>
              </button>
            ))}
            <div className="relative shrink-0">
              <button type="button" onClick={() => setMoreOpen((v) => !v)} className={`h-12 px-4 rounded-2xl text-[14px] font-extrabold flex items-center gap-2 border shadow-[var(--tile-shadow)] transition-all ${inMore ? 'bg-gradient-to-r from-[#F26B25] to-[#D9521A] text-white border-[#F26B25] shadow-[0_10px_24px_-8px_rgba(242,107,37,0.6)]' : 'bg-[var(--card)] text-[var(--muted)] hover:text-[var(--text)] border-[var(--line)] hover:border-[#F26B25]/40'}`}>
                <MoreHorizontal size={17} /> {inMore ? activeMeta.label : 'More'}
              </button>
            </div>
          </div>
          {moreOpen && (
            <div className="flex gap-2 mb-4 -mt-1">
              {MORE_SECTIONS.map((t) => (
                <button key={t.key} type="button" onClick={() => { setSection(t.key); setMoreOpen(false); }} className={`h-10 px-3.5 rounded-xl text-[13px] font-extrabold flex items-center gap-2 border transition ${section === t.key ? 'bg-gradient-to-r from-[#F26B25] to-[#D9521A] text-white border-[#F26B25] shadow-md shadow-orange-500/30' : 'bg-[var(--card)] text-[var(--muted)] border-[var(--line)] hover:border-[#F26B25]/40'}`}>
                  {t.label} <span className="opacity-80">{counts[t.key] || 0}</span>
                </button>
              ))}
            </div>
          )}

          {/* search + filters */}
          <div className="rounded-[22px] bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] p-3 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                <input value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} placeholder="Search name, STU no, phone or payment ID (searches all sections)"
                  className="w-full h-11 pl-10 pr-3 rounded-xl bg-[var(--card2)] text-[var(--text)] text-[14px] font-semibold outline-none border border-transparent focus:border-[#F26B25] focus:ring-2 focus:ring-[#F26B25]/20" />
              </div>
              <select value={filters.flag} onChange={(e) => setFilters({ ...filters, flag: e.target.value })} className={sel}>
                <option value="All">All payments</option>
                <option value="Mismatch">Amount mismatch</option>
                <option value="Upgrade">Upgrade slips</option>
                <option value="Installment">Installments</option>
              </select>
              <button type="button" onClick={() => setShowFilters((v) => !v)} className={`h-11 px-4 rounded-xl text-[13.5px] font-extrabold flex items-center gap-2 transition ${showFilters || activeFilterCount ? 'bg-[#F26B25] text-white shadow-md shadow-orange-500/25' : 'bg-[var(--card2)] text-[var(--text)] hover:border-[#F26B25]/40 border border-transparent'}`}>
                <SlidersHorizontal size={16} /> Filters{activeFilterCount ? ` · ${activeFilterCount}` : ''}
              </button>
              {(activeFilterCount > 0 || filters.search) && (
                <button type="button" onClick={() => setFilters({ search: '', businessId: 'All', batchId: 'All', classType: 'All', method: 'All', dateFrom: '', dateTo: '', flag: 'All' })} className="h-11 px-3 rounded-xl text-[13px] font-bold text-[var(--muted)] hover:text-[#F26B25] flex items-center gap-1 transition-colors"><X size={15} /> Clear</button>
              )}
            </div>
            {showFilters && (
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2 mt-2.5 pt-2.5 border-t border-[var(--line)]">
                {isAdmin && (
                  <select value={filters.businessId} onChange={(e) => setFilters({ ...filters, businessId: e.target.value, batchId: 'All' })} className={sel}>
                    <option value="All">All businesses</option>
                    {businesses.map((b) => <option key={b.id} value={String(b.id)}>{b.name}</option>)}
                  </select>
                )}
                <select value={filters.batchId} onChange={(e) => setFilters({ ...filters, batchId: e.target.value })} className={sel}>
                  <option value="All">All intakes</option>
                  {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
                <select value={filters.classType} onChange={(e) => setFilters({ ...filters, classType: e.target.value })} className={sel}>
                  <option value="All">Theory + Paper</option>
                  <option value="1">Theory class</option>
                  <option value="2">Paper class</option>
                </select>
                <select value={filters.method} onChange={(e) => setFilters({ ...filters, method: e.target.value })} className={sel}>
                  <option value="All">Slip + Online</option>
                  <option value="Slip">Slip / bank</option>
                  <option value="Online">Online (card)</option>
                </select>
                <input type="date" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} className={sel} title="From" />
                <input type="date" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} className={sel} title="To" />
              </div>
            )}
          </div>

          {/* list */}
          <div className="flex items-center justify-between mb-2.5 px-1">
            <div className="text-[13px] font-bold text-[var(--muted)]">
              <b className="text-[var(--text)]">{activeMeta?.label}</b> · {rows.length} student{rows.length === 1 ? '' : 's'}
              {section === 'Pending' && ' · oldest first'}{section === 'Post Pay' && ' · ending soonest first'}
            </div>
            {filters.search && <Chip tone="warn">Searching all sections</Chip>}
          </div>

          {loading ? (
            <div className="space-y-2.5">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-[84px] rounded-[22px] bg-[var(--card)] animate-pulse" />)}</div>
          ) : rows.length === 0 ? (
            <div className="rounded-[26px] bg-[var(--card)] shadow-[var(--tile-shadow)] py-16 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[var(--card2)] mx-auto flex items-center justify-center text-[var(--muted)]"><Inbox size={24} /></div>
              <div className="mt-3 text-[15px] font-extrabold">{section === 'Pending' ? 'All caught up 🎉' : 'Nothing here'}</div>
              <div className="text-[13px] text-[var(--muted)] mt-1">No {activeMeta?.label?.toLowerCase()} payments for these filters.</div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {rows.slice(0, limit).map((r, idx) => {
                const p = r.first;
                const multi = r.items.length > 1;
                const mm = r.items.some(isMismatch);
                const cd = section === 'Post Pay' ? countdown(r.items.find((x) => x.validUntil)?.validUntil, now) : null;
                return (
                  <button key={r.studentId} type="button" onClick={() => setOpenStudent(r)}
                    className="group w-full text-left rounded-[22px] bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] p-3.5 sm:p-4 flex items-center gap-3.5 transition-all duration-200 hover:border-[#F26B25]/70 hover:shadow-[0_10px_28px_-10px_rgba(242,107,37,0.25)] hover:translate-y-[-1px]">
                    {section === 'Pending' && <span className="hidden sm:flex w-8 text-[12px] font-black text-[var(--muted)] justify-center">{idx + 1}</span>}
                    <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F26B25]/15 to-[#F26B25]/5 text-[#F26B25] border border-[#F26B25]/25 flex items-center justify-center text-[14px] font-black shrink-0 relative shadow-sm ring-2 ring-[#F26B25]/10 group-hover:scale-105 transition-transform">
                      {initials(r.studentName)}
                      {multi && <span className="absolute -top-1.5 -right-1.5 min-w-[22px] h-[22px] px-1 rounded-full bg-[#F26B25] text-white text-[11px] font-black flex items-center justify-center ring-2 ring-[var(--card)] shadow-sm">{r.items.length}</span>}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="text-[15px] font-black truncate max-w-[260px] text-[var(--text)] group-hover:text-[#F26B25] transition-colors">{r.studentName}</span>
                        <span className="text-[12px] font-bold text-[var(--muted)]">{r.studentNo}</span>
                        {p.phone && p.phone !== 'N/A' && <span className="hidden md:inline text-[12px] font-bold text-[var(--muted)]">{p.phone}</span>}
                      </span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="text-[12.5px] font-bold text-[var(--muted)] truncate max-w-[340px]">{p.business} · {p.batch}</span>
                        <Chip tone={p.classType === 2 ? 'warn' : 'teal'}>{p.classType === 2 ? 'Paper' : 'Theory'}</Chip>
                        {p.type === 'Installment' && <Chip>Installment</Chip>}
                        {r.items.some((x) => x.isUpgrade) && <Chip tone="navy">Upgrade</Chip>}
                        {isOnline(p) && <Chip tone="navy">Online</Chip>}
                        {mm && <Chip tone="danger"><AlertTriangle size={11} /> Mismatch</Chip>}
                        {multi && <Chip tone="orange"><Layers size={11} /> {r.items.length} payments</Chip>}
                        {Number(p.walletBalance) < 0 && <Chip tone="danger"><Wallet size={11} /> Arrears</Chip>}
                      </span>
                    </span>
                    <span className="hidden md:flex flex-col items-end gap-1 shrink-0 w-[150px]">
                      {cd ? (
                        <>
                          <Chip tone={cd.expired ? 'danger' : 'warn'}><Timer size={11} /> {cd.label}</Chip>
                          <span className="w-full h-1.5 rounded-full bg-[var(--card2)] overflow-hidden"><span className="block h-full bg-[#F26B25] rounded-full" style={{ width: `${cd.pct}%` }} /></span>
                        </>
                      ) : section === 'Upcoming' ? (
                        <span className="text-[12px] font-bold text-[var(--muted)]">Due {p.dueDate || '—'}</span>
                      ) : (
                        <span className="text-[12px] font-bold text-[var(--muted)] flex items-center gap-1"><Clock3 size={12} /> {fmtDateTime(section === 'Pending' ? p.createdAt || p.date : r.last.updatedAt || r.last.createdAt)}</span>
                      )}
                      {section === 'Pending' && p.createdAt && <span className="text-[11.5px] font-black text-[#F26B25]">waiting {waitingFor(p.createdAt)}</span>}
                    </span>
                    <span className="text-right shrink-0 min-w-[110px]">
                      <span className="block text-[17px] font-black text-[var(--text)] group-hover:text-[#F26B25] transition-colors">{lkr(r.total)}</span>
                      {multi && <span className="block text-[11.5px] text-[var(--muted)] font-bold">{r.items.length} payments</span>}
                    </span>
                    <ChevronRight size={18} className="text-[var(--muted)] shrink-0 group-hover:translate-x-1 group-hover:text-[#F26B25] transition-all" />
                  </button>
                );
              })}
              {rows.length > limit && (
                <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="w-full h-12 rounded-2xl bg-[var(--card)] shadow-[var(--tile-shadow)] text-[13.5px] font-extrabold flex items-center justify-center gap-2">
                  Show more ({rows.length - limit} left)
                </button>
              )}
            </div>
          )}
        </>
      )}

      {openStudent && (
        <ReviewDrawer
          student={openStudent}
          section={section}
          allPayments={payments}
          canAct={canAct}
          businesses={businesses}
          allCourses={allCourses}
          onClose={() => setOpenStudent(null)}
          onChanged={afterAction}
          onGhostLogin={ghostLogin}
        />
      )}

      {pwOpen && createPortal(
        <div className="pr-root dark-preserve fixed inset-0 z-[99999] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setPwOpen(false)}>
          <form onClick={(e) => e.stopPropagation()} onSubmit={(e) => {
            e.preventDefault();
            if (pw === 'admin123') { setMode('ai'); setPwOpen(false); setPw(''); toast.success('AI verification unlocked'); } else toast.error('Incorrect password');
          }} className="w-full max-w-sm rounded-[26px] bg-[var(--card)] p-6 shadow-2xl text-[var(--text)]">
            <div className="flex items-center gap-2 text-[18px] font-extrabold"><ShieldCheck className="text-[var(--teal)]" /> AI verification</div>
            <p className="text-[13px] text-[var(--muted)] mt-1">Enter the password to unlock.</p>
            <input type="password" autoFocus value={pw} onChange={(e) => setPw(e.target.value)} className="mt-4 w-full h-12 px-4 rounded-xl bg-[var(--card2)] text-[var(--text)] font-bold outline-none border border-transparent focus:border-[var(--orange)]" />
            <button type="submit" className="mt-4 w-full h-12 rounded-2xl bg-[var(--teal)] text-[#0B1226] font-extrabold">Unlock</button>
          </form>
        </div>,
        document.body,
      )}

      {showStaff && <StaffPerformanceModal onClose={() => setShowStaff(false)} />}
      {showExport && (
        <ExportReportModal onClose={() => setShowExport(false)} payments={payments}
          filters={{ search: filters.search, businessId: filters.businessId, batchId: filters.batchId, groupId: 'All', classType: filters.classType, subjectId: [], dateFrom: filters.dateFrom, dateTo: filters.dateTo, method: 'All' }}
          businesses={businesses} batches={batches} />
      )}

      {ghost && createPortal(
        <div className="fixed inset-0 z-[999999] bg-black">
          <div className="h-14 bg-[#0B1226] flex items-center justify-between px-6">
            <div className="flex items-center gap-3 text-white text-[13px] font-extrabold"><span className="w-2.5 h-2.5 rounded-full bg-[#1DBDB3] animate-pulse" /> Viewing as student</div>
            <button type="button" onClick={endGhost} className="h-9 px-4 rounded-xl bg-[#F26B25] text-white text-[13px] font-extrabold">End session</button>
          </div>
          <iframe src={ghost} className="w-full h-[calc(100vh-3.5rem)] border-0" title="Student view" />
        </div>,
        document.body,
      )}
    </div>
  );
}
