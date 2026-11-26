import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import axios from '../../api/axios'; 
import { resolveAvatarUrl } from '../../utils/avatarUtils';
import { 
  FaSearch, FaUserPlus, FaFileImport, FaTimes, FaCheckSquare, 
  FaClock, FaUserCheck, FaHeadset, FaHistory, FaFilter, 
  FaWhatsapp, FaBan, FaCheck, FaPhoneAlt, FaLayerGroup, FaUsers, FaRandom, FaGlobe
} from 'react-icons/fa';
import AutoAssignRulesModal from './AutoAssignRulesModal';
import { canAssignLeadsClient, isCoordinationStaff } from '../../utils/crmPermissions';
import { FiPhoneIncoming, FiPhoneOutgoing, FiPhoneMissed, FiCheck } from 'react-icons/fi';
import toast from 'react-hot-toast';
import CustomSelect from '../common/CustomSelect';
import BusinessBadge from '../common/BusinessBadge';
import InboundMissedCallsReportModal from '../common/InboundMissedCallsReportModal';
import CallPermissionsWidget from '../common/CallPermissionsWidget';
import BlockedListModal from '../common/BlockedListModal';
import { useCall } from '../../contexts/CallContext';
import { getAvatarColor, getInitials, formatChatTime } from '../../utils/crmUiHelpers';

export default function ContactSidebar({ 
  activeMode, 
  selectedLead, 
  setSelectedLead, 
  filters, 
  onRedirectToCampaign,
  staffFilter: extStaffFilter,
  setStaffFilter: extSetStaffFilter,
  onLeadsLoaded,
  onCoordinatorsLoaded,
  selectMode: extSelectMode,
  setSelectMode: extSetSelectMode,
  checkedLeads: extCheckedLeads,
  setCheckedLeads: extSetCheckedLeads,
  onOpenBulkModal
}) {
  const { socket } = useCall?.() || {};
  const rawUser = JSON.parse(localStorage.getItem('user') || '{}');
  const rawRole = rawUser?.role || '';
  const userRole = rawRole.toUpperCase().replace(/[\s_-]+/g, '_');
  const isManager = ['SYSTEM_ADMIN', 'DIRECTOR', 'MANAGER', 'SUPER', 'SUPER_ADMIN', 'ASS_MANAGER'].includes(userRole);
  // Assign / re-assign / bulk / auto-assign: Class Coordination managers + asst managers + system admins only
  const [canAssign, setCanAssign] = useState(() => canAssignLeadsClient(rawUser));
  const [internalSelectMode, setInternalSelectMode] = useState(false);
  const selectMode = extSelectMode !== undefined ? extSelectMode : internalSelectMode;
  const setSelectMode = extSetSelectMode || setInternalSelectMode;
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  const location = useLocation();
  const initialUrlParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const initialSearch = initialUrlParams.get('search') || initialUrlParams.get('searchQuery') || '';
  const currentUserId = rawUser?.id;

  // Active filter chip: 'ALL' | 'UNREAD' | 'EXPIRING' | 'LABELED' | 'NO_OWNER'
  const [filterChip, setFilterChip] = useState('ALL');
  const [callHistoryMode, setCallHistoryMode] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showPermissionsModal, setShowPermissionsModal] = useState(false);
  const [showBlockedModal, setShowBlockedModal] = useState(false);
  const [showWaBanner, setShowWaBanner] = useState(true);
  const [waPhoneInfo, setWaPhoneInfo] = useState(null);
  const [blockedCount, setBlockedCount] = useState(0);
  const [activeCallTab, setActiveCallTab] = useState('INBOUND');
  const [availableBatches, setAvailableBatches] = useState([]);
  const [callBatchFilter, setCallBatchFilter] = useState(filters?.selectedBatch || '');
  const [leads, setLeads] = useState([]);
  const [calls, setCalls] = useState([]);
  const [callsLoading, setCallsLoading] = useState(false);
  const [callTabCounts, setCallTabCounts] = useState({ INBOUND: 0, OUTBOUND: 0, MISSED: 0, NEW_INQUIRY: 0 });
  const [tabCounts, setTabCounts] = useState({ NEW: 0, IMPORTED: 0, ASSIGNED: 0, ALL: 0 });
  const [unreadCounts, setUnreadCounts] = useState({ NEW: 0, IMPORTED: 0, ASSIGNED: 0, ALL: 0 });
  const [totalUnread, setTotalUnread] = useState(0);
  const [loading, setLoading] = useState(false); 
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [coordinators, setCoordinators] = useState([]);
  const [quickAssignStaffId, setQuickAssignStaffId] = useState('');
  const [assignTargetBatchId, setAssignTargetBatchId] = useState('');
  
  const [internalCheckedLeads, setInternalCheckedLeads] = useState([]);
  const checkedLeads = extCheckedLeads !== undefined ? extCheckedLeads : internalCheckedLeads;
  const setCheckedLeads = extSetCheckedLeads || setInternalCheckedLeads;
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [manualAssignStaffId, setManualAssignStaffId] = useState('');
  
  const [internalStaffFilter, setInternalStaffFilter] = useState('');
  const staffFilter = extStaffFilter !== undefined ? extStaffFilter : internalStaffFilter;
  const setStaffFilter = extSetStaffFilter || setInternalStaffFilter;
  const [phaseFilter, setPhaseFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  
  const [autoAssignData, setAutoAssignData] = useState([]);
  const [masterToggle, setMasterToggle] = useState(true);
  const [csvFile, setCsvFile] = useState(null);

  const displayBatches = useMemo(() => {
    if (!availableBatches || !Array.isArray(availableBatches)) return [];
    if (filters?.selectedBusiness) {
      return availableBatches.filter(b => String(b.businessId) === String(filters.selectedBusiness));
    }
    return availableBatches;
  }, [availableBatches, filters?.selectedBusiness]);

  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(initialSearch);

  useEffect(() => {
    if (filters?.selectedBatch !== undefined) {
      setCallBatchFilter(filters.selectedBatch || '');
    }
  }, [filters?.selectedBatch]);

  useEffect(() => {
    if (filters?.selectedBusiness) {
      const fetchBatches = async () => {
        try {
          const res = await axios.get(`/admin/batches/${filters.selectedBusiness}`);
          const batchList = Array.isArray(res.data) ? res.data : (res.data?.batches || []);
          setAvailableBatches(batchList);
        } catch (e) {
          try {
            const res2 = await axios.get('/admin/manager/batches-full');
            const filtered = (res2.data || []).filter(b => b.businessId === parseInt(filters.selectedBusiness));
            setAvailableBatches(filtered);
          } catch(err) {}
        }
      };
      fetchBatches();
    }
  }, [filters?.selectedBusiness]);

  useEffect(() => {
    let isMounted = true;
    if (!filters?.selectedBusiness || filters?.selectedBusiness === 'ALL') {
      setWaPhoneInfo(null);
      return;
    }
    axios.get('/admin/whatsapp-call/business-phone-info', {
      params: { businessId: filters.selectedBusiness, campaignType: 'FREE_SEMINAR' }
    }).then(res => {
      if (isMounted && res.data?.success && res.data?.phoneInfo) {
        setWaPhoneInfo(res.data.phoneInfo);
      }
    }).catch(err => {
      console.error('Failed to load WA phone info in ContactSidebar:', err);
    });
    return () => { isMounted = false; };
  }, [filters?.selectedBusiness]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const searchVal = params.get('search') || params.get('searchQuery');
    if (searchVal && searchVal !== searchQuery) {
      setSearchQuery(searchVal);
      setDebouncedSearchQuery(searchVal);
    }
  }, [location.search]);

  useEffect(() => {
    const handleAvatarUpdate = (e) => {
      const { phone, rawPhone, avatar } = e.detail || {};
      if (!avatar) return;
      setLeads(prevLeads => prevLeads.map(l => {
        const lClean = String(l.phone || '').split('_')[0].replace(/[^0-9]/g, '');
        const pClean = String(phone || '').split('_')[0].replace(/[^0-9]/g, '');
        const rawClean = String(rawPhone || '').split('_')[0].replace(/[^0-9]/g, '');
        const lRawClean = String(l.rawPhone || '').split('_')[0].replace(/[^0-9]/g, '');
        
        const isMatch = (pClean && lClean && (lClean.endsWith(pClean.slice(-9)) || pClean.endsWith(lClean.slice(-9)))) ||
                        (rawClean && lRawClean && (lRawClean.endsWith(rawClean.slice(-9)) || rawClean.endsWith(lRawClean.slice(-9))));
        if (isMatch) {
          return { ...l, avatar, image: avatar };
        }
        return l;
      }));
    };
    window.addEventListener('lead-avatar-updated', handleAvatarUpdate);
    return () => window.removeEventListener('lead-avatar-updated', handleAvatarUpdate);
  }, []);

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const d = new Date(dateString);
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) + ', ' + 
           d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '0s';
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const fetchCalls = useCallback(async (silent = false) => {
    if (!filters?.selectedBusiness) return;
    if (!silent) setCallsLoading(true);
    try {
      const res = await axios.get('/admin/whatsapp-call/logs', { 
        params: { 
          businessId: filters.selectedBusiness, 
          batchId: callBatchFilter || filters?.selectedBatch || undefined,
          callTab: activeCallTab 
        } 
      });
      if (res.data && res.data.logs) {
        setCalls(res.data.logs || []);
        if (res.data.counts) {
          setCallTabCounts(res.data.counts);
        }
      } else if (Array.isArray(res.data)) {
        setCalls(res.data);
      }
    } catch (error) {
      if (!silent) toast.error("Failed to fetch call history");
    } finally {
      if (!silent) setCallsLoading(false);
    }
  }, [filters?.selectedBusiness, callBatchFilter, filters?.selectedBatch, activeCallTab]);

  useEffect(() => {
    if (callHistoryMode && filters?.selectedBusiness) {
      fetchCalls(false);
      const interval = setInterval(() => { fetchCalls(true); }, 8000);
      if (socket) {
        const handleUpdate = () => fetchCalls(true);
        socket.on('call_history_updated', handleUpdate);
        socket.on('whatsapp_call_disconnected', handleUpdate);
        socket.on('incoming_wa_call', handleUpdate);
        socket.on('whatsapp_call_answered_by_other', handleUpdate);

        return () => {
          clearInterval(interval);
          socket.off('call_history_updated', handleUpdate);
          socket.off('whatsapp_call_disconnected', handleUpdate);
          socket.off('incoming_wa_call', handleUpdate);
          socket.off('whatsapp_call_answered_by_other', handleUpdate);
        };
      }
      return () => clearInterval(interval);
    }
  }, [callHistoryMode, fetchCalls, socket, filters?.selectedBusiness]);

  const [assigneeGroup, setAssigneeGroup] = useState('COORDINATOR');
  const [ccStatus, setCcStatus] = useState('PENDING');
  const [ccStaff, setCcStaff] = useState([]);
  const [ccCounts, setCcCounts] = useState({ PENDING: 0, APPROVED: 0 });
  const [visibleCount, setVisibleCount] = useState(60);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000); 
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    setVisibleCount(60);
  }, [filterChip, debouncedSearchQuery, staffFilter]);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const fetchLeads = async (showLoading = true) => {
    if (isManager && (!filters || !filters.selectedBusiness)) {
      setLeads([]);
      setTabCounts({ NEW: 0, IMPORTED: 0, ASSIGNED: 0, ALL: 0 });
      setLoading(false);
      return;
    }

    if (showLoading) setLoading(true);
    setIsRefreshing(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`/coordinator-crm/leads`, {
        headers: { Authorization: `Bearer ${token}` },
        params: { 
          tab: 'ALL', 
          campaignType: 'FREE_SEMINAR', 
          staffPhase: phaseFilter, 
          status: statusFilter, 
          staffId: staffFilter,
          loggedUserRole: rawRole,
          businessId: filters?.selectedBusiness || '', 
          batchId: debouncedSearchQuery ? '' : (filters?.selectedBatch || ''),
          searchQuery: debouncedSearchQuery,
          assigneeGroup,
          ccStatus
        }
      });

      let fetchedLeads = response.data.leads || [];
      setLeads(fetchedLeads);
      if (typeof onLeadsLoaded === 'function') {
        onLeadsLoaded(fetchedLeads);
      }
      if (!selectedLead && fetchedLeads.length > 0) {
        setSelectedLead(fetchedLeads[0]);
      }
      setTabCounts(response.data.counts || {});
      setUnreadCounts(response.data.unreadCounts || { NEW: 0, IMPORTED: 0, ASSIGNED: 0, ALL: 0 });
      setTotalUnread(response.data.totalUnread || 0);
      if (typeof response.data.permissions?.canAssign === 'boolean') setCanAssign(response.data.permissions.canAssign);
      setCcCounts({
        PENDING: response.data.ccPendingCount || 0,
        APPROVED: response.data.ccApprovedCount || 0
      });
    } catch (error) {
      if (showLoading) toast.error("Failed to load leads"); 
    } finally {
      if (showLoading) setLoading(false);
      setIsRefreshing(false);
    }
  };

  const fetchCoordinatorsAndQuotas = async () => {
    if (isManager && (!filters || !filters.selectedBusiness)) {
      setCoordinators([]);
      setAutoAssignData([]);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const [staffRes, quotaRes, bizRes, ccStaffRes] = await Promise.all([ 
        axios.get('/admin/staff', { headers: { Authorization: `Bearer ${token}` } }), 
        axios.get('/coordinator-crm/leads/auto-assign-quotas', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/admin/businesses', { headers: { Authorization: `Bearer ${token}` } }),
        axios.get('/call-center/manager/staff', { headers: { Authorization: `Bearer ${token}` } })
      ]);
      
      setCcStaff(ccStaffRes.data || []);
      
      let coords = (staffRes.data || []).filter(isCoordinationStaff);
          
      if (filters?.selectedBusiness) {
        const selectedBizObj = (bizRes.data || []).find(b => String(b.id) === String(filters.selectedBusiness));
        const bizName = selectedBizObj ? selectedBizObj.name : '';

        coords = coords.filter(c => {
          const cBizList = String(c.businessType || '').toLowerCase().split(',').map(b => b.trim());
          const selBizId = String(filters.selectedBusiness).toLowerCase().trim();
          const selBizName = String(bizName).toLowerCase().trim();
          
          return cBizList.includes('all') || cBizList.includes(selBizId) || cBizList.some(biz => biz.includes(selBizName)) || String(c.businessId) === String(filters.selectedBusiness);
        });
      }
      
      setCoordinators(coords);
      if (typeof onCoordinatorsLoaded === 'function') {
        onCoordinatorsLoaded(coords);
      }

      const merged = coords.map(c => {
        const q = (quotaRes.data || []).find(x => x.staffId === c.id);
        return { staffId: c.id, name: `${c.firstName} (${c.role})`, quotaAmount: q ? q.quotaAmount : 0, isActive: q ? q.isActive : false };
      });
      setAutoAssignData(merged);
    } catch (error) { console.error("Data load error", error); }
  };

  useEffect(() => { 
    fetchCoordinatorsAndQuotas(); 
  }, [filters?.selectedBusiness, filters?.selectedBatch]);

  const fetchBlockedCount = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('/coordinator-crm/leads/blocked-list', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (Array.isArray(res.data)) {
        setBlockedCount(res.data.length);
      }
    } catch (e) {}
  };

  useEffect(() => { 
    fetchLeads(true); 
    fetchBlockedCount();
    setCheckedLeads([]); 
    const interval = setInterval(() => { fetchLeads(false); }, 60000);

    const handleExternalRefresh = () => fetchLeads(false);
    window.addEventListener('refresh_leads', handleExternalRefresh);

    let handleSocketUpdate;
    let handleLeadBlocked;
    let handleLeadUnblocked;

    if (socket) {
      handleSocketUpdate = () => fetchLeads(false);

      handleLeadBlocked = (data) => {
        if (data?.phone) {
          const phoneSuffix = String(data.phone).replace(/[^0-9]/g, '').slice(-9);
          setLeads(prev => prev.map(l => {
            const lSuffix = String(l.phone || '').replace(/[^0-9]/g, '').slice(-9);
            return lSuffix === phoneSuffix ? { ...l, isBlocked: true, blockedReason: data.reason } : l;
          }));
          fetchBlockedCount();
        }
      };

      handleLeadUnblocked = (data) => {
        if (data?.phone) {
          const phoneSuffix = String(data.phone).replace(/[^0-9]/g, '').slice(-9);
          setLeads(prev => prev.map(l => {
            const lSuffix = String(l.phone || '').replace(/[^0-9]/g, '').slice(-9);
            return lSuffix === phoneSuffix ? { ...l, isBlocked: false, blockedReason: null } : l;
          }));
          fetchBlockedCount();
        }
      };

      socket.on('lead_updated', handleSocketUpdate);
      socket.on('lead_blocked', handleLeadBlocked);
      socket.on('lead_unblocked', handleLeadUnblocked);
      socket.on('new_inbound_message', handleSocketUpdate);
    }

    return () => {
      clearInterval(interval);
      window.removeEventListener('refresh_leads', handleExternalRefresh);
      if (socket) {
        if (handleSocketUpdate) socket.off('lead_updated', handleSocketUpdate);
        if (handleLeadBlocked) socket.off('lead_blocked', handleLeadBlocked);
        if (handleLeadUnblocked) socket.off('lead_unblocked', handleLeadUnblocked);
        if (handleSocketUpdate) socket.off('new_inbound_message', handleSocketUpdate);
      }
    };
  }, [filters?.selectedBusiness, filters?.selectedBatch, staffFilter, phaseFilter, statusFilter, debouncedSearchQuery, socket]);

  // Bulk action dispatcher
  const handleBulkAction = async (action, assignStaffId = null, specificLeads = null, targetBatchId = null) => {
    const leadsToProcess = specificLeads || checkedLeads;
    if (leadsToProcess.length === 0) return;
    if (['ASSIGN', 'UNASSIGN', 'AUTO_ASSIGN'].includes(action) && !canAssign) {
      toast.error('Only Class Coordination managers can assign leads');
      return;
    }
    setBulkBusy(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post('/coordinator-crm/leads/bulk-action', { 
        action, 
        leadIds: leadsToProcess, 
        staffId: assignStaffId,
        batchId: targetBatchId 
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success(res?.data?.message && action === 'AUTO_ASSIGN' ? res.data.message : `Done — ${leadsToProcess.length} chat${leadsToProcess.length === 1 ? '' : 's'} updated`);
      if (!specificLeads) {
        setCheckedLeads([]);
        setQuickAssignStaffId('');
        setSelectMode(false);
      }
      fetchLeads(false);
    } catch (e) { 
      toast.error(e.response?.data?.error || "Action failed"); 
    } finally {
      setBulkBusy(false);
    }
  };

  const handleLeadClick = async (lead) => {
    setSelectedLead(lead);
    if (lead.unreadCount > 0) {
      setLeads(prev => prev.map(l => l.id === lead.id ? { ...l, unreadCount: 0 } : l));
      try {
        const token = localStorage.getItem('token');
        await axios.post('/coordinator-crm/leads/bulk-action', { action: 'MARK_READ', leadIds: [lead.id] }, { headers: { Authorization: `Bearer ${token}` } });
      } catch (e) {}
    }
  };

  // Filter leads based on active filter chip
  const filteredLeads = useMemo(() => {
    return leads.filter(lead => {
      // 1. Staff Filter
      if (staffFilter) {
        if (String(lead.assignedTo) !== String(staffFilter)) return false;
      }

      // 2. Filter Chip
      if (filterChip === 'UNREAD') {
        return lead.unreadCount > 0;
      }
      if (filterChip === 'EXPIRING') {
        const leadTime = new Date(lead.lastMessageAt || lead.updatedAt || lead.createdAt);
        const hoursPassed = (currentTime.getTime() - leadTime.getTime()) / (1000 * 60 * 60);
        return hoursPassed >= 16 && hoursPassed < 24;
      }
      if (filterChip === 'LABELED') {
        return Boolean(lead.label || (lead.labels && lead.labels.length > 0));
      }
      if (filterChip === 'NO_OWNER') {
        return !lead.assignedTo && !lead.assignedUser;
      }
      if (filterChip === 'MINE') {
        return String(lead.assignedTo) === String(currentUserId);
      }
      if (filterChip === 'WEB') {
        return Boolean(lead.webUser);
      }
      return true; // ALL
    });
  }, [leads, filterChip, staffFilter, currentTime]);

  const displayedLeads = useMemo(() => {
    return filteredLeads.slice(0, visibleCount);
  }, [filteredLeads, visibleCount]);

  // Dynamic chip counts
  const unreadTotal = useMemo(() => leads.filter(l => l.unreadCount > 0).length, [leads]);
  const expiringTotal = useMemo(() => {
    return leads.filter(l => {
      const leadTime = new Date(l.lastMessageAt || l.updatedAt || l.createdAt);
      const hoursPassed = (currentTime.getTime() - leadTime.getTime()) / (1000 * 60 * 60);
      return hoursPassed >= 16 && hoursPassed < 24;
    }).length;
  }, [leads, currentTime]);
  const noOwnerTotal = useMemo(() => leads.filter(l => !l.assignedTo && !l.assignedUser).length, [leads]);
  const mineTotal = useMemo(() => leads.filter(l => String(l.assignedTo) === String(currentUserId)).length, [leads, currentUserId]);
  const webTotal = useMemo(() => leads.filter(l => l.webUser).length, [leads]);
  const unreadMessagesTotal = useMemo(() => leads.reduce((sum, l) => sum + (l.unreadCount || 0), 0), [leads]);

  // Helper for 24h countdown badge
  const renderCountdownBadge = (lead) => {
    const leadTime = new Date(lead.lastMessageAt || lead.updatedAt || lead.createdAt);
    const msDiff = currentTime.getTime() - leadTime.getTime();
    const hoursPassed = msDiff / (1000 * 60 * 60);
    const hoursRemaining = 24 - hoursPassed;

    if (hoursPassed >= 24) {
      return (
        <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 dark:bg-slate-800/80 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">
          Closed
        </span>
      );
    }
    if (hoursRemaining <= 1) {
      const minutesRemaining = Math.max(1, Math.floor(hoursRemaining * 60));
      return (
        <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-800/50 flex items-center gap-1">
          <FaClock size={9} /> {minutesRemaining}m
        </span>
      );
    }
    if (hoursRemaining <= 18) {
      const hrs = Math.floor(hoursRemaining);
      const mins = Math.floor((hoursRemaining - hrs) * 60);
      return (
        <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 rounded-full border border-amber-200 dark:border-amber-800/50 flex items-center gap-1">
          <FaClock size={9} /> {hrs}h {mins}m
        </span>
      );
    }
    const hrs = Math.floor(hoursRemaining);
    const mins = Math.floor((hoursRemaining - hrs) * 60);
    return (
      <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800/50 flex items-center gap-1">
        <FaClock size={9} /> {hrs}h {mins}m
      </span>
    );
  };

  const userDisplayName = rawUser?.firstName 
    ? `${rawUser.firstName} ${rawUser.lastName || ''}`.trim()
    : 'Staff';
  const userInitials = getInitials(userDisplayName, rawUser?.phone || '0700000000');
  const userAvatarColor = getAvatarColor(userDisplayName);

  return (
    <div className="w-[300px] lg:w-[320px] xl:w-[340px] h-full bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl flex flex-col shrink-0 overflow-hidden border border-slate-200 dark:border-white/10 shadow-xl select-none transition-colors">
      
      {/* 1. TOP HEADER (User Profile + Actions) */}
      <div className="p-3 flex items-center justify-between border-b border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-slate-900/90 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-9 h-9 rounded-xl ${userAvatarColor.bg} ${userAvatarColor.text} flex items-center justify-center font-bold text-xs shrink-0 shadow-md border ${userAvatarColor.border}`}>
            {userInitials}
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white truncate leading-tight flex items-center gap-1.5">
              <span className="truncate">{userDisplayName}</span>
              {unreadMessagesTotal > 0 && (
                <span title={`${unreadMessagesTotal} unread messages in ${unreadTotal} chats`} className="shrink-0 text-[10px] font-black bg-red-500 text-white rounded-full px-1.5">
                  {unreadMessagesTotal > 999 ? '999+' : unreadMessagesTotal}
                </span>
              )}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0 animate-pulse"></span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Online • {canAssign ? `${rawRole || 'Manager'} · can assign` : rawRole || 'Staff'}
              </span>
            </div>
          </div>
        </div>

        {/* Action Icons */}
        <div className="flex items-center gap-1 shrink-0">
          <button 
            onClick={() => setShowPermissionsModal(true)} 
            title="Call Permissions & Headset"
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 border border-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 dark:border-white/5 transition-all"
          >
            <FaHeadset size={13} />
          </button>
          <button 
            onClick={() => fetchLeads(true)} 
            title="Refresh Chats"
            className={`p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 border border-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 dark:border-white/5 transition-all ${isRefreshing ? 'animate-spin text-emerald-500 dark:text-emerald-400' : ''}`}
          >
            <FaHistory size={12} />
          </button>
          <button 
            onClick={() => setShowImportModal(true)} 
            title="Add Lead / Import CSV"
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 border border-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 dark:border-white/5 transition-all"
          >
            <FaUserPlus size={13} />
          </button>
          {blockedCount > 0 && (
            <button 
              onClick={() => setShowBlockedModal(true)} 
              title="Blocked Numbers"
              className="p-1.5 text-rose-500 hover:bg-rose-500/10 border border-rose-500/30 rounded-xl transition-all relative"
            >
              <FaBan size={12} />
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[8px] font-black w-3.5 h-3.5 rounded-full flex items-center justify-center">
                {blockedCount}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 2. WHATSAPP BUSINESS CONNECTED BANNER */}
      {showWaBanner && Boolean(waPhoneInfo?.displayPhoneNumber || waPhoneInfo?.waNumId) && (
        <div className="mx-2.5 mt-2 p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300 transition-all shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-5 h-5 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0 font-bold">
              <FaCheck size={10} />
            </div>
            <div className="min-w-0">
              <span className="font-bold block leading-tight text-emerald-700 dark:text-emerald-400 truncate">
                WhatsApp Business Connected
              </span>
              <span className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 truncate block">
                {waPhoneInfo?.displayPhoneNumber || `ID: ${waPhoneInfo?.waNumId}`}{waPhoneInfo?.verifiedName ? ` (${waPhoneInfo.verifiedName})` : ''} • Live. <button onClick={() => setShowWaBanner(false)} className="underline hover:text-emerald-900 dark:hover:text-white cursor-pointer ml-1">Dismiss</button>
              </span>
            </div>
          </div>
          <button 
            onClick={() => setShowWaBanner(false)}
            className="text-emerald-700/70 hover:text-emerald-900 dark:text-emerald-400/70 dark:hover:text-white p-1"
          >
            <FaTimes size={11} />
          </button>
        </div>
      )}

      {/* 3. SEARCH INPUT & SELECT MODE TOGGLE */}
      <div className="px-2.5 pt-2 pb-1.5 shrink-0 flex items-center gap-1.5">
        <div className="relative flex-1 flex items-center">
          <FaSearch className="absolute left-3 text-slate-400 pointer-events-none" size={12} />
          <input 
            type="text" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search contacts..." 
            className="w-full bg-slate-100 border border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500/60 dark:bg-slate-800/60 dark:border-white/10 dark:text-white dark:placeholder-slate-500 rounded-xl py-2 pl-9 pr-8 text-xs outline-none transition-all shadow-inner"
          />
          {searchQuery && (
            <button 
              onClick={() => { setSearchQuery(''); setDebouncedSearchQuery(''); }}
              className="absolute right-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
            >
              <FaTimes size={11} />
            </button>
          )}
        </div>
        {canAssign && (
          <button
            type="button"
            onClick={() => setSelectMode(m => !m)}
            title={selectMode ? "Exit checkbox selection" : "Enable checkbox tick mode"}
            className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all shrink-0 cursor-pointer ${
              selectMode
                ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-600/30 ring-2 ring-emerald-500/20'
                : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700 dark:bg-slate-800/60 dark:border-white/10 dark:text-slate-300 dark:hover:text-white shadow-xs'
            }`}
          >
            <FaCheckSquare size={12} className={selectMode ? 'text-white' : 'text-emerald-500'} />
            <span>{selectMode ? (checkedLeads.length > 0 ? `${checkedLeads.length} Selected` : 'Cancel') : 'Select'}</span>
          </button>
        )}
      </div>

      {/* 4. FILTER PILLS */}
      <div className="px-2.5 pb-2 pt-0.5 flex items-center gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden [scrollbar-width:none] shrink-0">
        {[
          { key: 'ALL', label: 'All', count: leads.length },
          { key: 'UNREAD', label: 'Unread', count: unreadTotal, tone: 'bg-red-500 text-white' },
          { key: 'NO_OWNER', label: 'Unassigned', count: noOwnerTotal, tone: 'bg-amber-500 text-slate-950' },
          ...(!canAssign ? [{ key: 'MINE', label: 'Mine', count: mineTotal }] : []),
          { key: 'EXPIRING', label: 'Expiring', count: expiringTotal, tone: 'bg-amber-500 text-slate-950' },
          { key: 'WEB', label: 'Web users', count: webTotal },
          { key: 'LABELED', label: 'Labeled' },
        ].map(chip => (
          <button
            key={chip.key}
            type="button"
            onClick={() => setFilterChip(chip.key)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1 cursor-pointer ${
              filterChip === chip.key
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'bg-slate-100 hover:bg-slate-200/80 text-slate-600 border border-slate-200 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/5 dark:border-white/5'
            }`}
          >
            {chip.label}
            {chip.count > 0 && (
              <span className={`text-[10px] rounded-full px-1.5 font-black ${filterChip === chip.key ? 'bg-slate-950/15' : (chip.tone || 'bg-slate-200 dark:bg-white/10')}`}>{chip.count}</span>
            )}
          </button>
        ))}
      </div>


      {/* 6. BULK ASSIGN BAR */}
      {canAssign && selectMode && (
        <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-500/30 space-y-2 shrink-0">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-emerald-800 dark:text-emerald-300">{checkedLeads.length} selected</span>
            <div className="flex items-center gap-2">
              <button type="button" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                onClick={() => setCheckedLeads(filteredLeads.map(l => l.id))}>All {filteredLeads.length}</button>
              <button type="button" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                onClick={() => setCheckedLeads(filteredLeads.filter(l => !l.assignedTo).map(l => l.id))}>Unassigned</button>
              {checkedLeads.length > 0 && <button type="button" className="font-semibold text-slate-500 hover:underline cursor-pointer" onClick={() => setCheckedLeads([])}>Clear</button>}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {onOpenBulkModal && (
              <button
                type="button"
                onClick={onOpenBulkModal}
                disabled={checkedLeads.length === 0}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-emerald-600 text-white hover:bg-emerald-500 disabled:opacity-40 flex items-center gap-1 shadow-xs cursor-pointer shrink-0"
                title="Open Bulk Assign Modal with selected leads"
              >
                <FaUsers size={11} /> Open Modal
              </button>
            )}
            <select
              value={quickAssignStaffId}
              disabled={checkedLeads.length === 0 || bulkBusy}
              onChange={(e) => {
                const sId = e.target.value;
                setQuickAssignStaffId(sId);
                if (sId) {
                  const c = coordinators.find(x => String(x.id) === String(sId));
                  if (window.confirm(`Assign ${checkedLeads.length} chat(s) to ${c?.firstName || 'this coordinator'}?`)) handleBulkAction('ASSIGN', sId);
                  else setQuickAssignStaffId('');
                }
              }}
              className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-emerald-300 dark:border-white/10 text-xs rounded-lg px-2 py-1.5 outline-none text-slate-800 dark:text-slate-200 disabled:opacity-50"
            >
              <option value="">Assign / re-assign to…</option>
              {coordinators.map(c => <option key={c.id} value={c.id}>{c.firstName} {c.lastName || ''}</option>)}
            </select>
            <button type="button" disabled={checkedLeads.length === 0 || bulkBusy} onClick={() => handleBulkAction('AUTO_ASSIGN')}
              title="Distribute by the auto-assign rules"
              className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-violet-600 text-white disabled:opacity-40 flex items-center gap-1 cursor-pointer"><FaRandom size={10} /> Auto</button>
            <button type="button" disabled={checkedLeads.length === 0 || bulkBusy}
              onClick={() => { if (window.confirm(`Remove the owner from ${checkedLeads.length} chat(s)?`)) handleBulkAction('UNASSIGN'); }}
              className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer">Unassign</button>
            <button type="button" disabled={checkedLeads.length === 0 || bulkBusy} onClick={() => handleBulkAction('MARK_READ')}
              className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 disabled:opacity-40 cursor-pointer">Read</button>
          </div>
        </div>
      )}

      {/* 7. CONTACTS LIST */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/5 bg-transparent custom-scrollbar">
        {loading && leads.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 animate-pulse">Loading contacts...</div>
        ) : displayedLeads.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">No contacts found</div>
        ) : (
          displayedLeads.map(lead => {
            const isSelected = selectedLead?.id === lead.id;
            const displayName = lead.name || lead.phone;
            const initials = getInitials(lead.name, lead.phone);
            const avatarColor = getAvatarColor(displayName);
            const avatarUrl = resolveAvatarUrl([lead.image, lead.avatar], lead.phone, axios.defaults.baseURL);
            const timeLabel = formatChatTime(lead.lastMessageAt || lead.updatedAt || lead.createdAt);
            const assignedStaffName = lead.assignedUser?.firstName || (lead.assignedTo ? `Staff #${lead.assignedTo}` : null);

            return (
              <div 
                key={lead.id}
                onClick={() => (canAssign && selectMode
                  ? setCheckedLeads(prev => (prev.includes(lead.id) ? prev.filter(id => id !== lead.id) : [...prev, lead.id]))
                  : handleLeadClick(lead))}
                className={`px-3 py-2.5 mx-1.5 my-1 rounded-xl flex items-start gap-3 cursor-pointer transition-all relative border ${
                  isSelected 
                    ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500/40 dark:border-emerald-500/30 text-slate-900 dark:text-white shadow-sm border-l-4 border-l-emerald-500' 
                    : 'border-transparent hover:bg-slate-100/80 hover:border-slate-200/60 dark:hover:bg-white/[0.04] dark:hover:border-white/5 text-slate-700 dark:text-slate-300'
                }`}
              >
                {/* Bulk-select checkbox (managers) */}
                {canAssign && selectMode && (
                  <div className="pt-2 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <input 
                      type="checkbox" 
                      checked={checkedLeads.includes(lead.id)}
                      onChange={(e) => {
                        if (e.target.checked) setCheckedLeads(prev => [...prev, lead.id]);
                        else setCheckedLeads(prev => prev.filter(id => id !== lead.id));
                      }}
                      className="accent-emerald-500 cursor-pointer"
                    />
                  </div>
                )}

                {/* Avatar */}
                <div className="relative shrink-0">
                  {avatarUrl ? (
                    <img 
                      src={avatarUrl} 
                      alt={displayName} 
                      className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-white/10 shadow-xs"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                        if (e.currentTarget.nextElementSibling) {
                          e.currentTarget.nextElementSibling.classList.remove('hidden');
                        }
                      }}
                    />
                  ) : null}
                  <div className={`${avatarUrl ? 'hidden ' : ''}w-10 h-10 rounded-full ${avatarColor.bg} text-white font-bold text-xs flex items-center justify-center border ${avatarColor.border} shadow-md`}>
                    {initials}
                  </div>
                  {lead.isBlocked && (
                    <span className="absolute -bottom-0.5 -right-0.5 bg-rose-500 text-white rounded-full p-0.5 shadow-xs" title="Blocked">
                      <FaBan size={9} />
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  {/* Row 1: Name + Time */}
                  <div className="flex items-center justify-between mb-0.5">
                    <h4 className={`text-xs text-slate-900 dark:text-white truncate flex items-center gap-1 min-w-0 ${lead.unreadCount > 0 ? 'font-black' : 'font-bold'}`}>
                      <span className="truncate">{displayName}</span>
                      {lead.webUser && (
                        <span title={`Registered on the website${lead.webUser.name ? ` as ${lead.webUser.name}` : ''}`}
                          className="shrink-0 inline-flex items-center gap-0.5 text-[8.5px] font-black uppercase tracking-wide text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-500/15 px-1 py-px rounded">
                          <FaGlobe size={7} /> Web
                        </span>
                      )}
                    </h4>
                    <span className={`text-[10px] font-medium shrink-0 ml-1 ${lead.unreadCount > 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-slate-400'}`}>
                      {timeLabel}
                    </span>
                  </div>

                  {/* Row 2: Message preview with double-checks */}
                  <div className="flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-400 mb-1.5">
                    <span className={`truncate ${lead.unreadCount > 0 ? 'text-slate-900 dark:text-white font-semibold' : ''}`}>
                      {String(lead.lastMessage || '—').replace(/^\[Replying to: ".*?"\]\s*/s, '↩ ')}
                    </span>
                    {lead.unreadCount > 0 && (
                      <span className="ml-auto shrink-0 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 text-white text-[10px] font-black flex items-center justify-center shadow-md shadow-emerald-500/30" title={`${lead.unreadCount} unread`}>
                        {lead.unreadCount > 99 ? '99+' : lead.unreadCount}
                      </span>
                    )}
                  </div>

                  {/* Row 3: Badges (Countdown timer + Owner tag) */}
                  <div className="flex items-center justify-between gap-1 mt-0.5">
                    {/* Countdown pill */}
                    <div>{renderCountdownBadge(lead)}</div>

                    {/* Owner tag */}
                    <div>
                      {assignedStaffName ? (
                        <span className="text-[10px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/20 rounded-full px-2 py-0.5 truncate max-w-[100px] block">
                          {assignedStaffName}
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/5 rounded-full px-2 py-0.5 block">
                          Unassigned
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Unread badge indicator */}

              </div>
            );
          })
        )}
      </div>

      {/* MODALS */}
      {showRulesModal && canAssign && (
        <AutoAssignRulesModal
          coordinators={coordinators}
          businessId={filters?.selectedBusiness}
          onClose={() => setShowRulesModal(false)}
          onSaved={() => { setShowRulesModal(false); fetchCoordinatorsAndQuotas(); fetchLeads(false); }}
        />
      )}
      {showPermissionsModal && (
        <CallPermissionsWidget onClose={() => setShowPermissionsModal(false)} />
      )}
      {showReportModal && (
        <InboundMissedCallsReportModal onClose={() => setShowReportModal(false)} businessId={filters?.selectedBusiness} />
      )}
      {showBlockedModal && (
        <BlockedListModal onClose={() => setShowBlockedModal(false)} onUnblocked={() => fetchLeads(false)} />
      )}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white">Import Contacts CSV</h3>
              <button onClick={() => setShowImportModal(false)} className="text-slate-400 hover:text-slate-600"><FaTimes /></button>
            </div>
            <p className="text-xs text-slate-500 mb-4">Upload a CSV file containing phone numbers and names to import into Free Seminar CRM.</p>
            <input 
              type="file" 
              accept=".csv"
              onChange={(e) => setCsvFile(e.target.files?.[0])}
              className="text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#00a884] file:text-white hover:file:bg-[#02906f] cursor-pointer mb-4"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowImportModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button 
                onClick={async () => {
                  if (!csvFile) return toast.error("Please choose a file");
                  const reader = new FileReader();
                  reader.onload = async (evt) => {
                    const rows = (evt.target?.result || '').split('\n').filter(Boolean);
                    const list = rows.map(r => {
                      const cols = r.split(',');
                      return { phone: cols[0]?.trim(), name: cols[1]?.trim() };
                    }).filter(x => x.phone);
                    try {
                      const token = localStorage.getItem('token');
                      await axios.post('/coordinator-crm/leads/import', { leads: list, campaignType: 'FREE_SEMINAR', batchId: filters?.selectedBatch }, { headers: { Authorization: `Bearer ${token}` } });
                      toast.success(`Imported ${list.length} leads!`);
                      setShowImportModal(false);
                      fetchLeads(false);
                    } catch (e) { toast.error("Import failed"); }
                  };
                  reader.readAsText(csvFile);
                }} 
                className="px-4 py-2 bg-[#00a884] hover:bg-[#02906f] text-white rounded-xl text-xs font-semibold"
              >
                Upload & Import
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
