import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { 
  FaTimes, FaUsers, FaSortAmountDown, FaSortAmountUp, 
  FaCheckSquare, FaRandom, FaLayerGroup, FaSearch, FaFilter, FaCheck, FaExternalLinkAlt 
} from 'react-icons/fa';
import axios from '../../api/axios';
import toast from 'react-hot-toast';

export default function BulkAssignModal({
  isOpen,
  onClose,
  coordinators = [],
  batches = [],
  selectedBusiness,
  selectedBatch,
  campaignType = 'FREE_SEMINAR',
  leads = [],
  checkedLeadIds = [],
  onUpdateCheckedLeadIds,
  onOpenSidebarSelectMode,
  onSuccess
}) {
  const [activeTab, setActiveTab] = useState(checkedLeadIds.length > 0 ? 'SELECTED' : 'ORDER');
  const [sortOrder, setSortOrder] = useState('newest'); // 'newest' | 'oldest'
  const [leadCount, setLeadCount] = useState(50);
  const [targetStaffId, setTargetStaffId] = useState('');
  const [targetBatchId, setTargetBatchId] = useState(selectedBatch || '');
  const [inquiryType, setInquiryType] = useState('NORMAL');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Direct selection states for Tab 2
  const [selectedLeadIds, setSelectedLeadIds] = useState(checkedLeadIds || []);
  const [modalLeads, setModalLeads] = useState(leads || []);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('ALL'); // 'ALL' | 'UNASSIGNED' | 'SELECTED'

  const isAfterSeminar = campaignType === 'AFTER_SEMINAR';
  const apiBase = isAfterSeminar ? '/after-seminar-crm/leads' : '/coordinator-crm/leads';

  // Sync external checked lead IDs
  useEffect(() => {
    setSelectedLeadIds(checkedLeadIds || []);
    if (checkedLeadIds && checkedLeadIds.length > 0) {
      setActiveTab('SELECTED');
    }
  }, [checkedLeadIds]);

  // Sync or fetch leads
  useEffect(() => {
    if (leads && leads.length > 0) {
      setModalLeads(leads);
    } else if (isOpen) {
      fetchLeads();
    }
  }, [isOpen, leads, selectedBusiness, selectedBatch, campaignType]);

  const fetchLeads = async () => {
    setLoadingLeads(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(apiBase, {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          tab: 'ALL',
          campaignType,
          businessId: selectedBusiness || undefined,
          batchId: selectedBatch || undefined
        }
      });
      setModalLeads(res.data?.leads || []);
    } catch (err) {
      console.error('Failed to load leads for modal:', err);
    } finally {
      setLoadingLeads(false);
    }
  };

  const filteredLeads = useMemo(() => {
    let list = modalLeads || [];
    if (filterType === 'UNASSIGNED') {
      list = list.filter(l => !l.assignedTo && !l.assignedUser);
    } else if (filterType === 'SELECTED') {
      list = list.filter(l => selectedLeadIds.includes(l.id));
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(l => 
        (l.name && l.name.toLowerCase().includes(q)) || 
        (l.phone && l.phone.includes(q))
      );
    }
    return list;
  }, [modalLeads, filterType, searchQuery, selectedLeadIds]);

  const unassignedCount = useMemo(() => {
    return (modalLeads || []).filter(l => !l.assignedTo && !l.assignedUser).length;
  }, [modalLeads]);

  const toggleLeadSelect = (id) => {
    setSelectedLeadIds(prev => {
      const next = prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id];
      if (onUpdateCheckedLeadIds) onUpdateCheckedLeadIds(next);
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    const idsToAdd = filteredLeads.map(l => l.id);
    setSelectedLeadIds(prev => {
      const set = new Set([...prev, ...idsToAdd]);
      const next = Array.from(set);
      if (onUpdateCheckedLeadIds) onUpdateCheckedLeadIds(next);
      return next;
    });
  };

  const handleSelectAllUnassigned = () => {
    const unassignedIds = (modalLeads || []).filter(l => !l.assignedTo && !l.assignedUser).map(l => l.id);
    setSelectedLeadIds(prev => {
      const set = new Set([...prev, ...unassignedIds]);
      const next = Array.from(set);
      if (onUpdateCheckedLeadIds) onUpdateCheckedLeadIds(next);
      return next;
    });
  };

  const handleClearSelection = () => {
    setSelectedLeadIds([]);
    if (onUpdateCheckedLeadIds) onUpdateCheckedLeadIds([]);
  };

  if (!isOpen) return null;

  const handleOrderAssign = async (e) => {
    e.preventDefault();
    if (!targetStaffId) {
      toast.error('Please select a coordinator to assign leads to.');
      return;
    }
    const countNum = parseInt(leadCount, 10);
    if (!countNum || countNum <= 0) {
      toast.error('Please enter a valid lead count greater than 0.');
      return;
    }

    const selectedStaff = coordinators.find(c => String(c.id) === String(targetStaffId));
    const staffName = selectedStaff ? `${selectedStaff.firstName} ${selectedStaff.lastName || ''}`.trim() : 'selected coordinator';

    if (!window.confirm(`Assign ${countNum} lead(s) (${sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}) to ${staffName}?`)) {
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading('Assigning leads in bulk...');
    try {
      const token = localStorage.getItem('token');
      const payload = {
        type: 'bulk',
        staffId: parseInt(targetStaffId, 10),
        count: countNum,
        sort: sortOrder,
        batchId: targetBatchId || undefined,
        businessId: selectedBusiness || undefined,
        campaignType: campaignType,
        assignType: inquiryType
      };

      const res = await axios.post(`${apiBase}/assign`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success(res.data?.message || `Successfully assigned ${countNum} leads!`, { id: toastId });
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Bulk order assign error:', err);
      toast.error(err.response?.data?.error || 'Failed to assign leads.', { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSelectedAssign = async (actionType) => {
    if (!selectedLeadIds || selectedLeadIds.length === 0) {
      toast.error('No leads selected. Please tick leads to assign.');
      return;
    }

    if (actionType === 'ASSIGN' && !targetStaffId) {
      toast.error('Please select a coordinator to assign selected leads.');
      return;
    }

    const count = selectedLeadIds.length;
    let confirmMsg = `Process ${count} selected lead(s)?`;
    if (actionType === 'ASSIGN') {
      const selectedStaff = coordinators.find(c => String(c.id) === String(targetStaffId));
      const staffName = selectedStaff ? `${selectedStaff.firstName} ${selectedStaff.lastName || ''}`.trim() : 'selected coordinator';
      confirmMsg = `Assign ${count} selected lead(s) to ${staffName}?`;
    } else if (actionType === 'AUTO_ASSIGN') {
      confirmMsg = `Auto-distribute ${count} selected lead(s) by rules?`;
    } else if (actionType === 'UNASSIGN') {
      confirmMsg = `Unassign ${count} selected lead(s)?`;
    }

    if (!window.confirm(confirmMsg)) return;

    setIsSubmitting(true);
    const toastId = toast.loading('Processing bulk action...');
    try {
      const token = localStorage.getItem('token');
      const payload = {
        action: actionType,
        leadIds: selectedLeadIds,
        staffId: targetStaffId ? parseInt(targetStaffId, 10) : undefined,
        batchId: targetBatchId || undefined,
        campaignType: campaignType,
        assignType: inquiryType
      };

      const res = await axios.post(`${apiBase}/bulk-action`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      toast.success(res.data?.message || 'Action completed successfully!', { id: toastId });
      setSelectedLeadIds([]);
      if (onUpdateCheckedLeadIds) onUpdateCheckedLeadIds([]);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Bulk action error:', err);
      toast.error(err.response?.data?.error || 'Bulk action failed.', { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return createPortal(
    <div 
      className="modal-backdrop dark-preserve fixed inset-0 z-[99990] flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.70)', backdropFilter: 'blur(5px)', WebkitBackdropFilter: 'blur(5px)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between bg-slate-50 dark:bg-slate-950/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <FaUsers size={15} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Bulk Lead Assignment
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isAfterSeminar ? 'After Seminar CRM' : 'Free Seminar CRM'} • {modalLeads.length} leads in view
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <FaTimes size={14} />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex border-b border-slate-200 dark:border-white/10 bg-slate-100/60 dark:bg-black/20 p-1.5 gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('ORDER')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'ORDER'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-200/80 dark:border-white/10'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FaLayerGroup size={12} />
            Assign by Order & Count
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('SELECTED')}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'SELECTED'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-200/80 dark:border-white/10'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <FaCheckSquare size={12} />
            Selected Leads ({selectedLeadIds.length})
          </button>
        </div>

        {/* Tab 1: Assign by Arrival Order & Count */}
        {activeTab === 'ORDER' && (
          <form onSubmit={handleOrderAssign} className="p-5 space-y-4 overflow-y-auto custom-scrollbar">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Lead Arrival Order
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSortOrder('newest')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    sortOrder === 'newest'
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <FaSortAmountDown size={13} />
                  Newest First (Recent)
                </button>
                <button
                  type="button"
                  onClick={() => setSortOrder('oldest')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    sortOrder === 'oldest'
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-700 dark:text-emerald-300 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <FaSortAmountUp size={13} />
                  Oldest First (Queued)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Lead Count (Quantity)
                </label>
                <input
                  type="number"
                  min="1"
                  max="5000"
                  value={leadCount}
                  onChange={(e) => setLeadCount(e.target.value)}
                  placeholder="e.g. 50, 100"
                  required
                  className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
                />
                <div className="flex gap-1.5 mt-1.5">
                  {[25, 50, 100, 250].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setLeadCount(num)}
                      className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-slate-100 dark:bg-white/5 hover:bg-emerald-500/20 text-slate-600 dark:text-slate-400 hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                  Target Batch (Optional)
                </label>
                <select
                  value={targetBatchId}
                  onChange={(e) => setTargetBatchId(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
                >
                  <option value="">Current Batch Filter (All)</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Assign To Coordinator *
              </label>
              <select
                value={targetStaffId}
                onChange={(e) => setTargetStaffId(e.target.value)}
                required
                className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
              >
                <option value="">Select Coordinator...</option>
                {coordinators.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName || ''} ({c.businessType || c.role || 'Coordinator'})
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-3 border-t border-slate-200 dark:border-white/10 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !targetStaffId}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white shadow-md shadow-emerald-600/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <FaUsers size={12} />
                Assign {leadCount} Leads
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Interactive Selected Leads Actions & In-Modal Lead Selector */}
        {activeTab === 'SELECTED' && (
          <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto custom-scrollbar flex-1 flex flex-col min-h-0">
            {/* Top Selection Summary Bar */}
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-black flex items-center justify-center">
                  {selectedLeadIds.length}
                </span>
                <div>
                  <span className="text-xs font-bold text-emerald-900 dark:text-emerald-300 block">
                    {selectedLeadIds.length} lead(s) currently selected
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tick leads below or enable sidebar selection
                  </span>
                </div>
              </div>

              {onOpenSidebarSelectMode && (
                <button
                  type="button"
                  onClick={onOpenSidebarSelectMode}
                  title="Close modal and enable tick mode in the contacts sidebar"
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <FaCheckSquare size={11} />
                  Tick in Contacts Sidebar
                </button>
              )}
            </div>

            {/* In-Modal Lead Filter & Quick Select Helpers */}
            <div className="space-y-2 shrink-0">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <FaSearch className="absolute left-3 top-2.5 text-slate-400" size={11} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search leads by name or phone..."
                    className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl py-1.5 pl-8 pr-3 text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                    >
                      <FaTimes size={11} />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1 bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl p-1 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setFilterType('ALL')}
                    className={`px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                      filterType === 'ALL'
                        ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    All ({modalLeads.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterType('UNASSIGNED')}
                    className={`px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                      filterType === 'UNASSIGNED'
                        ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    Unassigned ({unassignedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilterType('SELECTED')}
                    className={`px-2 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                      filterType === 'SELECTED'
                        ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                    }`}
                  >
                    Selected ({selectedLeadIds.length})
                  </button>
                </div>
              </div>

              {/* Quick Select Buttons */}
              <div className="flex items-center justify-between text-[11px]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllFiltered}
                    className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    + Select All Filtered ({filteredLeads.length})
                  </button>
                  <button
                    type="button"
                    onClick={handleSelectAllUnassigned}
                    className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    + Select All Unassigned ({unassignedCount})
                  </button>
                </div>

                {selectedLeadIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearSelection}
                    className="font-bold text-rose-500 hover:underline cursor-pointer"
                  >
                    Clear All ({selectedLeadIds.length})
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Lead List with Checkboxes */}
            <div className="max-h-56 min-h-[140px] overflow-y-auto divide-y divide-slate-100 dark:divide-white/5 border border-slate-200 dark:border-white/10 rounded-xl bg-slate-50/50 dark:bg-black/20 custom-scrollbar flex-1">
              {loadingLeads ? (
                <div className="p-8 text-center text-xs text-slate-400 animate-pulse">Loading leads...</div>
              ) : filteredLeads.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">
                  No leads found matching your criteria.
                </div>
              ) : (
                filteredLeads.map((lead) => {
                  const isChecked = selectedLeadIds.includes(lead.id);
                  const isEnrolled = lead.enrollmentStatus === 'ENROLLED' || lead.enrollmentStatus === 'PAID' || (lead.enrollmentStatus && lead.enrollmentStatus.startsWith('ENROLLED_'));
                  const assignedName = lead.assignedUser?.firstName || (lead.assignedTo ? `Staff #${lead.assignedTo}` : null);

                  return (
                    <div
                      key={lead.id}
                      onClick={() => toggleLeadSelect(lead.id)}
                      className={`p-2.5 px-3 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                        isChecked
                          ? 'bg-emerald-500/15 text-slate-900 dark:text-white'
                          : 'hover:bg-slate-100 dark:hover:bg-white/5 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // handled by row onClick
                          className="accent-emerald-500 w-4 h-4 rounded cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold truncate">{lead.name || 'Unnamed Lead'}</span>
                            {isEnrolled && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 text-[9px] font-black rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40">
                                (i) Enrolled
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono block">
                            {lead.phone}
                          </span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {assignedName ? (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {assignedName}
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                            Unassigned
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Coordinator Selector */}
            <div className="shrink-0 pt-1">
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Assign to Coordinator
              </label>
              <select
                value={targetStaffId}
                onChange={(e) => setTargetStaffId(e.target.value)}
                className="w-full bg-slate-50 dark:bg-black/30 border border-slate-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500"
              >
                <option value="">Select Coordinator to Assign...</option>
                {coordinators.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName || ''} ({c.businessType || c.role || 'Coordinator'})
                  </option>
                ))}
              </select>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2 pt-1 shrink-0">
              <button
                type="button"
                disabled={isSubmitting || selectedLeadIds.length === 0 || !targetStaffId}
                onClick={() => handleSelectedAssign('ASSIGN')}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <FaUsers size={12} />
                Assign Selected ({selectedLeadIds.length})
              </button>

              <button
                type="button"
                disabled={isSubmitting || selectedLeadIds.length === 0}
                onClick={() => handleSelectedAssign('AUTO_ASSIGN')}
                className="px-4 py-2.5 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white shadow-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <FaRandom size={12} />
                Auto Distribute ({selectedLeadIds.length})
              </button>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex justify-between items-center shrink-0">
              <button
                type="button"
                disabled={isSubmitting || selectedLeadIds.length === 0}
                onClick={() => handleSelectedAssign('UNASSIGN')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors disabled:opacity-40 cursor-pointer"
              >
                Unassign Selected ({selectedLeadIds.length})
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
