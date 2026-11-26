import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import axios from '../../api/axios';
import toast from 'react-hot-toast';
import { FaRandom, FaTimes, FaUndo } from 'react-icons/fa';

/**
 * Auto-assign rules (managers only).
 * Each coordinator gets a SHARE (weight). New Free Seminar inquiries are given to the
 * active coordinator with the lowest  assigned ÷ share  ratio, so
 *   A = 3, B = 1  →  A receives 3 of every 4 new inquiries.
 * Rules are stored in AutoAssignQuota (quotaAmount = share).
 */
export default function AutoAssignRulesModal({ coordinators = [], onClose, onSaved }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetCounters, setResetCounters] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await axios.get('/coordinator-crm/leads/auto-assign-quotas');
        const quotas = Array.isArray(res.data) ? res.data : [];
        if (!alive) return;
        setRows(coordinators.map(c => {
          const q = quotas.find(x => String(x.staffId) === String(c.id));
          return {
            staffId: c.id,
            name: `${c.firstName} ${c.lastName || ''}`.trim(),
            role: c.role,
            quotaAmount: q ? q.quotaAmount : 0,
            isActive: q ? q.isActive : false,
            assigned: q ? q.assigned : 0,
          };
        }));
      } catch (e) {
        toast.error('Could not load rules');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [coordinators]);

  const totalWeight = useMemo(() => rows.filter(r => r.isActive && r.quotaAmount > 0).reduce((s, r) => s + Number(r.quotaAmount || 0), 0), [rows]);

  const update = (staffId, patch) => setRows(prev => prev.map(r => (r.staffId === staffId ? { ...r, ...patch } : r)));

  const save = async () => {
    setSaving(true);
    try {
      await axios.post('/coordinator-crm/leads/assign', {
        type: 'auto',
        resetCounters,
        autoAssignConfig: rows.map(r => ({ staffId: r.staffId, quotaAmount: Number(r.quotaAmount) || 0, isActive: r.isActive && Number(r.quotaAmount) > 0 })),
      });
      toast.success('Auto-assign rules saved');
      onSaved?.();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Failed to save rules');
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div 
      className="modal-backdrop dark-preserve fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4" 
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.70)', backdropFilter: 'blur(5px)', WebkitBackdropFilter: 'blur(5px)' }}
      onClick={onClose}
    >
      <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full max-h-[85vh] flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="p-5 pb-3 flex items-start justify-between gap-3 border-b border-slate-100 dark:border-white/5">
          <div>
            <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2"><FaRandom className="text-violet-500" /> Auto-assign rules</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              New WhatsApp inquiries are shared between the switched-on coordinators by their <b>share</b>.
              Example: Nimal&nbsp;3, Kasun&nbsp;1 → Nimal gets 3 of every 4 new leads.
            </p>
          </div>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-600"><FaTimes /></button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-3">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400 animate-pulse">Loading…</div>
          ) : rows.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">No coordinators found for this business</div>
          ) : rows.map(r => {
            const pct = r.isActive && totalWeight > 0 ? Math.round((Number(r.quotaAmount) / totalWeight) * 100) : 0;
            return (
              <div key={r.staffId} className={`p-3 rounded-2xl mb-2 border flex items-center gap-3 ${r.isActive ? 'border-violet-200 dark:border-violet-500/30 bg-violet-50/50 dark:bg-violet-500/5' : 'border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-slate-800/40'}`}>
                <button type="button" onClick={() => update(r.staffId, { isActive: !r.isActive, quotaAmount: !r.isActive && !r.quotaAmount ? 1 : r.quotaAmount })}
                  className={`w-10 h-6 rounded-full relative transition-colors shrink-0 ${r.isActive ? 'bg-violet-600' : 'bg-slate-300 dark:bg-slate-700'}`} title={r.isActive ? 'On' : 'Off'}>
                  <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all ${r.isActive ? 'left-[18px]' : 'left-0.5'}`} />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-800 dark:text-white truncate">{r.name}</div>
                  <div className="text-[10.5px] text-slate-500">{r.assigned} auto-assigned so far</div>
                  {r.isActive && (
                    <div className="h-1.5 mt-1.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div className="h-full bg-violet-500 rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-0.5 shrink-0">
                  <label className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Share</label>
                  <input type="number" min={0} max={100} value={r.quotaAmount}
                    onChange={(e) => update(r.staffId, { quotaAmount: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                    className="w-16 text-center text-sm font-bold rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-800 text-slate-800 dark:text-white py-1 outline-none focus:border-violet-500" />
                  <span className="text-[10px] font-bold text-violet-600 dark:text-violet-300">{pct}%</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-slate-100 dark:border-white/5 flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input type="checkbox" checked={resetCounters} onChange={(e) => setResetCounters(e.target.checked)} className="accent-violet-600" />
            <FaUndo size={10} /> Restart the count from zero
          </label>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5">Cancel</button>
            <button type="button" onClick={save} disabled={saving || loading} className="px-4 py-2 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-50">
              {saving ? 'Saving…' : 'Save rules'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
