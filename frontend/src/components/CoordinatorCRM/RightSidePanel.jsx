import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom'; 
import axios from '../../api/axios';
import { resolveAvatarUrl } from '../../utils/avatarUtils';
import { 
  FaPhoneAlt, FaCheckCircle, FaTimesCircle, FaUserSecret, FaKey, 
  FaMapMarkerAlt, FaGraduationCap, FaCreditCard, FaTimes, FaArrowsAlt, 
  FaChevronRight, FaChevronLeft, FaLock, FaUserCheck, FaTag, FaBan, FaPlus
} from 'react-icons/fa';
import { Phone, User, Tag, Ban, Plus, X, ChevronRight, CheckCircle2, ShieldCheck, Clock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useCall } from '../../contexts/CallContext';
import { getAvatarColor, getInitials } from '../../utils/crmUiHelpers';
import { canAssignLeadsClient, isCoordinationStaff } from '../../utils/crmPermissions';

export default function RightSidePanel({ 
  selectedLead, 
  activeMode, 
  selectedBusiness, 
  onBatchAssigned, 
  availableBatches,
  onClose 
}) {
  const { startOutboundCall } = useCall?.() || {};
  const loggedUser = JSON.parse(localStorage.getItem('user') || '{}');
  const canAssign = canAssignLeadsClient(loggedUser);
  const [studentDetails, setStudentDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [lastResetPassword, setLastResetPassword] = useState(null);

  // Ghost login state
  const [iframePos, setIframePos] = useState({ x: 50, y: 50 });
  const [ghostIframe, setGhostIframe] = useState(null);
  const [originalAdminSession, setOriginalAdminSession] = useState(null);

  // Batch allocation state
  const [batches, setBatches] = useState([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [allocating, setAllocating] = useState(false);
  const [coordinators, setCoordinators] = useState([]);
  const [selectedOwnerId, setSelectedOwnerId] = useState('');
  const [isAssigningOwner, setIsAssigningOwner] = useState(false);

  // Labels state
  const [labels, setLabels] = useState(['General Inquiry']);
  const [showAddLabel, setShowAddLabel] = useState(false);
  const [newLabelInput, setNewLabelInput] = useState('');

  // Block modal state
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');

  useEffect(() => {
    if (selectedLead?.phone) fetchStudentData();
    if (selectedLead?.batchId) {
      setSelectedBatchId(selectedLead.batchId.toString());
    } else {
      setSelectedBatchId('');
    }
    if (selectedLead?.assignedTo) {
      setSelectedOwnerId(String(selectedLead.assignedTo));
    } else {
      setSelectedOwnerId('');
    }
  }, [selectedLead]);

  useEffect(() => {
    if (availableBatches && Array.isArray(availableBatches) && availableBatches.length > 0) {
      setBatches(availableBatches);
    } else {
      fetchBatches();
    }
    fetchCoordinators();
  }, [selectedBusiness, availableBatches]);

  const fetchCoordinators = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('/admin/staff', { headers: { Authorization: `Bearer ${token}` } });
      let list = (res.data || []).filter(isCoordinationStaff);
      if (selectedBusiness) {
        const bizId = String(selectedBusiness).toLowerCase();
        const scoped = list.filter(c => {
          const bl = String(c.businessType || '').toLowerCase().split(',').map(b => b.trim());
          return bl.includes('all') || bl.includes(bizId) || String(c.businessId || '') === bizId;
        });
        if (scoped.length > 0) list = scoped;
      }
      setCoordinators(list);
    } catch (e) {}
  };

  const fetchBatches = async () => {
    try {
      if (selectedBusiness) {
        const res = await axios.get(`/admin/batches/${selectedBusiness}`);
        const list = Array.isArray(res.data) ? res.data : (res.data?.batches || []);
        if (list && list.length > 0) {
          setBatches(list);
          return;
        }
      }
      const res = await axios.get('/admin/manager/batches-full');
      const allBatches = Array.isArray(res.data) ? res.data : (res.data?.batches || []);
      const filtered = selectedBusiness
        ? allBatches.filter(b => b.businessId === parseInt(selectedBusiness))
        : allBatches;
      setBatches(filtered);
    } catch (error) {
      // fallback
    }
  };

  const fetchStudentData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/coordinator-crm/lead-details/${selectedLead.phone}`);
      setStudentDetails(res.data);
    } catch (error) {
      // silent
    }
    setLoading(false);
  };

  const handleGhostLogin = async () => {
    if (!window.confirm(`Are you sure you want to log in as ${studentDetails?.student?.firstName || 'this student'}?`)) return;
    try {
      toast.loading("Initiating Ghost Login...", { id: "ghost" });
      const res = await axios.post('/admin/ghost-login', { studentId: studentDetails.student.id });
      if (res.data.token) {
        const currentToken = localStorage.getItem('token');
        const currentUser = localStorage.getItem('user');
        setOriginalAdminSession({ token: currentToken, user: currentUser });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.user));
        setIframePos({ x: window.innerWidth / 2 - 450, y: window.innerHeight / 2 - 300 });
        setGhostIframe('/student/dashboard');
        toast.success("Ghost Login Active!", { id: "ghost" });
      }
    } catch (error) {
      toast.error("Ghost login failed.", { id: "ghost" });
    }
  };

  const closeGhostLogin = () => {
    if (originalAdminSession) {
      localStorage.setItem('token', originalAdminSession.token);
      localStorage.setItem('user', originalAdminSession.user);
    }
    setGhostIframe(null);
    toast.success("Restored Admin Session.");
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/coordinator-crm/reset-password', { studentId: studentDetails.student.id, newPassword });
      toast.success("Password successfully reset!");
      setLastResetPassword(newPassword);
    } catch (error) {
      toast.error("Password reset failed.");
    }
  };

  const handleAllocateBatch = async () => {
    if (!selectedBatchId) return toast.error("Please select a batch to allocate");
    try {
      setAllocating(true);
      const token = localStorage.getItem('token');
      await axios.post('/coordinator-crm/leads/update-batch', {
        leadId: selectedLead.id,
        batchId: selectedBatchId
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Lead successfully allocated to batch!");
      if (onBatchAssigned) {
        onBatchAssigned(selectedLead.id, parseInt(selectedBatchId));
      }
    } catch (error) {
      toast.error("Failed to allocate batch.");
    } finally {
      setAllocating(false);
    }
  };

  const handleOwnerChange = async (newOwnerId) => {
    if (!canAssign) return;
    const previous = selectedOwnerId;
    const ownerObj = coordinators.find(c => String(c.id) === String(newOwnerId));
    const label = newOwnerId ? `${ownerObj?.firstName || 'this coordinator'}` : 'nobody (unassigned)';
    if (!window.confirm(`Re-assign ${selectedLead?.name || selectedLead?.phone} to ${label}?`)) return;
    setSelectedOwnerId(newOwnerId);
    setIsAssigningOwner(true);
    try {
      const token = localStorage.getItem('token');
      // Only THIS lead — bulk-action works on the exact lead ids sent
      await axios.post('/coordinator-crm/leads/bulk-action', newOwnerId
        ? { action: 'ASSIGN', staffId: newOwnerId, leadIds: [selectedLead.id] }
        : { action: 'UNASSIGN', leadIds: [selectedLead.id] },
      { headers: { Authorization: `Bearer ${token}` } });
      toast.success(newOwnerId ? `Assigned to ${ownerObj?.firstName || 'coordinator'}` : 'Owner removed');
      if (selectedLead) {
        selectedLead.assignedTo = newOwnerId ? parseInt(newOwnerId) : null;
        selectedLead.assignedUser = ownerObj || null;
      }
    } catch (e) {
      setSelectedOwnerId(previous);
      toast.error(e.response?.data?.error || "Failed to re-assign owner");
    } finally {
      setIsAssigningOwner(false);
    }
  };

  const handleBlockConfirm = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post('/coordinator-crm/leads/block', {
        phone: selectedLead?.phone,
        reason: blockReason || 'Customer blocked by staff'
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Contact has been blocked");
      if (selectedLead) selectedLead.isBlocked = true;
      setShowBlockModal(false);
    } catch (e) {
      toast.error("Failed to block contact");
    }
  };

  const displayName = selectedLead?.name || selectedLead?.phone || 'Customer';
  const avatarInitials = getInitials(selectedLead?.name, selectedLead?.phone);
  const avatarColor = getAvatarColor(displayName);
  const currentAvatarUrl = resolveAvatarUrl(
    studentDetails?.student?.image || selectedLead?.avatar || selectedLead?.image,
    selectedLead?.phone,
    axios.defaults.baseURL
  );

  const assignedCoordinator = coordinators.find(c => String(c.id) === String(selectedOwnerId)) || selectedLead?.assignedUser;

  return (
    <div className="w-[280px] lg:w-[300px] xl:w-[320px] h-full bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl flex flex-col shrink-0 overflow-hidden border border-slate-200 dark:border-white/10 shadow-xl relative select-none transition-colors">
      
      {/* 1. HEADER (✕ Contact Info) */}
      <div className="p-3 flex items-center justify-between border-b border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-slate-900/90 shrink-0">
        <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
          Contact Info
        </h3>
        <button 
          onClick={() => onClose?.()}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
          title="Close Contact Info"
        >
          <X size={15} />
        </button>
      </div>

      {/* SCROLLABLE BODY */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 space-y-4 text-slate-700 dark:text-slate-200">
        
        {/* 2. PROFILE HERO (Avatar, Name, Phone, Subtitle) */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-2.5">
            {currentAvatarUrl ? (
              <img 
                src={currentAvatarUrl} 
                alt={displayName} 
                className="w-20 h-20 rounded-2xl object-cover shadow-lg border-2 border-slate-200 dark:border-white/10"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.nextElementSibling) {
                    e.currentTarget.nextElementSibling.classList.remove('hidden');
                  }
                }}
              />
            ) : null}
            <div className={`${currentAvatarUrl ? 'hidden ' : ''}w-20 h-20 rounded-2xl ${avatarColor.bg} text-white font-extrabold text-2xl flex items-center justify-center border border-white/10 shadow-lg`}>
              {avatarInitials}
            </div>
          </div>

          <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
            {displayName}
          </h2>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
            {selectedLead?.phone}
          </p>
          <p className="text-[11px] text-emerald-600 dark:text-emerald-400/90 font-semibold mt-1">
            • Active Free Seminar Lead
          </p>
        </div>
        {/* WEB REGISTRATION — is this WhatsApp number registered on the website? */}
        {loading && !studentDetails ? (
          <div className="h-24 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
        ) : studentDetails?.isEnrolled && studentDetails?.student ? (
          <div className="rounded-2xl border border-sky-200 dark:border-sky-500/20 bg-gradient-to-br from-sky-50 to-white dark:from-sky-500/10 dark:to-transparent p-3 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                <CheckCircle2 size={12} /> Registered on web
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${studentDetails.hasApprovedPayment ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : studentDetails.hasPendingPayment ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>
                {studentDetails.hasApprovedPayment ? 'Paid student' : studentDetails.hasPendingPayment ? 'Payment pending' : 'No payment yet'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              {(() => {
                const webPic = resolveAvatarUrl(studentDetails.student.image, selectedLead?.phone, axios.defaults.baseURL);
                return webPic
                  ? <img src={webPic} alt="" className="w-12 h-12 rounded-xl object-cover border border-white shadow" />
                  : <div className={`w-12 h-12 rounded-xl ${avatarColor.bg} text-white font-bold flex items-center justify-center`}>{getInitials(`${studentDetails.student.firstName} ${studentDetails.student.lastName || ''}`)}</div>;
              })()}
              <div className="min-w-0 text-left">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{studentDetails.student.firstName} {studentDetails.student.lastName}</div>
                <div className="text-[11px] text-slate-500 truncate">{studentDetails.student.phone}{studentDetails.student.city ? ` · ${studentDetails.student.city}` : ''}</div>
                {selectedLead?.name && selectedLead.name !== `${studentDetails.student.firstName} ${studentDetails.student.lastName}`.trim() && (
                  <div className="text-[10.5px] text-slate-400 truncate">WhatsApp name: {selectedLead.name}</div>
                )}
              </div>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Enrolled programmes</div>
              {(studentDetails.uniqueEnrollments || []).length === 0 ? (
                <div className="text-[11px] text-slate-500">Not enrolled in any programme yet</div>
              ) : (
                <div className="space-y-1.5">
                  {studentDetails.uniqueEnrollments.map((en, i) => (
                    <div key={i} className="p-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-100 dark:border-white/5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-bold text-slate-800 dark:text-slate-100 truncate">{en.batchName}</span>
                        <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${en.status === 1 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'}`}>
                          {en.status === 1 ? 'Active' : 'Pending'}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-slate-500 truncate">{en.businessName} · {en.groupName} · {en.classTypeName}</div>
                      {en.courses?.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {en.courses.map(c => <span key={c.id} className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">{c.name}</span>)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button type="button" onClick={handleGhostLogin} className="dark-preserve flex-1 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-semibold">Ghost login</button>
              <button type="button" onClick={() => setShowResetModal(true)} className="flex-1 py-1.5 bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white rounded-lg text-[11px] font-semibold">Reset password</button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 p-3 text-center">
            <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Not registered on the website</div>
            <div className="text-[10.5px] text-slate-500 mt-0.5">No web account uses this WhatsApp number yet.</div>
          </div>
        )}


        {/* 3. FOUR QUICK ACTION CIRCULAR BUTTONS (Call, Owner, Label, Block) */}
        <div className="grid grid-cols-4 gap-2 pt-1 border-t border-b border-slate-200/80 dark:border-white/5 py-3">
          {/* Call */}
          <button 
            type="button"
            onClick={() => {
              if (startOutboundCall) {
                startOutboundCall({ 
                  lead: selectedLead, 
                  businessId: selectedLead?.batch?.businessId || selectedBusiness, 
                  campaignType: 'FREE_SEMINAR' 
                });
              } else {
                toast.success(`Dialing ${selectedLead?.phone}...`);
              }
            }}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-slate-800/60 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:border-emerald-500 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors shadow-2xs">
              <Phone size={15} />
            </div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
              Call
            </span>
          </button>

          {/* Owner */}
          <button 
            type="button"
            disabled={!canAssign}
            title={canAssign ? 'Re-assign owner' : 'Only managers can re-assign'}
            onClick={() => document.getElementById('owner-select-field')?.focus()}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-slate-800/60 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:border-blue-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors shadow-2xs">
              <User size={15} />
            </div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400">
              Owner
            </span>
          </button>

          {/* Label */}
          <button 
            type="button"
            onClick={() => setShowAddLabel(prev => !prev)}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-slate-800/60 flex items-center justify-center text-slate-700 dark:text-slate-300 group-hover:border-amber-500 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors shadow-2xs">
              <Tag size={15} />
            </div>
            <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 group-hover:text-amber-600 dark:group-hover:text-amber-400">
              Label
            </span>
          </button>

          {/* Block */}
          <button 
            type="button"
            onClick={() => setShowBlockModal(true)}
            className="flex flex-col items-center gap-1.5 group cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl border border-rose-300 bg-rose-50 dark:border-rose-500/20 dark:bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400 group-hover:bg-rose-100 dark:group-hover:bg-rose-500/20 transition-colors shadow-2xs">
              <Ban size={15} />
            </div>
            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              Block
            </span>
          </button>
        </div>

        {/* 4. MEDIA, LINKS AND DOCUMENTS SECTION */}
        <div className="space-y-1.5">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Media, Links and Documents
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            No media shared yet
          </p>
        </div>

        {/* 5. ABOUT AND PHONE NUMBER SECTION */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-white/5">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            About and Phone
          </h4>
          <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">
            {selectedLead?.phone} <span className="text-emerald-600 dark:text-emerald-400 text-[11px] font-semibold">• Free Seminar</span>
          </p>
        </div>

        {/* 6. CUSTOMER OWNER SECTION */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-white/5">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Customer Owner
          </h4>
          {!canAssign ? (
            <div className="w-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 rounded-xl p-2.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              {assignedCoordinator ? `${assignedCoordinator.firstName} ${assignedCoordinator.lastName || ''}` : 'Unassigned'}
            </div>
          ) : (
          <select 
            id="owner-select-field"
            value={selectedOwnerId}
            onChange={(e) => handleOwnerChange(e.target.value)}
            disabled={isAssigningOwner}
            className="w-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-white/10 rounded-xl p-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 outline-none focus:border-emerald-500/60 cursor-pointer"
          >
            <option value="" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-400">Unassigned (No Owner)</option>
            {coordinators.map(c => (
              <option key={c.id} value={c.id} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-200">
                {c.firstName} {c.lastName || ''}
              </option>
            ))}
          </select>
          )}
          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            The assigned coordinator handles calls and chats with this student.
          </p>
        </div>

        {/* 7. OWNER HISTORY SECTION */}
        <div className="space-y-1 pt-2 border-t border-slate-200/80 dark:border-white/5">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Owner History
          </h4>
          <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
            {assignedCoordinator ? `Assigned to ${assignedCoordinator.firstName} ${assignedCoordinator.lastName || ''}` : 'Unassigned'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {assignedCoordinator ? 'Inquiry allocated via round robin' : 'Pending coordinator assignment'}
          </p>
        </div>

        {/* 8. LABELS SECTION */}
        <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-white/5">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">
              Labels
            </h4>
            <button 
              onClick={() => setShowAddLabel(prev => !prev)}
              className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
            >
              <Plus size={12} /> Add
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {labels.map((lbl, idx) => (
              <span key={idx} className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-full text-[10px] font-semibold">
                {lbl}
              </span>
            ))}
          </div>

          {showAddLabel && (
            <div className="flex items-center gap-1.5 mt-2">
              <input 
                type="text" 
                value={newLabelInput}
                onChange={(e) => setNewLabelInput(e.target.value)}
                placeholder="New tag label..."
                className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-white/10 rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500/60"
              />
              <button 
                onClick={() => {
                  if (newLabelInput.trim()) {
                    setLabels(prev => [...prev, newLabelInput.trim()]);
                    setNewLabelInput('');
                    setShowAddLabel(false);
                    toast.success("Label added");
                  }
                }}
                className="px-2.5 py-1 bg-emerald-500 text-slate-950 font-bold rounded-lg text-xs cursor-pointer"
              >
                Add
              </button>
            </div>
          )}
        </div>

        {/* 9. ACTIVITY HISTORY & WHATSAPP CALL PERMISSION */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-white/5">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white">
            Activity & Permissions
          </h4>
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400 text-[11px]">WhatsApp Call Permission</span>
            <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/20 px-2 py-0.5 rounded-full flex items-center gap-1">
              <CheckCircle2 size={10} /> {selectedLead?.isBlocked ? 'Blocked' : 'Active'}
            </span>
          </div>
        </div>

        {/* 10. FREE SEMINAR BATCH ALLOCATION (Preserved Power Feature) */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-white/10 rounded-xl space-y-2.5">
          <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <FaGraduationCap className="text-emerald-600 dark:text-emerald-400" /> Free Seminar Batch Allocation
          </h4>
          <select 
            value={selectedBatchId}
            onChange={(e) => setSelectedBatchId(e.target.value)}
            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white rounded-lg p-2 text-xs outline-none focus:border-emerald-500/60"
          >
            <option value="" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-400">Select Target Batch...</option>
            {batches.map(b => (
              <option key={b.id} value={b.id} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">{b.name}</option>
            ))}
          </select>
          <button 
            type="button"
            onClick={handleAllocateBatch}
            disabled={allocating || !selectedBatchId}
            className="w-full py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-md shadow-emerald-500/20 cursor-pointer"
          >
            {allocating ? 'Allocating...' : 'Allocate to Batch'}
          </button>
        </div>

      </div>

      {/* BLOCK CONFIRMATION MODAL */}
      {showBlockModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-5 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-rose-600 flex items-center gap-1.5">
                <Ban size={15} /> Block Contact
              </h3>
              <button onClick={() => setShowBlockModal(false)} className="text-slate-400 hover:text-slate-600"><X size={15} /></button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
              Are you sure you want to block <span className="font-bold">{selectedLead?.phone}</span>? All automated and manual outbound messages will be halted.
            </p>
            <input 
              type="text"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Reason for blocking..."
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white outline-none focus:border-rose-500 mb-4"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowBlockModal(false)} className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button onClick={handleBlockConfirm} className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold">Block Contact</button>
            </div>
          </div>
        </div>
      )}

      {/* GHOST LOGIN MODAL */}
      {ghostIframe && createPortal(
        <div 
          className="fixed z-9999 bg-slate-950 border-2 border-indigo-500/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
          style={{ width: '900px', height: '600px', left: `${iframePos.x}px`, top: `${iframePos.y}px` }}
        >
          <div className="bg-indigo-900/40 p-2.5 flex items-center justify-between border-b border-indigo-500/30">
            <span className="text-xs font-bold text-indigo-300">Ghost Session: {studentDetails?.student?.firstName}</span>
            <button onClick={closeGhostLogin} className="p-1 text-slate-400 hover:text-white"><X size={14} /></button>
          </div>
          <iframe src={ghostIframe} className="w-full h-full border-0" title="Ghost Session" />
        </div>,
        document.body
      )}

      {/* RESET PASSWORD MODAL */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <form onSubmit={handleResetPassword} className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-5 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <h3 className="font-bold text-sm text-slate-800 dark:text-white mb-2">Reset Password</h3>
            <p className="text-xs text-slate-500 mb-3">Enter a new password for {studentDetails?.student?.firstName}</p>
            <input 
              type="text" 
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password" 
              className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs mb-4"
              required
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowResetModal(false)} className="px-3 py-1.5 text-xs text-slate-500">Cancel</button>
              <button type="submit" className="px-3.5 py-1.5 bg-[#00a884] text-white rounded-xl text-xs font-semibold">Reset</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
