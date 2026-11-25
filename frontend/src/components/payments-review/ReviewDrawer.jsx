import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import toast from 'react-hot-toast';
import {
  X, Zap, Building2, Timer, Gift, Tag, Scale, Ban, Trash2, Truck, Loader2, FileText, ChevronLeft, ChevronRight,
  ShieldCheck, AlertTriangle, CheckCircle2, Wallet, Copy, LogIn, Package, Search, Plus, Minus, Hand, Clock3,
} from 'lucide-react';
import axios from '../../api/axios';
import {
  lkr, fmtDateTime, waitingFor, countdown, isOnline, isMismatch, slipUrl, initials, subjectsOf, cleanRemark,
  sectionOf, isOpenForAction, isApprovedLike,
} from './reviewUtils';

/* ------------------------------------------------------------------ small UI bits */
const STATUS_TONE = {
  Pending: 'warn', 'Post Pay': 'orange', Approved: 'ok', Institute: 'ok', Adjusted: 'teal', 'Free Card': 'teal', Discount: 'teal',
  Rejected: 'danger', Trash: 'muted', Upcoming: 'navy',
};
const toneClass = {
  ok: 'bg-[var(--okSoft)] text-[var(--ok)]',
  warn: 'bg-[var(--orangeSoft)] text-[var(--orangeText)]',
  orange: 'bg-[var(--orange)] text-white',
  teal: 'bg-[var(--tealSoft)] text-[var(--tealText)]',
  danger: 'bg-[rgba(229,56,79,0.12)] text-[#E5384F]',
  muted: 'bg-[var(--card2)] text-[var(--muted)]',
  navy: 'bg-[rgba(99,124,180,0.16)] text-[var(--text)]',
};
export const Chip = ({ tone = 'muted', children, className = '' }) => (
  <span className={`inline-flex items-center gap-1 h-6 px-2.5 rounded-full text-[11px] font-extrabold whitespace-nowrap ${toneClass[tone]} ${className}`}>{children}</span>
);

const Field = ({ label, required, children, hint }) => (
  <label className="block">
    <span className="block text-[12px] font-extrabold text-[var(--muted)] mb-1.5">{label}{required && <span className="text-[#E5384F]"> *</span>}</span>
    {children}
    {hint && <span className="block mt-1 text-[11.5px] text-[var(--muted)]">{hint}</span>}
  </label>
);
const inputCls = 'w-full h-11 px-3.5 rounded-xl bg-[var(--card)] border border-[var(--line)] text-[var(--text)] text-[14px] font-semibold outline-none focus:border-[var(--orange)] focus:ring-4 focus:ring-[rgba(242,107,37,0.15)] transition';
const areaCls = `${inputCls} !h-auto py-2.5 resize-none`;

const PrimaryBtn = ({ children, busy, tone = 'orange', ...rest }) => {
  const tones = {
    orange: 'bg-[var(--orange)] text-white',
    teal: 'bg-[var(--teal)] text-[#0B1226]',
    danger: 'bg-[#E5384F] text-white',
    navy: 'bg-[var(--text)] text-[var(--card)]',
  };
  return (
    <button type="button" disabled={busy || rest.disabled} {...rest}
      className={`h-12 px-6 rounded-2xl font-extrabold text-[14px] flex items-center justify-center gap-2 transition hover:brightness-110 active:scale-[.99] disabled:opacity-50 disabled:pointer-events-none ${tones[tone]} ${rest.className || ''}`}>
      {busy ? <Loader2 size={17} className="animate-spin" /> : null}{children}
    </button>
  );
};

/* ------------------------------------------------------------------ slip lightbox */
function Lightbox({ files, index, onClose, onIndex, title }) {
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onIndex((index + 1) % files.length);
      if (e.key === 'ArrowLeft') onIndex((index - 1 + files.length) % files.length);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [index, files.length, onClose, onIndex]);
  const f = files[index];
  const url = slipUrl(f);
  const pdf = /\.pdf$/i.test(f);
  return createPortal(
    <div data-lightbox className="dark-preserve fixed inset-0 z-[100001] bg-black/85 backdrop-blur-sm flex flex-col" onClick={onClose}>
      <div className="flex items-center justify-between px-5 py-3 text-white" onClick={(e) => e.stopPropagation()}>
        <div className="text-[13px] font-bold opacity-80">{title} · {index + 1} / {files.length}</div>
        <div className="flex gap-2">
          <a href={url} target="_blank" rel="noreferrer" className="h-9 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-[12.5px] font-bold flex items-center">Open original</a>
          <button type="button" onClick={onClose} className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center" aria-label="Close"><X size={18} /></button>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex items-center justify-center gap-3 px-3 pb-5" onClick={(e) => e.stopPropagation()}>
        {files.length > 1 && <button type="button" onClick={() => onIndex((index - 1 + files.length) % files.length)} className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0"><ChevronLeft /></button>}
        {pdf ? <embed src={url} type="application/pdf" className="w-full max-w-4xl h-full rounded-xl bg-white" />
          : <img src={url} alt="" className="max-w-full max-h-full object-contain rounded-xl shadow-2xl" />}
        {files.length > 1 && <button type="button" onClick={() => onIndex((index + 1) % files.length)} className="w-11 h-11 rounded-2xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0"><ChevronRight /></button>}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------------------------------------------ action panels */
const ACTIONS = [
  { key: 'quick', label: 'Quick approve', sub: 'Slip is correct', icon: Zap, tone: 'ok' },
  { key: 'institute', label: 'Institute', sub: 'Paid at institute · tutes', icon: Building2, tone: 'navy' },
  { key: 'postpay', label: 'Post Pay', sub: '5 days temp access', icon: Timer, tone: 'warn' },
  { key: 'free', label: 'Free Card', sub: 'Free with a reason', icon: Gift, tone: 'teal' },
  { key: 'discount', label: 'Discount', sub: 'Set subject prices', icon: Tag, tone: 'teal' },
  { key: 'adjust', label: 'Adjust', sub: 'Under / over paid, change', icon: Scale, tone: 'warn' },
];

const nextMonthISO = () => { const d = new Date(); d.setMonth(d.getMonth() + 1); return d.toISOString().split('T')[0]; };

function QuickPanel({ pay, run }) {
  const [due, setDue] = useState(nextMonthISO());
  const inst = pay.type === 'Installment';
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[var(--okSoft)] p-4 flex items-center gap-3">
        <CheckCircle2 className="text-[var(--ok)] shrink-0" />
        <p className="m-0 text-[13.5px] text-[var(--text)] font-semibold">Approve exactly <b>{lkr(pay.amount)}</b>. Tutes go to the delivery department automatically.</p>
      </div>
      {isMismatch(pay) && (
        <div className="rounded-2xl bg-[rgba(229,56,79,0.10)] p-3.5 text-[13px] font-semibold text-[#E5384F] flex gap-2"><AlertTriangle size={17} className="shrink-0" /> Slip amount doesn't match the expected {lkr(pay.systemTotal)}. Use <b>Adjust</b> if the student paid less or more.</div>
      )}
      {inst && <Field label="Next installment due date"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} /></Field>}
      <PrimaryBtn tone="teal" className="w-full" onClick={() => run(async () => {
        if (inst) {
          await axios.post('/admin/payments/action/installment', { paymentId: pay.id, nextDueDate: due, action: 'Approve', actualAmountPaid: parseFloat(pay.amount), remark: '', isSelfPicked: false });
        } else {
          await axios.post('/admin/payments/action', { paymentId: pay.id, action: 'Approve', isSelfPicked: false, actualAmountPaid: parseFloat(pay.amount), remark: '' });
        }
        return { msg: 'Payment approved', section: 'Approved' };
      })}><Zap size={17} /> Approve {lkr(pay.amount)}</PrimaryBtn>
    </div>
  );
}

function InstitutePanel({ pay, run }) {
  const subs = subjectsOf(pay);
  const [amount, setAmount] = useState(String(pay.amount ?? ''));
  const [mode, setMode] = useState('courier');
  const [picked, setPicked] = useState(() => subs.map((s) => s.id));
  const [remark, setRemark] = useState('');
  const [due, setDue] = useState(nextMonthISO());
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const modes = [
    { k: 'given', t: 'Tutes already given', d: 'Handed over at the institute', icon: Hand },
    { k: 'pickup', t: 'Self pickup', d: 'Delivery dept prepares · student collects', icon: Package },
    { k: 'courier', t: 'Courier delivery', d: 'Delivery dept prepares & sends', icon: Truck },
  ];
  return (
    <div className="space-y-4">
      <Field label="Amount received at the institute (LKR)" hint={Number(amount) !== Number(pay.amount) ? 'Different from the payment amount — the difference goes to the student wallet.' : undefined}>
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} />
      </Field>
      <div>
        <span className="block text-[12px] font-extrabold text-[var(--muted)] mb-1.5">Tutes</span>
        <div className="grid sm:grid-cols-3 gap-2">
          {modes.map((m) => (
            <button key={m.k} type="button" onClick={() => setMode(m.k)}
              className={`text-left p-3 rounded-2xl border-2 transition ${mode === m.k ? 'border-[var(--orange)] bg-[var(--orangeSoft)]' : 'border-[var(--line)] bg-[var(--card)] hover:border-[var(--muted)]'}`}>
              <m.icon size={18} className={mode === m.k ? 'text-[var(--orangeText)]' : 'text-[var(--muted)]'} />
              <span className="block mt-1.5 text-[13px] font-extrabold text-[var(--text)]">{m.t}</span>
              <span className="block text-[11.5px] text-[var(--muted)] leading-snug">{m.d}</span>
            </button>
          ))}
        </div>
      </div>
      {mode !== 'given' && (
        <div>
          <span className="block text-[12px] font-extrabold text-[var(--muted)] mb-1.5">Send tutes for (untick subjects the student already has)</span>
          <div className="grid sm:grid-cols-2 gap-2">
            {subs.map((s) => (
              <label key={s.id} className={`flex items-center gap-2.5 p-3 rounded-xl cursor-pointer border ${picked.includes(s.id) ? 'border-[var(--teal)] bg-[var(--tealSoft)]' : 'border-[var(--line)] bg-[var(--card)]'}`}>
                <input type="checkbox" checked={picked.includes(s.id)} onChange={() => toggle(s.id)} className="w-4 h-4 accent-[#1DBDB3]" />
                <span className="text-[13px] font-bold text-[var(--text)] truncate">{s.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}
      {pay.type === 'Installment' && <Field label="Next installment due date"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} /></Field>}
      <Field label="Note (optional)"><textarea rows={2} value={remark} onChange={(e) => setRemark(e.target.value)} className={areaCls} placeholder="Receipt no, who collected…" /></Field>
      <PrimaryBtn tone="navy" className="w-full" disabled={mode !== 'given' && picked.length === 0} onClick={() => run(async () => {
        const r = await axios.post('/admin/payments/institute', { paymentId: pay.id, actualAmountPaid: amount, tuteMode: mode, subjectIds: picked, remark, nextDueDate: due });
        return { msg: r.data?.message || 'Institute payment approved', section: Number(amount) !== Number(pay.amount) ? 'Adjusted' : 'Institute', warn: r.data?.warning };
      })}><Building2 size={17} /> Approve institute payment</PrimaryBtn>
    </div>
  );
}

function PostPayPanel({ pay, run }) {
  const [note, setNote] = useState('');
  const until = new Date(Date.now() + 5 * 86400000);
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[var(--orangeSoft)] p-4 flex gap-3">
        <Timer className="text-[var(--orangeText)] shrink-0" />
        <div className="text-[13.5px] text-[var(--text)]">
          <b>5 days temporary access</b> — until <b>{until.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Colombo' })}</b>.
          <span className="block text-[var(--muted)] mt-1">A countdown starts. If it isn't approved by then, the payment goes back to <b>Pending</b> and the student loses access automatically.</span>
        </div>
      </div>
      <Field label="Note (optional)"><input value={note} onChange={(e) => setNote(e.target.value)} className={inputCls} placeholder="e.g. slip unclear, checking with bank" /></Field>
      <PrimaryBtn className="w-full" onClick={() => run(async () => {
        await axios.post('/admin/payments/post-pay', { paymentId: pay.id, remark: note });
        return { msg: 'Post Pay started — 5 days', section: 'Post Pay' };
      })}><Timer size={17} /> Start 5-day Post Pay</PrimaryBtn>
    </div>
  );
}

function FreeCardPanel({ pay, run }) {
  const [reason, setReason] = useState('');
  return (
    <div className="space-y-4">
      <p className="m-0 text-[13.5px] text-[var(--muted)]">The student gets full access with <b className="text-[var(--text)]">LKR 0</b>. Finance can see the reason in reports.</p>
      <Field label="Reason" required><textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={areaCls} placeholder="Why is this student getting a free card?" /></Field>
      <PrimaryBtn tone="teal" className="w-full" disabled={!reason.trim()} onClick={() => run(async () => {
        await axios.post('/admin/payments/action', { paymentId: pay.id, action: 'Free Card', customAmount: 0, remark: `[Free Card Granted]\nReason: ${reason.trim()}` });
        return { msg: 'Free card granted', section: 'Free Card' };
      })}><Gift size={17} /> Grant free card</PrimaryBtn>
    </div>
  );
}

function DiscountPanel({ pay, run }) {
  const subs = subjectsOf(pay);
  const [prices, setPrices] = useState(() => Object.fromEntries(subs.map((s) => [s.id, s.price])));
  const [reason, setReason] = useState('');
  const total = subs.reduce((t, s) => t + (parseFloat(prices[s.id]) || 0), 0);
  const system = subs.reduce((t, s) => t + s.price, 0);
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {subs.map((s) => (
          <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl bg-[var(--card)] border border-[var(--line)]">
            <div className="min-w-0 flex-1">
              <div className="text-[13.5px] font-bold text-[var(--text)] truncate">{s.name}</div>
              <div className="text-[11.5px] text-[var(--muted)]">System {lkr(s.price)}</div>
            </div>
            <div className="relative w-36 shrink-0">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-extrabold text-[var(--muted)]">LKR</span>
              <input type="number" value={prices[s.id]} onChange={(e) => setPrices({ ...prices, [s.id]: e.target.value })} className={`${inputCls} !pl-11 text-right`} />
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between rounded-2xl bg-[var(--tealSoft)] px-4 py-3">
        <span className="text-[13px] font-bold text-[var(--tealText)]">New total {system !== total && <span className="opacity-80">· saves {lkr(system - total)}</span>}</span>
        <span className="text-[20px] font-extrabold text-[var(--text)]">{lkr(total)}</span>
      </div>
      <Field label="Reason" required><textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={areaCls} placeholder="Why the discount?" /></Field>
      <PrimaryBtn tone="teal" className="w-full" disabled={!reason.trim()} onClick={() => run(async () => {
        const breakdown = subs.map((s) => `${s.code || s.name}: LKR ${prices[s.id] || 0}`).join(' | ');
        await axios.post('/admin/payments/action', { paymentId: pay.id, action: 'Discount', customAmount: total, remark: `Custom Breakdown: [${breakdown}]\nReason: ${reason.trim()}` });
        return { msg: 'Discount approved', section: 'Discount' };
      })}><Tag size={17} /> Approve with discount</PrimaryBtn>
    </div>
  );
}

function AdjustPanel({ pay, run, businesses, allCourses }) {
  const [bizId, setBizId] = useState(String(pay.businessId || ''));
  const [batches, setBatches] = useState([]);
  const [batchId, setBatchId] = useState(String(pay.batchId || ''));
  const [groupId, setGroupId] = useState(String(pay.groupId || ''));
  const [list, setList] = useState(() => subjectsOf(pay));
  const [paid, setPaid] = useState(String(pay.amount ?? ''));
  const [reason, setReason] = useState('');
  const [q, setQ] = useState('');
  const [due, setDue] = useState(nextMonthISO());
  const open = isOpenForAction(pay);

  useEffect(() => {
    if (!bizId) { setBatches([]); return; }
    axios.get(`/admin/batches/${bizId}`).then((r) => setBatches(r.data?.batches || r.data || [])).catch(() => setBatches([]));
  }, [bizId]);

  const batch = batches.find((b) => String(b.id) === String(batchId));
  const groups = batch?.groups || [];
  const group = groups.find((g) => String(g.id) === String(groupId));
  const pool = useMemo(() => {
    const base = group?.courses?.length ? group.courses : batch ? groups.flatMap((g) => g.courses || []) : allCourses;
    const s = q.trim().toLowerCase();
    return base.filter((c) => !list.some((x) => x.id === c.id) && (!s || `${c.name} ${c.code || ''}`.toLowerCase().includes(s))).slice(0, 30);
  }, [group, batch, groups, allCourses, list, q]);

  const expected = list.reduce((t, s) => t + (parseFloat(s.price) || 0), 0);
  const diff = (parseFloat(paid) || 0) - expected;
  const setPrice = (id, v) => setList(list.map((s) => (s.id === id ? { ...s, price: v } : s)));

  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-3 gap-3">
        <Field label="Business / year">
          <select value={bizId} onChange={(e) => { setBizId(e.target.value); setBatchId(''); setGroupId(''); }} className={inputCls}>
            <option value="">—</option>
            {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <Field label="Intake (batch)">
          <select value={batchId} onChange={(e) => { setBatchId(e.target.value); setGroupId(''); }} className={inputCls}>
            <option value="">—</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            {!batches.some((b) => String(b.id) === String(batchId)) && batchId && <option value={batchId}>{pay.batch}</option>}
          </select>
        </Field>
        <Field label="Payment group">
          <select value={groupId} onChange={(e) => setGroupId(e.target.value)} className={inputCls}>
            <option value="">—</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name}{Number(g.classType) === 2 ? ' · Paper' : ''}</option>)}
            {!groups.some((g) => String(g.id) === String(groupId)) && groupId && <option value={groupId}>{pay.groupName}</option>}
          </select>
        </Field>
      </div>

      <div>
        <span className="block text-[12px] font-extrabold text-[var(--muted)] mb-1.5">Subjects & prices</span>
        <div className="space-y-2">
          {list.map((s) => (
            <div key={s.id} className="flex items-center gap-2 p-2.5 pl-3.5 rounded-xl bg-[var(--card)] border border-[var(--line)]">
              <span className="min-w-0 flex-1 text-[13.5px] font-bold text-[var(--text)] truncate">{s.name}</span>
              <div className="relative w-32 shrink-0">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-extrabold text-[var(--muted)]">LKR</span>
                <input type="number" value={s.price} onChange={(e) => setPrice(s.id, e.target.value)} className={`${inputCls} !h-10 !pl-11 text-right`} />
              </div>
              <button type="button" onClick={() => setList(list.filter((x) => x.id !== s.id))} className="w-10 h-10 rounded-xl bg-[rgba(229,56,79,0.10)] text-[#E5384F] flex items-center justify-center shrink-0" title="Remove"><Minus size={16} /></button>
            </div>
          ))}
          {list.length === 0 && <div className="p-4 rounded-xl border-2 border-dashed border-[var(--line)] text-center text-[13px] text-[var(--muted)]">No subjects — add at least one.</div>}
        </div>
        <div className="mt-2 rounded-xl border border-[var(--line)] bg-[var(--card)] p-2">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={group ? `Add a subject from ${group.name}` : 'Search a subject to add'} className={`${inputCls} !h-10 !pl-9 !border-transparent`} />
          </div>
          {(q || group) && pool.length > 0 && (
            <div className="mt-1 max-h-44 overflow-y-auto">
              {pool.map((c) => (
                <button key={c.id} type="button" onClick={() => { setList([...list, { id: c.id, name: c.name, code: c.code || '', price: parseFloat(c.price || 0) }]); setQ(''); }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-[var(--card2)] text-left">
                  <Plus size={15} className="text-[var(--tealText)] shrink-0" />
                  <span className="flex-1 min-w-0 text-[13px] font-bold text-[var(--text)] truncate">{c.name}</span>
                  <span className="text-[12px] text-[var(--muted)] shrink-0">{lkr(c.price)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[var(--card2)] p-4">
          <div className="text-[12px] font-extrabold text-[var(--muted)]">New expected total</div>
          <div className="text-[22px] font-extrabold text-[var(--text)] mt-0.5">{lkr(expected)}</div>
        </div>
        <Field label="Amount the student actually paid (LKR)">
          <input type="number" value={paid} onChange={(e) => setPaid(e.target.value)} className={`${inputCls} !h-[66px] text-[20px] font-extrabold`} />
        </Field>
      </div>
      <div className={`rounded-2xl px-4 py-3 text-[13px] font-bold flex items-center gap-2 ${diff === 0 ? 'bg-[var(--okSoft)] text-[var(--ok)]' : diff > 0 ? 'bg-[var(--tealSoft)] text-[var(--tealText)]' : 'bg-[rgba(229,56,79,0.10)] text-[#E5384F]'}`}>
        <Wallet size={16} />
        {diff === 0 ? 'Paid amount matches the new total.' : diff > 0 ? `Overpaid ${lkr(diff)} — goes to the student's wallet as credit.` : `Underpaid ${lkr(-diff)} — recorded as arrears in the student's wallet.`}
      </div>
      {open && pay.type === 'Installment' && <Field label="Next installment due date"><input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={inputCls} /></Field>}
      <Field label="Reason" required><textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={areaCls} placeholder="What was wrong and what did you change?" /></Field>
      <PrimaryBtn className="w-full" disabled={!reason.trim() || list.length === 0} onClick={() => run(async () => {
        const customPrices = Object.fromEntries(list.map((s) => [s.id, parseFloat(s.price) || 0]));
        await axios.post('/admin/payments/adjust', {
          paymentId: pay.id, reason: reason.trim(), businessId: bizId || undefined, batchId: batchId || undefined, groupId: groupId || undefined,
          subjects: list.map((s) => s.id), customPrices, actualAmountPaid: paid, nextDueDate: due,
        });
        return { msg: open ? 'Adjusted & approved' : 'Payment adjusted', section: 'Adjusted' };
      })}><Scale size={17} /> {open ? 'Save & approve' : 'Save changes'}</PrimaryBtn>
    </div>
  );
}

function RejectPanel({ pay, run }) {
  const [reason, setReason] = useState('');
  return (
    <div className="space-y-4">
      <Field label="Reason (the student sees the payment as rejected)"><textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} className={areaCls} placeholder="e.g. slip not readable, wrong account" /></Field>
      <PrimaryBtn tone="danger" className="w-full" onClick={() => run(async () => {
        await axios.post('/admin/payments/action', { paymentId: pay.id, action: 'Reject', remark: reason.trim() || undefined });
        return { msg: 'Payment rejected', section: 'Rejected' };
      })}><Ban size={17} /> Reject payment</PrimaryBtn>
    </div>
  );
}

function DeliveryPanel({ pay, run }) {
  const subs = subjectsOf(pay);
  const [picked, setPicked] = useState(() => subs.map((s) => s.id));
  return (
    <div className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-2">
        {subs.map((s) => (
          <label key={s.id} className={`flex items-center gap-2.5 p-3 rounded-xl cursor-pointer border ${picked.includes(s.id) ? 'border-[var(--teal)] bg-[var(--tealSoft)]' : 'border-[var(--line)] bg-[var(--card)]'}`}>
            <input type="checkbox" checked={picked.includes(s.id)} onChange={() => setPicked((p) => (p.includes(s.id) ? p.filter((x) => x !== s.id) : [...p, s.id]))} className="w-4 h-4 accent-[#1DBDB3]" />
            <span className="text-[13px] font-bold text-[var(--text)] truncate">{s.name}</span>
          </label>
        ))}
      </div>
      <PrimaryBtn tone="teal" className="w-full" disabled={!picked.length} onClick={() => run(async () => {
        await axios.post('/admin/payments/action', { paymentId: pay.id, action: 'SendToDelivery', selectedSubjectIds: picked });
        return { msg: 'Sent to delivery', section: null };
      })}><Truck size={17} /> Send tutes to delivery</PrimaryBtn>
    </div>
  );
}

/* ------------------------------------------------------------------ payment detail */
function PaymentDetail({ pay, canAct, businesses, allCourses, onDone }) {
  const [mode, setMode] = useState(null);
  const [busy, setBusy] = useState(false);
  const [box, setBox] = useState(null);
  useEffect(() => { setMode(null); }, [pay.id]);

  const subs = subjectsOf(pay);
  const open = isOpenForAction(pay) && pay.status !== 'Upcoming';
  const mismatch = isMismatch(pay);
  const cd = pay.status === 'Post Pay' ? countdown(pay.validUntil) : null;

  const run = async (fn) => {
    setBusy(true);
    try {
      const r = await fn();
      toast.success(r?.msg || 'Done');
      if (r?.warn === 'NO_TUTES') toast('Approved, but those subjects have no tutes set in Content Hub.', { icon: '⚠️' });
      onDone(r?.section);
    } catch (e) {
      toast.error(e.response?.data?.error || 'Action failed');
    } finally { setBusy(false); }
  };

  const tiles = open ? ACTIONS : isApprovedLike(pay) ? [
    { key: 'adjust', label: 'Adjust', sub: 'Fix subjects, prices, intake', icon: Scale, tone: 'warn' },
    ...(!pay.hasDelivery ? [{ key: 'delivery', label: 'Send tutes', sub: 'To delivery department', icon: Truck, tone: 'teal' }] : []),
  ] : [];

  const panel = {
    quick: <QuickPanel pay={pay} run={run} />,
    institute: <InstitutePanel pay={pay} run={run} />,
    postpay: <PostPayPanel pay={pay} run={run} />,
    free: <FreeCardPanel pay={pay} run={run} />,
    discount: <DiscountPanel pay={pay} run={run} />,
    adjust: <AdjustPanel pay={pay} run={run} businesses={businesses} allCourses={allCourses} />,
    reject: <RejectPanel pay={pay} run={run} />,
    delivery: <DeliveryPanel pay={pay} run={run} />,
  }[mode];
  const activeTile = [...ACTIONS, ...tiles, { key: 'reject', label: 'Reject' }].find((a) => a.key === mode);

  return (
    <div className="space-y-4">
      {/* summary */}
      <div className="rounded-[24px] p-5 bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)]">
        <div className="flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <Chip tone={STATUS_TONE[sectionOf(pay)] || 'muted'}>{sectionOf(pay)}</Chip>
              <Chip>#{pay.id}</Chip>
              <Chip tone={pay.classType === 2 ? 'warn' : 'teal'}>{pay.classType === 2 ? 'Paper class' : 'Theory class'}</Chip>
              <Chip>{pay.type}{pay.type === 'Installment' ? ` · phase ${pay.installmentNo}/${Math.max(pay.installmentNo, pay.totalPhases || 1)}` : ''}</Chip>
              {pay.isUpgrade && <Chip tone="navy">Upgrade</Chip>}
              {pay.aiVerified && <Chip tone="ok"><ShieldCheck size={12} /> AI verified</Chip>}
            </div>
            <div className="mt-2.5 text-[15px] font-extrabold text-[var(--text)]">{pay.business} · {pay.batch}</div>
            <div className="text-[12.5px] text-[var(--muted)]">{pay.groupName} · submitted {fmtDateTime(pay.createdAt || pay.date)}{pay.status === 'Pending' && pay.createdAt ? ` · waiting ${waitingFor(pay.createdAt)}` : ''}</div>
            {pay.actionedByName && pay.status !== 'Pending' && <div className="text-[12px] text-[var(--muted)] mt-0.5">Last action by <b className="text-[var(--text)]">{pay.actionedByName}</b></div>}
          </div>
          <div className="text-right">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)]">{isOnline(pay) ? 'Online' : pay.method || 'Slip'}</div>
            <div className="text-[28px] font-extrabold tracking-[-0.02em] text-[var(--text)] leading-tight">{lkr(pay.amount)}</div>
            {pay.type !== 'Installment' && (mismatch
              ? <Chip tone="danger"><AlertTriangle size={12} /> Expected {lkr(pay.systemTotal)}</Chip>
              : <Chip tone="ok"><CheckCircle2 size={12} /> Matches expected</Chip>)}
          </div>
        </div>
        {cd && (
          <div className="mt-4 rounded-2xl bg-[var(--orangeSoft)] p-3.5">
            <div className="flex items-center justify-between text-[13px] font-extrabold text-[var(--orangeText)]"><span className="flex items-center gap-1.5"><Timer size={15} /> Post Pay</span><span>{cd.label}</span></div>
            <div className="mt-2 h-2 rounded-full bg-[var(--card)] overflow-hidden"><div className="h-full rounded-full bg-[var(--orange)]" style={{ width: `${cd.pct}%` }} /></div>
          </div>
        )}
      </div>

      {/* slips + breakdown */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-[24px] p-5 bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)]">
          <div className="text-[13px] font-extrabold text-[var(--text)] mb-3">Slips & documents</div>
          {pay.slips?.length ? (
            <div className="grid grid-cols-3 gap-2">
              {pay.slips.map((f, i) => (
                <button key={f} type="button" onClick={() => setBox(i)} className="aspect-[3/4] rounded-xl overflow-hidden bg-[var(--card2)] flex items-center justify-center hover:ring-4 hover:ring-[var(--orangeSoft)] transition">
                  {/\.pdf$/i.test(f) ? <span className="flex flex-col items-center text-[var(--muted)] text-[11px] font-extrabold"><FileText size={26} className="text-[#E5384F]" />PDF</span>
                    : <img src={slipUrl(f)} alt="" loading="lazy" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.opacity = '0.2'; }} />}
                </button>
              ))}
            </div>
          ) : <div className="h-28 rounded-xl border-2 border-dashed border-[var(--line)] flex items-center justify-center text-[13px] text-[var(--muted)]">{isOnline(pay) ? 'Online payment — no slip' : 'No slip attached'}</div>}
          {cleanRemark(pay.remark) && (
            <div className="mt-4">
              <div className="text-[12px] font-extrabold text-[var(--muted)] mb-1">Notes & history</div>
              <div className="max-h-40 overflow-y-auto rounded-xl bg-[var(--card2)] p-3 text-[12.5px] text-[var(--text)] whitespace-pre-wrap leading-relaxed">{cleanRemark(pay.remark)}</div>
            </div>
          )}
        </div>

        <div className="rounded-[24px] p-5 bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)]">
          <div className="text-[13px] font-extrabold text-[var(--text)] mb-3">Subjects</div>
          <div className="space-y-1.5">
            {subs.map((s) => (
              <div key={s.id} className="flex items-center gap-2 text-[13px]">
                <span className={`w-1.5 h-6 rounded-full ${s.courseType === 2 ? 'bg-[var(--orange)]' : 'bg-[var(--teal)]'}`} />
                <span className="flex-1 min-w-0 truncate font-bold text-[var(--text)]">{s.name}</span>
                <span className="font-extrabold text-[var(--text)]">{lkr(s.price)}</span>
              </div>
            ))}
            {subs.length === 0 && <div className="text-[13px] text-[var(--muted)]">No subjects recognised.</div>}
          </div>
          <div className="mt-3 pt-3 border-t border-[var(--line)] space-y-1.5 text-[13px]">
            <div className="flex justify-between text-[var(--muted)]"><span>Subjects total</span><span className="font-bold text-[var(--text)]">{lkr(pay.baseTotal)}</span></div>
            {Number(pay.walletBalance) !== 0 && (
              <div className="flex justify-between text-[var(--muted)]"><span>Wallet {Number(pay.walletBalance) > 0 ? 'credit' : 'arrears'}</span><span className={`font-bold ${Number(pay.walletBalance) > 0 ? 'text-[var(--ok)]' : 'text-[#E5384F]'}`}>{Number(pay.walletBalance) > 0 ? '−' : '+'} {lkr(Math.abs(pay.walletBalance))}</span></div>
            )}
            <div className="flex justify-between items-center rounded-xl bg-[var(--card2)] px-3 py-2 mt-1"><span className="font-extrabold text-[var(--text)]">Expected</span><span className="text-[17px] font-extrabold text-[var(--text)]">{lkr(pay.systemTotal)}</span></div>
            {(Number(pay.excessAmount) > 0 || Number(pay.arrearsAmount) > 0) && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {Number(pay.excessAmount) > 0 && <Chip tone="teal">Overpaid +{lkr(pay.excessAmount)}</Chip>}
                {Number(pay.arrearsAmount) > 0 && <Chip tone="danger">Short −{lkr(pay.arrearsAmount)}</Chip>}
              </div>
            )}
            {pay.hasDelivery && <div className="pt-1"><Chip tone="ok"><Truck size={12} /> Tutes sent to delivery</Chip></div>}
          </div>
        </div>
      </div>

      {/* actions */}
      {canAct && tiles.length > 0 && (
        <div className="rounded-[24px] p-5 bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)]">
          {!mode ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <div className="text-[13px] font-extrabold text-[var(--text)]">What do you want to do?</div>
                {open && (
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setMode('reject')} className="h-9 px-3 rounded-xl bg-[rgba(229,56,79,0.10)] text-[#E5384F] text-[12.5px] font-extrabold flex items-center gap-1.5"><Ban size={14} /> Reject</button>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
                {tiles.map((a) => (
                  <button key={a.key} type="button" onClick={() => setMode(a.key)}
                    className="group text-left p-4 rounded-2xl bg-[var(--card2)] border border-transparent hover:border-[#F26B25]/40 hover:bg-[var(--card)] hover:shadow-[0_8px_20px_-6px_rgba(242,107,37,0.2)] transition min-h-[104px] flex flex-col">
                    <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${toneClass[a.tone]}`}><a.icon size={19} /></span>
                    <span className="mt-auto pt-2 text-[14px] font-extrabold text-[var(--text)]">{a.label}</span>
                    <span className="text-[11.5px] text-[var(--muted)] leading-snug">{a.sub}</span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-4">
                <button type="button" onClick={() => setMode(null)} className="w-9 h-9 rounded-xl bg-[var(--card2)] text-[var(--text)] flex items-center justify-center" aria-label="Back"><ChevronLeft size={18} /></button>
                <div className="text-[16px] font-extrabold text-[var(--text)]">{activeTile?.label}</div>
                {busy && <Loader2 size={16} className="animate-spin text-[var(--muted)]" />}
              </div>
              <div className={busy ? 'pointer-events-none opacity-70' : ''}>{panel}</div>
            </>
          )}
        </div>
      )}

      {canAct && pay.status !== 'Trash' && (
        <div className="flex justify-end">
          <button type="button" onClick={() => { if (window.confirm(`Move payment #${pay.id} to trash?`)) run(async () => { await axios.post('/admin/payments/action', { paymentId: pay.id, action: 'Trash' }); return { msg: 'Moved to trash', section: null }; }); }}
            className="h-9 px-3 rounded-xl text-[12.5px] font-bold text-[var(--muted)] hover:text-[#E5384F] flex items-center gap-1.5"><Trash2 size={14} /> Move to trash</button>
        </div>
      )}

      {box !== null && pay.slips?.length > 0 && <Lightbox files={pay.slips} index={box} onIndex={setBox} onClose={() => setBox(null)} title={`Payment #${pay.id}`} />}
    </div>
  );
}

/* ------------------------------------------------------------------ drawer */
export default function ReviewDrawer({ student, section, allPayments, canAct, businesses, allCourses, onClose, onChanged, onGhostLogin }) {
  const own = useMemo(() => allPayments.filter((p) => p.studentId === student.studentId).sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date)), [allPayments, student.studentId]);
  const inSection = own.filter((p) => sectionOf(p) === section).sort((a, b) => new Date(a.createdAt || a.date) - new Date(b.createdAt || b.date));
  const others = own.filter((p) => sectionOf(p) !== section);
  const [selId, setSelId] = useState(inSection[0]?.id || own[0]?.id);
  const sel = own.find((p) => p.id === selId) || inSection[0] || own[0];

  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape' && !document.querySelector('[data-lightbox]')) onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);

  const done = (nextSection) => {
    // stay on the student if they still have something in this section
    onChanged(nextSection);
  };

  const MiniCard = ({ p }) => (
    <button type="button" onClick={() => setSelId(p.id)}
      className={`w-full text-left p-3.5 rounded-2xl border transition-all ${sel?.id === p.id ? 'bg-[var(--card)] border-[#F26B25] shadow-[0_4px_16px_-4px_rgba(242,107,37,0.35)]' : 'bg-[var(--card)] border-[var(--line)] hover:border-[#F26B25]/40 opacity-90 hover:opacity-100'}`}>
      <div className="flex items-center justify-between gap-2">
        <Chip tone={STATUS_TONE[sectionOf(p)] || 'muted'}>{sectionOf(p)}</Chip>
        <span className="text-[15px] font-extrabold text-[var(--text)]">{lkr(p.amount)}</span>
      </div>
      <div className="mt-1.5 text-[12.5px] font-bold text-[var(--text)] truncate">{p.batch} · {p.groupName}</div>
      <div className="text-[11.5px] text-[var(--muted)] flex items-center gap-1"><Clock3 size={11} /> {fmtDateTime(p.createdAt || p.date)} · #{p.id}</div>
    </button>
  );

  return createPortal(
    <div className="pr-root dark-preserve fixed inset-0 z-[99990] flex justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="relative h-full w-full max-w-[1120px] bg-[var(--bg)] shadow-2xl flex flex-col animate-[slideIn_.22s_ease]" style={{ fontFamily: 'inherit' }}>
        <style>{'@keyframes slideIn{from{transform:translateX(40px);opacity:0}to{transform:none;opacity:1}}'}</style>
        {/* header */}
        <header className="flex items-center gap-4 px-5 sm:px-7 py-4 border-b border-[var(--line)] bg-[var(--card)]">
          <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#F26B25] to-[#D9521A] text-white shadow-md shadow-orange-500/25 flex items-center justify-center text-[15px] font-black shrink-0">{initials(student.studentName)}</span>
          <div className="min-w-0 flex-1">
            <div className="text-[18px] font-extrabold text-[var(--text)] truncate">{student.studentName}</div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-[var(--muted)] font-semibold">
              <span>{student.studentNo}</span>
              {student.phone && student.phone !== 'N/A' && (
                <button type="button" onClick={() => { navigator.clipboard?.writeText(student.phone); toast.success('Phone copied'); }} className="flex items-center gap-1 hover:text-[var(--text)]"><Copy size={12} /> {student.phone}</button>
              )}
              <span>{own.length} payment{own.length === 1 ? '' : 's'}</span>
            </div>
          </div>
          {canAct && onGhostLogin && (
            <button type="button" onClick={() => onGhostLogin(student)} className="hidden sm:flex h-10 px-3.5 rounded-xl bg-[var(--card2)] text-[var(--text)] text-[13px] font-bold items-center gap-1.5 hover:brightness-95"><LogIn size={15} /> View as student</button>
          )}
          <button type="button" onClick={onClose} className="w-10 h-10 rounded-xl bg-[var(--card2)] text-[var(--text)] flex items-center justify-center" aria-label="Close"><X size={19} /></button>
        </header>

        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          {/* left: this student's payments */}
          <div className="lg:w-[300px] shrink-0 border-b lg:border-b-0 lg:border-r border-[var(--line)] p-4 overflow-y-auto max-h-[38vh] lg:max-h-none space-y-4">
            {inSection.length > 0 && (
              <div>
                <div className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[var(--orangeText)] mb-2">In {section} · {inSection.length}</div>
                <div className="space-y-2">{inSection.map((p) => <MiniCard key={p.id} p={p} />)}</div>
              </div>
            )}
            {others.length > 0 && (
              <div>
                <div className="text-[11.5px] font-extrabold uppercase tracking-[0.08em] text-[var(--muted)] mb-2">Other payments · {others.length}</div>
                <div className="space-y-2">{others.map((p) => <MiniCard key={p.id} p={p} />)}</div>
              </div>
            )}
          </div>
          {/* right: detail + actions */}
          <div className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6">
            {sel ? <PaymentDetail key={sel.id} pay={sel} canAct={canAct} businesses={businesses} allCourses={allCourses} onDone={done} /> : <div className="text-[var(--muted)]">No payment selected.</div>}
          </div>
        </div>
      </aside>
    </div>,
    document.body,
  );
}
