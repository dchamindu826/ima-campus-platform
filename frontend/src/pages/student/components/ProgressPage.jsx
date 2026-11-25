import React, { useEffect, useMemo, useState } from 'react';
import axios from '../../../api/axios';
import { CalendarCheck2, Trophy, ListChecks, FileText, CreditCard, CheckCircle2, XCircle, Medal, TrendingUp } from 'lucide-react';
import { PageHead, Card, CardTitle, Pill, Empty, Skeleton, Bar } from './sunrise/ui';

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '');
const me = () => { try { return JSON.parse(localStorage.getItem('user') || '{}')?.id; } catch { return null; } };

function BigNumber({ label, value, suffix, tone }) {
  const bg = { orange: 'var(--sr-orange-soft)', teal: 'var(--sr-teal-soft)', navy: 'var(--sr-navy-soft)' }[tone];
  const ink = { orange: 'var(--sr-orange-ink)', teal: 'var(--sr-teal-ink)', navy: 'var(--sr-navy-ink)' }[tone];
  return (
    <div className="rounded-[24px] p-5 flex flex-col gap-1 min-h-[120px]" style={{ background: bg, color: ink }}>
      <span className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] opacity-80">{label}</span>
      <span className="mt-auto text-[34px] font-extrabold tracking-[-0.03em] leading-none">{value ?? '–'}{value != null && suffix}</span>
    </div>
  );
}

/** Simple column chart of paper percentages, oldest → newest. */
function MarksChart({ items }) {
  const data = [...items].filter((p) => p.percent !== null).reverse().slice(-12);
  if (data.length === 0) return null;
  return (
    <div className="flex items-end gap-2 h-[170px] pt-4" role="img" aria-label="Paper marks over time">
      {data.map((p) => (
        <div key={p.id} className="flex-1 min-w-0 h-full flex flex-col items-center justify-end gap-1.5 group" title={`${p.title}: ${p.percent}%`}>
          <span className="text-[11px] font-extrabold text-[var(--sr-text)] opacity-0 group-hover:opacity-100 transition-opacity">{Math.round(p.percent)}%</span>
          <div className="w-full max-w-[38px] rounded-t-xl rounded-b-md transition-all duration-700"
            style={{ height: `${Math.max(6, p.percent)}%`, background: p.passed === false ? 'var(--sr-orange-soft)' : 'linear-gradient(180deg, #F26B25, #FF9A5C)' }} />
          <span className="text-[10.5px] font-bold text-[var(--sr-muted)] truncate w-full text-center">{fmtDate(p.submittedAt)}</span>
        </div>
      ))}
    </div>
  );
}

export default function ProgressPage({ setActiveTab }) {
  const [data, setData] = useState(null);
  const [papers, setPapers] = useState(null);
  const [tab, setTab] = useState('marks');

  useEffect(() => {
    axios.get('/student/progress').then((r) => setData(r.data)).catch(() => setData({}));
    axios.get('/papers/student/progress').then((r) => setPapers(r.data)).catch(() => setPapers({}));
  }, []);

  const att = data?.attendance;
  const paperItems = data?.papers?.items || [];
  const tasks = data?.tasks || [];
  const board = papers?.latestLeaderboard;
  const myId = me();
  const myRank = useMemo(() => board?.ranks?.find((r) => String(r.studentId) === String(myId)), [board, myId]);
  const rankById = useMemo(() => new Map((papers?.recentTests || []).map((t) => [t.paperId, t])), [papers]);

  if (!data) {
    return (
      <div className="sr-page dark-preserve space-y-5">
        <Skeleton className="h-20 w-72" />
        <div className="grid gap-5 md:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-32" />)}</div>
        <Skeleton className="h-80" />
      </div>
    );
  }

  return (
    <div className="sr-page dark-preserve space-y-5">
      <PageHead eyebrow="How am I doing?" title="My progress" subtitle="Your live-class attendance, paper marks and what's left to do — all in one place." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <BigNumber label="Attendance" value={att?.rate} suffix="%" tone="teal" />
        <BigNumber label="Classes joined" value={att ? `${att.attended}/${att.held}` : null} suffix="" tone="navy" />
        <BigNumber label="Paper average" value={data?.papers?.average} suffix="%" tone="orange" />
        <BigNumber label="Best mark" value={data?.papers?.best} suffix="%" tone="navy" />
      </div>

      <div className="flex gap-2 p-1.5 rounded-2xl bg-[var(--sr-card)] w-fit shadow-[var(--sr-shadow)]">
        {[['marks', 'Paper marks', Trophy], ['attendance', 'Attendance', CalendarCheck2], ['tasks', `Tasks${tasks.length ? ` (${tasks.length})` : ''}`, ListChecks]].map(([k, label, Icon]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`h-10 px-4 rounded-xl text-[13.5px] font-extrabold flex items-center gap-2 transition-colors cursor-pointer ${tab === k ? 'bg-[var(--sr-orange)] text-white' : 'text-[var(--sr-muted)] hover:text-[var(--sr-text)]'}`}>
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>

      {tab === 'marks' && (
        <div className="grid gap-5 xl:grid-cols-12 items-start">
          <Card className="xl:col-span-8">
            <CardTitle icon={TrendingUp} title="Marks over time" tone="orange" />
            {paperItems.length === 0 ? (
              <Empty icon={FileText} title="No papers yet" text="Your marks will show here after you sit your first paper." action={<button type="button" onClick={() => setActiveTab('mycourses')} className="mt-1 text-[13.5px] font-extrabold text-[var(--sr-orange)] cursor-pointer">Go to classroom →</button>} />
            ) : (
              <>
                <MarksChart items={paperItems} />
                <div className="mt-5 divide-y divide-[var(--sr-line)]">
                  {paperItems.map((p) => {
                    const r = rankById.get(p.paperId);
                    return (
                      <div key={p.id} className="py-3 flex items-center gap-3">
                        <span className="w-10 h-10 rounded-xl bg-[var(--sr-card-2)] text-[var(--sr-muted)] flex items-center justify-center shrink-0"><FileText size={17} /></span>
                        <div className="min-w-0 flex-1">
                          <div className="text-[14px] font-bold text-[var(--sr-text)] truncate">{p.title}</div>
                          <div className="text-[12px] text-[var(--sr-muted)]">{[p.category, fmtDate(p.submittedAt), r?.rank ? `Rank ${r.rank}${r.totalParticipants ? ` of ${r.totalParticipants}` : ''}` : null].filter(Boolean).join(' · ')}</div>
                        </div>
                        {p.percent === null ? (
                          <Pill tone="ghost">{p.status === 'PENDING_EVALUATION' ? 'Being marked' : 'Pending'}</Pill>
                        ) : (
                          <div className="text-right">
                            <div className="text-[16px] font-extrabold text-[var(--sr-text)]">{p.score}<span className="text-[12px] text-[var(--sr-muted)]">/{p.totalMarks}</span></div>
                            <Pill tone={p.passed ? 'teal' : 'orange'}>{p.percent}%</Pill>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </Card>

          <Card className="xl:col-span-4">
            <CardTitle icon={Medal} title="Leaderboard" tone="teal" />
            {!board?.ranks?.length ? (
              <p className="m-0 text-[13.5px] text-[var(--sr-muted)]">The leaderboard for your latest paper appears here.</p>
            ) : (
              <>
                <div className="text-[13px] font-bold text-[var(--sr-muted)] -mt-2 mb-3 truncate">{board.testTitle}</div>
                {myRank && (
                  <div className="dark-preserve mb-3 rounded-2xl p-4 text-white flex items-center gap-3" style={{ background: 'linear-gradient(135deg,#F26B25,#D9521A)' }}>
                    <span className="text-[28px] font-extrabold leading-none">#{myRank.rank}</span>
                    <span className="text-[13px] font-bold leading-tight">Your rank<br /><span className="opacity-80">{myRank.score}/{board.totalMarks}</span></span>
                  </div>
                )}
                <ol className="m-0 p-0 list-none space-y-1.5">
                  {board.ranks.slice(0, 10).map((r) => {
                    const mine = String(r.studentId) === String(myId);
                    return (
                      <li key={`${r.rank}-${r.studentId}`} className={`flex items-center gap-3 p-2.5 rounded-2xl ${mine ? 'bg-[var(--sr-orange-soft)]' : 'bg-[var(--sr-card-2)]'}`}>
                        <span className={`w-8 h-8 rounded-xl flex items-center justify-center text-[12.5px] font-extrabold shrink-0 ${r.rank === 1 ? 'bg-[#F26B25] text-white' : r.rank <= 3 ? 'bg-[#1DBDB3] text-[#0B1226]' : 'bg-[var(--sr-card)] text-[var(--sr-muted)]'}`}>{r.rank}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-bold text-[var(--sr-text)] truncate">{mine ? 'You' : r.name}</span>
                          <span className="block text-[11.5px] text-[var(--sr-muted)] truncate">{r.city}</span>
                        </span>
                        <span className="text-[13.5px] font-extrabold text-[var(--sr-text)]">{r.score}</span>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </Card>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="grid gap-5 xl:grid-cols-12 items-start">
          <Card className="xl:col-span-5">
            <CardTitle icon={CalendarCheck2} title="By subject" tone="teal" />
            {!att?.bySubject?.length ? (
              <p className="m-0 text-[13.5px] text-[var(--sr-muted)]">No live classes in the last 60 days.</p>
            ) : (
              <div className="space-y-4">
                {att.bySubject.map((s) => {
                  const pct = s.held ? Math.round((s.attended / s.held) * 100) : 0;
                  return (
                    <div key={s.subject}>
                      <div className="flex justify-between text-[13.5px] font-bold mb-1.5">
                        <span className="text-[var(--sr-text)] truncate pr-3">{s.subject}</span>
                        <span className="text-[var(--sr-muted)] shrink-0">{s.attended}/{s.held} · {pct}%</span>
                      </div>
                      <Bar value={pct} tone={pct >= 75 ? 'teal' : 'orange'} />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
          <Card className="xl:col-span-7">
            <CardTitle icon={CalendarCheck2} title="Recent live classes" tone="navy" />
            {!att?.recent?.length ? (
              <Empty icon={CalendarCheck2} title="No classes yet" text="When you join a live class from the sidebar, it's counted here automatically." />
            ) : (
              <ul className="m-0 p-0 list-none space-y-2">
                {att.recent.map((c) => (
                  <li key={`${c.sourceType}-${c.sourceId}`} className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--sr-card-2)]">
                    {c.attended ? <CheckCircle2 size={22} className="text-[var(--sr-teal)] shrink-0" /> : <XCircle size={22} className="text-[var(--sr-orange)] shrink-0 opacity-70" />}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13.5px] font-bold text-[var(--sr-text)] truncate">{c.title}</span>
                      <span className="block text-[12px] text-[var(--sr-muted)] truncate">{[c.subject, c.start ? new Date(c.start).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : null].filter(Boolean).join(' · ')}</span>
                    </span>
                    <Pill tone={c.attended ? 'teal' : 'ghost'}>{c.attended ? 'Present' : 'Missed'}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      {tab === 'tasks' && (
        <Card>
          <CardTitle icon={ListChecks} title="Things to do" tone="orange" />
          {tasks.length === 0 ? (
            <Empty icon={CheckCircle2} title="All caught up" text="No open papers or payments right now." />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {tasks.map((t) => (
                <button key={t.id} type="button" onClick={() => setActiveTab(t.type === 'PAYMENT' ? 'history' : 'mycourses')} className="text-left flex items-center gap-3.5 p-4 rounded-[22px] bg-[var(--sr-card-2)] hover:brightness-95 dark:hover:brightness-125 cursor-pointer">
                  <span className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${t.type === 'PAYMENT' ? 'bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)]' : 'bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)]'}`}>
                    {t.type === 'PAYMENT' ? <CreditCard size={20} /> : <FileText size={20} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[14.5px] font-bold text-[var(--sr-text)] truncate">{t.title}</span>
                    <span className="block text-[12.5px] text-[var(--sr-muted)]">{[t.type === 'PAYMENT' ? 'Payment' : 'Paper', t.meta, t.due ? `due ${fmtDate(t.due)}` : null].filter(Boolean).join(' · ')}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
