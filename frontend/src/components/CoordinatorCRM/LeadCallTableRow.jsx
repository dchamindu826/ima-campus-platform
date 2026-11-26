import React, { useState, useEffect } from 'react';
import { MessageCircle, Phone, Info, Check } from 'lucide-react';
import { FaPhoneAlt, FaWhatsapp } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { useCall } from '../../contexts/CallContext';

export default function LeadCallTableRow({
  lead,
  activeRound,
  index,
  onSave,
  onOpenChat,
  onInitiateCall,
  isReadOnly = false
}) {
  const { startOutboundCall } = useCall();
  const [callMethod, setCallMethod] = useState(lead.callMethod || 'Direct Call');
  const [attempts, setAttempts] = useState(lead.callAttempt || lead.coordinationRound || 1);
  const [remarks, setRemarks] = useState(lead.feedback || '');

  const initialOutcome = ['ANSWERED', 'REJECT', 'NO_ANSWER'].includes(lead.callStatus?.toUpperCase())
    ? lead.callStatus.toUpperCase()
    : 'PENDING';
  const [callOutcome, setCallOutcome] = useState(initialOutcome);

  useEffect(() => {
    setCallMethod(lead.callMethod || 'Direct Call');
    setAttempts(lead.callAttempt || lead.coordinationRound || 1);
    setRemarks(lead.feedback || '');
    const outcome = ['ANSWERED', 'REJECT', 'NO_ANSWER'].includes(lead.callStatus?.toUpperCase())
      ? lead.callStatus.toUpperCase()
      : 'PENDING';
    setCallOutcome(outcome);
  }, [lead.id, activeRound, lead.callStatus, lead.feedback, lead.callMethod, lead.callAttempt]);

  const isEnrolled = Boolean(
    lead.enrollmentStatus &&
    (lead.enrollmentStatus === 'ENROLLED' ||
      lead.enrollmentStatus === 'PAID' ||
      lead.enrollmentStatus.startsWith('ENROLLED_') ||
      lead.studentId ||
      lead.isEnrolled)
  );

  const cleanPhone = lead.phone ? lead.phone.split('_')[0] : '';

  const handleSave = () => {
    if (callOutcome === 'PENDING' && !remarks.trim()) {
      toast.error('Please select an outcome or enter remarks before saving.');
      return;
    }
    onSave(lead.id, activeRound, {
      callMethod,
      attempts,
      feedback: remarks,
      callOutcome: callOutcome !== 'PENDING' ? callOutcome : (lead.callStatus || 'PENDING')
    });
  };

  return (
    <tr className="border-b border-slate-200 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
      {/* Index */}
      <td className="px-3 py-3 text-xs font-black text-slate-400 text-center whitespace-nowrap">
        {index + 1}
      </td>

      {/* Student / Lead Info */}
      <td className="px-3 py-3">
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-black text-xs text-slate-900 dark:text-white tracking-wide">
              {cleanPhone}
            </span>
            {isEnrolled && (
              <span
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
                title={`Enrolled: ${lead.enrollmentStatus || 'Student'}`}
              >
                <Info size={10} className="shrink-0" />
                Enrolled
              </span>
            )}
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate max-w-[160px]">
            {lead.name ? `~ ${lead.name}` : 'Unknown'}
          </span>
        </div>
      </td>

      {/* Call Method */}
      <td className="px-2 py-3 whitespace-nowrap">
        <select
          disabled={isReadOnly}
          value={callMethod}
          onChange={(e) => setCallMethod(e.target.value)}
          className="bg-slate-100 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none"
        >
          <option value="Direct Call">Direct Call</option>
          <option value="WhatsApp">WhatsApp</option>
          <option value="3CX">3CX</option>
        </select>
      </td>

      {/* Outcome */}
      <td className="px-2 py-3 whitespace-nowrap">
        <select
          disabled={isReadOnly}
          value={callOutcome}
          onChange={(e) => setCallOutcome(e.target.value)}
          className={`border rounded-lg px-2.5 py-1 text-xs font-bold outline-none transition-colors ${
            callOutcome === 'PENDING'
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
              : callOutcome === 'ANSWERED'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : callOutcome === 'NO_ANSWER'
              ? 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          }`}
        >
          <option value="PENDING">⌛ Pending</option>
          <option value="ANSWERED">✅ Answer</option>
          <option value="NO_ANSWER">🔇 No Answer</option>
          <option value="REJECT">❌ Reject</option>
        </select>
      </td>

      {/* Attempts */}
      <td className="px-2 py-3 whitespace-nowrap text-center">
        <select
          disabled={isReadOnly}
          value={attempts}
          onChange={(e) => setAttempts(Number(e.target.value))}
          className="bg-slate-100 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-xs font-bold text-slate-800 dark:text-slate-200 text-center outline-none"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>
              Att {n}
            </option>
          ))}
        </select>
      </td>

      {/* Remarks */}
      <td className="px-2 py-3 min-w-[200px]">
        <input
          type="text"
          disabled={isReadOnly}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="Notes / feedback..."
          className="w-full bg-slate-100 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
        />
      </td>

      {/* Actions */}
      <td className="px-3 py-3 whitespace-nowrap text-right">
        <div className="flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => onOpenChat && onOpenChat(lead)}
            title="Open Chat"
            className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10 border border-blue-200 dark:border-blue-500/20"
          >
            <MessageCircle size={13} />
          </button>

          {lead.waCallPermissionStatus === 'ALLOWED' && (
            <button
              type="button"
              onClick={() => {
                if (startOutboundCall) {
                  startOutboundCall({
                    lead,
                    businessId: lead.batch?.businessId,
                    campaignType: lead.campaignType || 'FREE_SEMINAR'
                  });
                } else if (typeof onInitiateCall === 'function') {
                  onInitiateCall(lead);
                }
              }}
              title="WhatsApp Call"
              className="p-1.5 rounded-lg text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30"
            >
              <FaWhatsapp size={13} />
            </button>
          )}

          {!isReadOnly && (
            <button
              type="button"
              onClick={handleSave}
              title="Save changes"
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1 shadow-xs transition-colors"
            >
              <Check size={12} /> Save
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
