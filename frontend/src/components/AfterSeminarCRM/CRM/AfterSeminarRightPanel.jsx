import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom'; 
import axios from '../../../api/axios';
import { resolveAvatarUrl } from '../../../utils/avatarUtils';
import { FaPhoneAlt, FaCheckCircle, FaTimesCircle, FaUserSecret, FaKey, FaMapMarkerAlt, FaGraduationCap, FaCreditCard, FaTimes, FaArrowsAlt, FaChevronRight, FaChevronLeft, FaLayerGroup, FaBan, FaLock } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { useCall } from '../../../contexts/CallContext';
import { getAvatarColor, getInitials } from '../../../utils/crmUiHelpers';

export default function RightSidePanel({ selectedLead, activeMode, activeBusinessId, onBatchAssigned }) {
  const { startOutboundCall } = useCall();
  const [studentDetails, setStudentDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  
  // 🔥 BATCH ALLOCATION STATE 🔥
  const [batches, setBatches] = useState([]);
  const [selectedBatchToAssign, setSelectedBatchToAssign] = useState('');
  const [isAssigningBatch, setIsAssigningBatch] = useState(false);
  const [lockedBatchesMap, setLockedBatchesMap] = useState({});

  // 🔥 DRAG AND DROP STATE 🔥
  const [iframePos, setIframePos] = useState({ x: 50, y: 50 });
  const [ghostIframe, setGhostIframe] = useState(null);
  const [originalAdminSession, setOriginalAdminSession] = useState(null);

  // 🔥 MINIMIZE STATE 🔥
  const [isMinimized, setIsMinimized] = useState(false);

  useEffect(() => {
    if (selectedLead?.phone) {
      fetchStudentData();
      setSelectedBatchToAssign(selectedLead.batchId?.toString() || '');
    } else {
      setSelectedBatchToAssign('');
    }
  }, [selectedLead, selectedLead?.batchId]);

  useEffect(() => {
    const fetchBatches = async () => {
      try {
        const res = await axios.get('/admin/manager/batches-full');
        setBatches(res.data || []);
      } catch (err) {
        console.error("Failed to load batches", err);
      }
    };

    const fetchLockStatus = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await axios.get('/after-seminar-crm/campaign-lock-status', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data?.lockedMap) {
          setLockedBatchesMap(res.data.lockedMap);
        }
      } catch (err) {
        console.error("Failed to load campaign lock map", err);
      }
    };

    fetchBatches();
    fetchLockStatus();
  }, []);

  const fetchStudentData = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/coordinator-crm/lead-details/${selectedLead.phone}`);
      setStudentDetails(res.data);
    } catch (error) {
      console.error("Error fetching student details", error);
    }
    setLoading(false);
  };

  const handleAssignBatch = async () => {
    if (!selectedBatchToAssign) return toast.error("Please select a batch first.");
    
    // Check if Open Seminar campaign for selected batch is locked
    const isLeadInOpenSem = selectedLead?.inquiryType === 'OPEN_SEMINAR' || selectedLead?.inquiryType === 'NORMAL';
    if (isLeadInOpenSem && lockedBatchesMap[selectedBatchToAssign]) {
      return toast.error("The Opening Seminar campaign for this batch is currently locked by Management. Cannot allocate leads to it.");
    }

    setIsAssigningBatch(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post('/after-seminar-crm/leads/update-batch', {
        leadId: selectedLead.id,
        batchId: selectedBatchToAssign
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      toast.success("Batch successfully assigned!");
      if (onBatchAssigned) {
        onBatchAssigned(selectedLead.id, selectedBatchToAssign);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to assign batch.");
    } finally {
      setIsAssigningBatch(false);
    }
  };

  const handleGhostLogin = async () => {
      if(!window.confirm(`Are you sure you want to log in as ${studentDetails.student.firstName}?`)) return;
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
          toast.error("Ghost login failed. Check backend route path.", { id: "ghost" });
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
          setShowResetModal(false);
          setNewPassword('');
      } catch (error) {
          toast.error("Password reset failed.");
      }
  };

  const getPaymentOption = (payment) => {
      if (!payment) return "N/A";
      let typeStr = payment.payment_type === 1 ? "Monthly" : payment.payment_type === 2 ? "Installment" : "Full Payment";
      return `${typeStr} via ${payment.method || 'Slip'}`;
  };

  const handleDragStart = (e) => {
      const startX = e.clientX;
      const startY = e.clientY;
      const startPosX = iframePos.x;
      const startPosY = iframePos.y;

      const onMouseMove = (moveEvent) => {
          setIframePos({
              x: startPosX + (moveEvent.clientX - startX),
              y: startPosY + (moveEvent.clientY - startY),
          });
      };

      const onMouseUp = () => {
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
      };

      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
  };

  // 🔥 INQUIRY TYPE CHANGER 🔥
  const handleInquiryTypeChange = async (e) => {
      const newType = e.target.value;

      // Check if trying to move to OPEN_SEMINAR when batch is locked
      if ((newType === 'OPEN_SEMINAR' || newType === 'NORMAL') && selectedLead?.batchId && lockedBatchesMap[selectedLead.batchId]) {
          return toast.error("Opening Seminar campaign for this batch is locked by Management. Cannot move lead to Open Seminar.");
      }

      const load = toast.loading(`Moving lead to ${newType}...`);
      try {
          const token = localStorage.getItem('token');
          await axios.post('/after-seminar-crm/leads/update-call', {
              leadId: selectedLead.id,
              inquiryType: newType,
              // Backend ekata yawanna ona anith values tika (Default ewa lead eke thiyena ewa yanawa update wena gaman)
              method: selectedLead.callMethod,
              status: selectedLead.callStatus,
              coordinationRound: selectedLead.coordinationRound,
              paymentIntention: selectedLead.paymentIntention,
              enrollmentStatus: selectedLead.enrollmentStatus
          }, { headers: { Authorization: `Bearer ${token}` } });
          
          toast.success(`Lead successfully moved!`, { id: load });
          setTimeout(() => window.location.reload(), 1000); // UI Refresh to update lists
      } catch (err) {
          toast.error(err.response?.data?.error || "Failed to move lead", { id: load });
      }
  };

  // 🔥 Extract Business ID from Phone and Filter Batches 🔥
  const bizMatch = selectedLead?.phone?.match(/_BIZ_(\d+)/);
  const leadBizId = activeBusinessId || (bizMatch ? bizMatch[1] : null);
  const displayBatches = leadBizId ? batches.filter(b => String(b.businessId) === String(leadBizId)) : batches;

  const currentAvatarUrl = resolveAvatarUrl(
    studentDetails?.student?.image || selectedLead?.avatar || selectedLead?.image,
    selectedLead?.phone,
    axios.defaults.baseURL
  );

  const displayName = selectedLead?.name || selectedLead?.phone || 'Contact';
  const avatarColor = getAvatarColor(displayName);
  const avatarInitials = getInitials(selectedLead?.name, selectedLead?.phone);

  return (
    <div className={`${isMinimized ? 'w-[64px]' : 'w-[280px] lg:w-[300px] xl:w-[320px]'} h-full transition-all duration-300 ease-in-out bg-white dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl flex flex-col shrink-0 overflow-hidden text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 shadow-xl relative select-none`}>
      
      {isMinimized ? (
         <div className="h-full w-full flex flex-col items-center py-5 cursor-pointer hover:bg-slate-100/60 dark:hover:bg-white/5 transition-colors group" onClick={() => setIsMinimized(false)} title="Expand Panel">
            <button className="p-2 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 group-hover:bg-emerald-500/20 rounded-full text-slate-500 group-hover:text-emerald-500 dark:text-slate-400 dark:group-hover:text-emerald-400 mb-5 transition-colors">
                <FaChevronLeft size={14} />
            </button>
            <div className="w-11 h-11 rounded-2xl border border-slate-200 dark:border-white/10 overflow-hidden shadow-md shrink-0 flex items-center justify-center">
              {currentAvatarUrl ? (
                <img 
                  src={currentAvatarUrl} 
                  alt={displayName} 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    if (e.currentTarget.nextElementSibling) {
                      e.currentTarget.nextElementSibling.classList.remove('hidden');
                    }
                  }}
                />
              ) : null}
              <div className={`${currentAvatarUrl ? 'hidden ' : ''}w-full h-full ${avatarColor.bg} text-white font-bold text-sm flex items-center justify-center`}>
                {avatarInitials}
              </div>
            </div>
         </div>
      ) : (
         <>
          {/* 1. HEADER (Contact Info + Minimize) */}
          <div className="p-3 flex items-center justify-between border-b border-slate-200 dark:border-white/10 bg-slate-50/90 dark:bg-slate-900/90 shrink-0">
            <h3 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              Contact Info
            </h3>
            <button 
              onClick={() => setIsMinimized(true)} 
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer" 
              title="Minimize Panel"
            >
               <FaChevronRight size={13}/>
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 custom-scrollbar space-y-3.5">
            {/* 2. PROFILE HERO */}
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
                {selectedLead.name || 'Unknown Lead'}
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedLead.phone}
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400/90 font-semibold mt-1">
                • Active After Seminar Lead
              </p>
              {selectedLead?.waCallPermissionStatus === 'ALLOWED' && (
                <button 
                  onClick={() => startOutboundCall && startOutboundCall({ lead: selectedLead, businessId: selectedLead?.batch?.businessId, campaignType: selectedLead?.campaignType || 'AFTER_SEMINAR' })}
                  className="w-full mt-3 py-2 px-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all active:scale-95"
                >
                  <FaPhoneAlt size={11} /> Call via WhatsApp (Allowed)
                </button>
              )}
            </div>

            {/* 3. REGISTERED ON WEB CARD */}
            {loading ? (
              <div className="h-24 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
            ) : studentDetails?.isEnrolled && studentDetails?.student ? (
              <div className="rounded-2xl border border-sky-200 dark:border-sky-500/20 bg-gradient-to-br from-sky-50 to-white dark:from-sky-500/10 dark:to-transparent p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                    <FaCheckCircle size={12} /> Registered on web
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${studentDetails.hasApprovedPayment ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' : studentDetails.hasPendingPayment ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>
                    {studentDetails.hasApprovedPayment ? 'Paid student' : studentDetails.hasPendingPayment ? 'Payment pending' : 'No payment yet'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  {(() => {
                    const webPic = resolveAvatarUrl(studentDetails.student.image, selectedLead?.phone, axios.defaults.baseURL);
                    return webPic
                      ? <img src={webPic} alt="" className="w-11 h-11 rounded-xl object-cover border border-white shadow-xs" />
                      : <div className={`w-11 h-11 rounded-xl ${avatarColor.bg} text-white font-bold flex items-center justify-center text-xs shadow-xs`}>{getInitials(`${studentDetails.student.firstName} ${studentDetails.student.lastName || ''}`)}</div>;
                  })()}
                  <div className="min-w-0 text-left">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{studentDetails.student.firstName} {studentDetails.student.lastName}</div>
                    <div className="text-[11px] text-slate-500 truncate">{studentDetails.student.phone}{studentDetails.student.city ? ` · ${studentDetails.student.city}` : ''}</div>
                  </div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">Enrolled programmes</div>
                  {(() => {
                    const uniqueEnrollments = studentDetails.student.payments?.reduce((acc, p) => {
                      const key = `${p.businessId}_${p.batchId}_${p.classType || p.group?.classType || 1}`;
                      if (!acc[key]) {
                        acc[key] = { ...p, courses: p.courses ? [...p.courses] : [] };
                      } else {
                        if(p.courses) {
                          const existingCourseIds = acc[key].courses.map(c => c.id);
                          const newCourses = p.courses.filter(c => !existingCourseIds.includes(c.id));
                          acc[key].courses = [...acc[key].courses, ...newCourses];
                        }
                      }
                      return acc;
                    }, {});
                    const enrollList = uniqueEnrollments ? Object.values(uniqueEnrollments) : [];
                    return enrollList.length === 0 ? (
                      <div className="text-[11px] text-slate-500">Not enrolled in any programme yet</div>
                    ) : (
                      <div className="space-y-1.5">
                        {enrollList.map((payment, idx) => (
                          <div key={idx} className="p-2 rounded-xl bg-white dark:bg-slate-900/60 border border-slate-100 dark:border-white/5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 truncate">{payment.batch?.name || 'Batch'}</span>
                              <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ${payment.classType === 2 || payment.group?.classType === 2 ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'}`}>
                                {payment.classType === 2 || payment.group?.classType === 2 ? 'Paper' : 'Theory'}
                              </span>
                            </div>
                            <div className="text-[10.5px] text-slate-500 truncate">{payment.business?.name}</div>
                            {payment.courses?.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1">
                                {payment.courses.map(c => <span key={c.id} className="text-[9.5px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">{c.name}</span>)}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex gap-2">
                  <button type="button" onClick={handleGhostLogin} className="flex-1 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-[11px] font-semibold transition-all">Ghost login</button>
                  <button type="button" onClick={() => setShowResetModal(true)} className="flex-1 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-lg text-[11px] font-semibold transition-all">Reset password</button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 p-3 text-center">
                <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Not registered on the website</div>
                <div className="text-[10.5px] text-slate-500 mt-0.5">No web account uses this WhatsApp number yet.</div>
              </div>
            )}

            {/* 4. LEAD STATUS */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 space-y-2.5">
              <div className="flex justify-between items-center">
                <h3 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Lead Status</h3>
                {selectedLead.isBlocked && (
                  <span className="bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[9px] font-black uppercase px-2 py-0.5 rounded border border-rose-300 dark:border-rose-500/30 flex items-center gap-1">
                    <FaBan size={8}/> Blocked
                  </span>
                )}
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Phase</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">Phase {selectedLead.phase}</span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Call Status</span>
                <span className="font-semibold capitalize text-slate-800 dark:text-slate-200">{selectedLead.callStatus}</span>
              </div>

              {/* Inquiry Tab Mover */}
              {(() => {
                const isCurrentBatchLocked = Boolean(selectedLead?.batchId && lockedBatchesMap[selectedLead.batchId]);
                return (
                  <div className="flex flex-col gap-1.5 pt-2.5 border-t border-slate-200 dark:border-white/5">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Inquiry Tab</span>
                      <select 
                        value={selectedLead.inquiryType || 'NEW_INQ'}
                        onChange={handleInquiryTypeChange}
                        className={`text-[10px] font-bold border rounded-lg px-2 py-1.5 outline-none cursor-pointer uppercase tracking-wider ${
                          isCurrentBatchLocked && (selectedLead.inquiryType === 'OPEN_SEMINAR' || selectedLead.inquiryType === 'NORMAL')
                            ? 'bg-rose-50 text-rose-700 border-rose-300 dark:bg-rose-950/60 dark:border-rose-500/50 dark:text-rose-300'
                            : 'bg-white text-slate-800 border-slate-300 dark:bg-slate-900 dark:text-emerald-400 dark:border-white/10'
                        }`}
                      >
                        <option value="NEW_INQ">New Inbox</option>
                        <option 
                          value="OPEN_SEMINAR" 
                          disabled={isCurrentBatchLocked && selectedLead.inquiryType !== 'OPEN_SEMINAR'}
                          className={isCurrentBatchLocked && selectedLead.inquiryType !== 'OPEN_SEMINAR' ? 'text-slate-400 bg-slate-100 dark:text-slate-500 dark:bg-slate-900 opacity-40' : ''}
                        >
                          {isCurrentBatchLocked && selectedLead.inquiryType !== 'OPEN_SEMINAR' ? '🔒 Open Seminar (Locked)' : 'Open Seminar'}
                        </option>
                        <option value="NORMAL">Imported (Normal)</option>
                      </select>
                    </div>
                    {isCurrentBatchLocked && (
                      <span className="text-[10px] text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1 bg-rose-50 dark:bg-rose-500/10 px-2 py-1 rounded-lg border border-rose-200 dark:border-rose-500/20">
                        <FaLock size={9} /> Open Seminar Campaign Locked for Batch
                      </span>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* 5. BATCH ALLOCATION */}
            {(() => {
              const isLeadInOpenSem = selectedLead?.inquiryType === 'OPEN_SEMINAR' || selectedLead?.inquiryType === 'NORMAL';
              const isSelectedBatchLocked = Boolean(selectedBatchToAssign && lockedBatchesMap[selectedBatchToAssign]);
              const shouldDisableAllocation = isLeadInOpenSem && isSelectedBatchLocked;

              return (
                <div className={`p-3.5 rounded-2xl border space-y-2.5 transition-all ${
                  shouldDisableAllocation ? 'bg-rose-50 dark:bg-rose-950/20 border-rose-300 dark:border-rose-500/30' : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-white/5'
                }`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      <FaLayerGroup size={10} /> Allocate to Batch
                    </h3>
                    {shouldDisableAllocation && (
                      <span className="text-[9px] font-black uppercase text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/20 px-1.5 py-0.5 rounded border border-rose-300 dark:border-rose-500/30 flex items-center gap-1">
                        <FaLock size={8} /> Locked
                      </span>
                    )}
                  </div>
                  <select 
                    value={selectedBatchToAssign} 
                    onChange={(e) => setSelectedBatchToAssign(e.target.value)}
                    className={`w-full p-2 text-xs bg-white dark:bg-slate-900 border rounded-xl outline-none transition-colors ${
                      shouldDisableAllocation 
                        ? 'border-rose-300 dark:border-rose-500/50 text-rose-600 dark:text-rose-300' 
                        : 'border-slate-300 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:border-emerald-500'
                    }`}
                  >
                    <option value="">-- Unassigned (Select Batch) --</option>
                    {displayBatches.map(b => {
                      const isLocked = Boolean(lockedBatchesMap[b.id]);
                      return (
                        <option 
                          key={b.id} 
                          value={b.id}
                          className={isLocked ? 'text-rose-600 dark:text-rose-400 bg-slate-50 dark:bg-slate-900' : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-200'}
                        >
                          {b.name} {isLocked ? '🔒 [Open Sem Locked]' : ''}
                        </option>
                      );
                    })}
                  </select>

                  {shouldDisableAllocation && (
                    <p className="text-[10px] text-rose-600 dark:text-rose-400/90 leading-snug">
                      ⚠️ Opening Seminar campaign for this batch is locked. Open Seminar lead allocations are disabled.
                    </p>
                  )}

                  <button 
                    onClick={handleAssignBatch}
                    disabled={isAssigningBatch || shouldDisableAllocation}
                    className={`w-full font-bold py-2 rounded-xl text-xs transition-all shadow-md flex items-center justify-center gap-1.5 ${
                      shouldDisableAllocation
                        ? 'bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-500 border border-slate-300 dark:border-slate-700 opacity-50 cursor-not-allowed pointer-events-none'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50'
                    }`}
                  >
                    {isAssigningBatch ? 'Saving...' : shouldDisableAllocation ? '🔒 Campaign Locked' : 'Save Batch'}
                  </button>
                </div>
              );
            })()}

            {/* 6. SECURITY & ACCESS */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-white/5 space-y-2.5">
              <h3 className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">Security & Access</h3>
              {selectedLead.isBlocked ? (
                <button 
                  onClick={async () => {
                    if (!window.confirm(`Are you sure you want to unblock ${selectedLead.phone}?`)) return;
                    try {
                      const token = localStorage.getItem('token');
                      await axios.post('/after-seminar-crm/leads/unblock', { leadId: selectedLead.id, phone: selectedLead.phone }, { headers: { Authorization: `Bearer ${token}` } });
                      selectedLead.isBlocked = false;
                      toast.success(`Unblocked ${selectedLead.phone}`);
                      setTimeout(() => window.location.reload(), 600);
                    } catch (e) {
                      toast.error("Failed to unblock");
                    }
                  }}
                  className="w-full bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white dark:bg-rose-600/20 dark:hover:bg-rose-600 dark:text-rose-400 dark:hover:text-white border border-rose-300 dark:border-rose-500/30 font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
                >
                  <FaBan size={12}/> Unblock Phone Number
                </button>
              ) : (
                <button 
                  onClick={async () => {
                    const reason = window.prompt(`Enter block reason for ${selectedLead.phone}:`, "Spam / Unwanted");
                    if (reason === null) return;
                    try {
                      const token = localStorage.getItem('token');
                      await axios.post('/after-seminar-crm/leads/block', { leadId: selectedLead.id, phone: selectedLead.phone, reason }, { headers: { Authorization: `Bearer ${token}` } });
                      selectedLead.isBlocked = true;
                      toast.success(`Blocked ${selectedLead.phone}`);
                      setTimeout(() => window.location.reload(), 600);
                    } catch (e) {
                      toast.error("Failed to block");
                    }
                  }}
                  className="w-full bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-300 dark:bg-slate-800 dark:hover:bg-rose-600/20 dark:text-slate-300 dark:hover:text-rose-400 dark:border-white/10 dark:hover:border-rose-500/30 font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-xs"
                >
                  <FaBan size={12}/> Block Phone Number
                </button>
              )}
            </div>
          </div>
         </>
      )}

      {showResetModal && (
         <div className="absolute inset-0 z-50 bg-[#0f172a]/80 backdrop-blur-sm flex items-center justify-center p-4">
             <div className="bg-white dark:bg-[#1e293b] border border-slate-200 dark:border-slate-700 rounded-2xl p-5 w-full max-w-sm shadow-2xl">
                 <div className="flex justify-between items-center mb-4 border-b border-slate-200 dark:border-slate-700 pb-2">
                     <h3 className="text-sm font-bold text-amber-600 dark:text-amber-500 flex items-center gap-2"><FaKey/> Reset Password</h3>
                     <button onClick={()=>setShowResetModal(false)} className="text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-white"><FaTimes/></button>
                 </div>
                 <form onSubmit={handleResetPassword}>
                     <input type="text" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="Enter new password" required className="w-full bg-slate-50 dark:bg-[#0f172a] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-lg p-3 mb-4 text-sm outline-none focus:border-amber-500" />
                     <button type="submit" className="w-full bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-lg text-sm shadow-lg">Confirm Reset</button>
                 </form>
             </div>
         </div>
      )}

      {ghostIframe && createPortal(
          <div className="fixed inset-0 z-[99999] pointer-events-none">
              <div 
                  className="absolute pointer-events-auto bg-white flex flex-col shadow-[0_10px_50px_rgba(0,0,0,0.5)] border border-slate-600 rounded-2xl overflow-hidden"
                  style={{
                      left: `${iframePos.x}px`,
                      top: `${iframePos.y}px`,
                      width: '1100px',
                      height: '700px',
                      resize: 'both',
                      minWidth: '400px',
                      minHeight: '300px'
                  }}
              >
                  <div 
                      onMouseDown={handleDragStart}
                      className="w-full bg-[#1e293b] border-b border-slate-700 px-4 py-3 flex justify-between items-center z-10 shrink-0 cursor-move"
                  >
                      <div className="flex items-center gap-3 pointer-events-none">
                          <div className="p-1.5 bg-emerald-500/20 rounded-lg text-emerald-400">
                              <FaArrowsAlt size={16} />
                          </div>
                          <div>
                              <h3 className="text-white font-bold text-sm">Ghost Login Active</h3>
                              <p className="text-emerald-400 text-[9px] font-bold uppercase tracking-widest">Landscape Dashboard</p>
                          </div>
                      </div>
                      <button 
                          onMouseDown={(e) => e.stopPropagation()} 
                          onClick={closeGhostLogin} 
                          className="flex items-center gap-2 bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white px-3 py-1.5 rounded-lg font-bold transition-all text-xs uppercase tracking-widest"
                      >
                          <FaTimes size={12} /> Close
                      </button>
                  </div>
                  
                  <div className="flex-1 w-full bg-[#f8fafc]">
                      <iframe src={ghostIframe} className="w-full h-full border-none" title="Ghost Login View"></iframe>
                  </div>
              </div>
          </div>,
          document.body
      )}

    </div>
  );
}