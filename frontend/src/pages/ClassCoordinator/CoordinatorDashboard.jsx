import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import ContactSidebar from '../../components/CoordinatorCRM/ContactSidebar';
import ChatArea from '../../components/CoordinatorCRM/ChatArea';
import RightSidePanel from '../../components/CoordinatorCRM/RightSidePanel';
import CallCampaignModule from '../../components/CoordinatorCRM/CallCampaignModule';
import CoordinatorOverview from '../../components/CoordinatorCRM/CoordinatorOverview';
import DedicatedCoordinatorOverview from '../../components/CoordinatorCRM/DedicatedCoordinatorOverview';
import MissedCallsNavButton from '../../components/common/MissedCallsNavButton';
import AgentStatusDropdown from '../../components/CoordinatorCRM/AgentStatusDropdown';
import WhatsAppBusinessNumberBadge from '../../components/common/WhatsAppBusinessNumberBadge';
import { FaWhatsapp, FaHeadset, FaFilter, FaChartBar, FaRobot, FaPowerOff, FaUsers, FaRandom, FaCheckSquare } from 'react-icons/fa';
import { LayoutDashboard, Eye } from 'lucide-react';
import axios from '../../api/axios';
import toast from 'react-hot-toast';
import useLocalStorageState from '../../hooks/useLocalStorageState';
import AutoAssignRulesModal from '../../components/CoordinatorCRM/AutoAssignRulesModal';
import BulkAssignModal from '../../components/CoordinatorCRM/BulkAssignModal';
import StaffCampaignExecution from '../../components/CoordinatorCRM/StaffCampaignExecution';
import ManagerCampaignStats from '../../components/CoordinatorCRM/ManagerCampaignStats';

export default function CoordinatorDashboard({ loggedInUser }) {
  const location = useLocation();
  const [user, setUser] = useState(null);
  
  const [activeMode, setActiveMode] = useState(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const modeParam = searchParams.get('mode');
    if (modeParam === 'CALL_CAMPAIGN') return 'CALL_CAMPAIGN';
    if (modeParam === 'STATS') return 'STATS';
    if (modeParam === 'GHOST') return 'GHOST';
    return window.location.pathname.includes('/workspace/crm') ? 'CRM' : 'OVERVIEW';
  });

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const modeParam = searchParams.get('mode');
    if (modeParam === 'CALL_CAMPAIGN') {
       setActiveMode('CALL_CAMPAIGN');
    } else if (modeParam === 'STATS') {
       setActiveMode('STATS');
    } else if (modeParam === 'GHOST') {
       setActiveMode('GHOST');
    } else {
       const isCrmPath = location.pathname.includes('/workspace/crm');
       setActiveMode(isCrmPath ? 'CRM' : 'OVERVIEW');
    }
  }, [location.pathname, location.search]);

  const [selectedLead, setSelectedLead] = useState(null);
  const [redirectLead, setRedirectLead] = useState(null);
  const [showRightPanel, setShowRightPanel] = useState(true);
  
  const handleRedirectToCampaign = (lead) => {
    setRedirectLead(lead);
    setActiveMode('CALL_CAMPAIGN');
  };
  
  const [businesses, setBusinesses] = useState([]);
  const [batches, setBatches] = useState([]);
  
  const [selectedBusiness, setSelectedBusiness] = useLocalStorageState('freeSem_selectedBusiness', '');
  const [selectedBatch, setSelectedBatch] = useLocalStorageState('freeSem_selectedBatch', '');

  const [isFollowUpOn, setIsFollowUpOn] = useState(false);

  // Coordinator toolbar states (Moved from Contact Sidebar)
  const [coordinators, setCoordinators] = useState([]);
  const [staffFilter, setStaffFilter] = useState('');
  const [leadsCount, setLeadsCount] = useState(0);
  const [dashboardLeads, setDashboardLeads] = useState([]);
  const [checkedLeads, setCheckedLeads] = useState([]);
  const [selectMode, setSelectMode] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showBulkAssignModal, setShowBulkAssignModal] = useState(false);
  const [ghostStaffId, setGhostStaffId] = useState('');

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try { setUser(JSON.parse(storedUser)); } catch(e) {}
    } else {
      setUser({ role: 'SYSTEM_ADMIN' }); 
    }
    fetchBusinessesAndBatches();
    fetchFollowUpStatus();
  }, []);

  const fetchBusinessesAndBatches = async () => {
    try {
      const res = await axios.get('/admin/manager/batches-full');
      const allBatches = res.data;
      setBatches(allBatches);
      
      const uniqueBiz = [];
      const bizMap = new Map();
      allBatches.forEach(b => {
        if (b.business && !bizMap.has(b.business.id)) {
          bizMap.set(b.business.id, true);
          uniqueBiz.push(b.business);
        }
      });
      setBusinesses(uniqueBiz);
      if (!selectedBusiness && uniqueBiz.length > 0) {
        setSelectedBusiness(String(uniqueBiz[0].id));
      }
    } catch (err) { console.error("Error fetching dropdown data:", err); }
  };

  const fetchFollowUpStatus = async () => {
    try {
      const res = await axios.get('/coordinator-crm/followup-status');
      setIsFollowUpOn(res.data.isOn);
    } catch (error) { console.error("Failed to load follow-up status"); }
  };

  const handleToggleFollowUp = async () => {
    const newStatus = !isFollowUpOn;
    setIsFollowUpOn(newStatus);
    try {
      await axios.post('/coordinator-crm/toggle-followup', { isOn: newStatus });
      if (newStatus) toast.success("Auto Follow-Up Engine STARTED!", { icon: '🚀' });
      else toast.error("Auto Follow-Up Engine STOPPED!", { icon: '🛑' });
    } catch (error) {
      setIsFollowUpOn(!newStatus); 
      toast.error("Failed to update status");
    }
  };

  const rawRole = user?.role || JSON.parse(localStorage.getItem('user'))?.role || '';
  const userRole = rawRole.toUpperCase().replace(/ /g, '_'); 
  const isAdmin = ['SYSTEM_ADMIN', 'DIRECTOR'].includes(userRole);
  const isManager = ['SYSTEM_ADMIN', 'DIRECTOR', 'MANAGER', 'SUPER', 'ASS_MANAGER'].includes(userRole);

  const fetchCoordinators = async () => {
    try {
      const token = localStorage.getItem('token');
      const staffRes = await axios.get('/admin/staff', { headers: { Authorization: `Bearer ${token}` } });
      let coords = (staffRes.data || []).filter(s => {
        const role = String(s.role || '').toUpperCase();
        const dept = String(s.department || '').toUpperCase();
        return dept.includes('COORDINAT') || role.includes('COORDINAT') || role.includes('CALLER') || role.includes('STAFF');
      });
      if (selectedBusiness && selectedBusiness !== 'ALL') {
        const curBiz = businesses.find(b => String(b.id) === String(selectedBusiness));
        const bizName = curBiz?.name || '';
        coords = coords.filter(c => {
          const cBizList = String(c.businessType || '').toLowerCase().split(',').map(b => b.trim());
          const selBizId = String(selectedBusiness).toLowerCase().trim();
          const selBizName = String(bizName).toLowerCase().trim();
          return cBizList.includes('all') || cBizList.includes(selBizId) || cBizList.some(biz => biz.includes(selBizName)) || String(c.businessId) === String(selectedBusiness);
        });
      }
      setCoordinators(coords);
      if (coords.length > 0 && !ghostStaffId) {
        setGhostStaffId(String(coords[0].id));
      }
    } catch (err) {
      console.error("Failed to load coordinators", err);
    }
  };

  useEffect(() => {
    fetchCoordinators();
  }, [selectedBusiness, businesses]);

  const displayBusinesses = React.useMemo(() => {
    if (isAdmin) return businesses;
    const userBizList = user?.businessType 
      ? String(user.businessType).split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
      : [];
    const userBizId = user?.businessId ? String(user.businessId) : null;

    const matched = businesses.filter(biz => {
      const isManagerOf = (biz.head_manager_id && String(biz.head_manager_id) === String(user?.id)) ||
                          (biz.ass_manager_id && String(biz.ass_manager_id) === String(user?.id));
      const matchesId = userBizId && String(biz.id) === userBizId;
      const matchesType = userBizList.some(b => 
        b === String(biz.id) ||
        b === biz.name.toLowerCase().trim() ||
        biz.name.toLowerCase().trim().includes(b) ||
        b.includes(biz.name.toLowerCase().trim())
      );
      return isManagerOf || matchesId || matchesType;
    });

    return matched.length > 0 ? matched : businesses;
  }, [businesses, isAdmin, user]);

  useEffect(() => {
    if (displayBusinesses.length > 0) {
      const isValid = displayBusinesses.some(b => String(b.id) === String(selectedBusiness));
      if (!selectedBusiness || !isValid) {
        setSelectedBusiness(String(displayBusinesses[0].id));
      }
    } else if (selectedBusiness !== '') {
      setSelectedBusiness('');
    }
  }, [displayBusinesses, selectedBusiness, setSelectedBusiness]);

  const displayBatches = selectedBusiness 
    ? batches.filter(b => b.businessId === parseInt(selectedBusiness))
    : batches;

  const needsToSelectBusiness = (isAdmin || isManager) && !selectedBusiness;

  const isCrm = activeMode === 'CRM';

  return (
    <div className={`flex flex-col text-slate-800 dark:text-slate-300 ${isCrm ? 'h-[calc(100vh-125px)] max-h-[calc(100vh-125px)] overflow-hidden gap-2.5' : 'h-full gap-4 animate-fade-in-up'}`}>
      
      {true && (
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-2 bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl p-2 px-3 rounded-2xl border border-slate-200 dark:border-white/10 shadow-xl shrink-0 relative z-50 transition-colors">
        
        {/* Left Side: Branding + WA Badge + Action Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-2 mr-0.5 shrink-0">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-sm ${
              isCrm ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 shadow-emerald-500/20' : 'bg-blue-500/15 border border-blue-500/30 text-blue-600 dark:text-blue-400 shadow-blue-500/20'
            }`}>
              {isCrm ? <FaWhatsapp size={17} /> : <FaChartBar size={17} />}
            </div>
            <span className="text-xs sm:text-sm font-black tracking-wider text-slate-900 dark:text-white uppercase whitespace-nowrap">
              {isCrm ? 'FREE SEMINAR CRM' : activeMode === 'STATS' ? 'FREE SEM CAMPAIGN STATS' : 'COORDINATOR DASHBOARD'}
            </span>
          </div>

          {selectedBusiness && selectedBusiness !== 'ALL' && (
            <>
              <div className="w-px h-4 bg-slate-200 dark:bg-white/10 hidden sm:block"></div>
              <WhatsAppBusinessNumberBadge businessId={selectedBusiness} campaignType="FREE_SEMINAR" />
            </>
          )}

          <div className="w-px h-5 bg-slate-200 dark:bg-white/10 mx-0.5 hidden md:block"></div>

          <AgentStatusDropdown />
          <MissedCallsNavButton />

          {/* MOVED FROM SIDEBAR TO TOP BAR: Coordinator filter + Rules + Bulk assign */}
          {isCrm && isManager && (
            <div className="flex items-center gap-1.5 ml-1">
              <div className="w-px h-4 bg-slate-200 dark:bg-white/10 hidden sm:block"></div>

              <div className="flex items-center gap-1 bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-2 py-1 shadow-inner">
                <FaUsers size={12} className="text-slate-400 shrink-0" />
                <select
                  value={staffFilter}
                  onChange={(e) => setStaffFilter(e.target.value)}
                  className="bg-transparent text-xs font-semibold text-slate-800 dark:text-slate-200 outline-none cursor-pointer hover:text-emerald-500 max-w-[155px] truncate"
                  title="Filter by coordinator"
                >
                  <option value="" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-200">
                    All coordinators {leadsCount ? `(${leadsCount})` : ''}
                  </option>
                  {coordinators.map(c => (
                    <option key={c.id} value={c.id} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-200">
                      {c.firstName} {c.lastName || ''}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setShowRulesModal(true)}
                title="Auto-assign rules"
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-500/20 hover:bg-violet-100 dark:hover:bg-violet-500/20 flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <FaRandom size={11} /> Rules
              </button>

              <button
                type="button"
                onClick={() => setSelectMode(m => !m)}
                title={selectMode ? "Exit checkbox selection mode" : "Toggle checkbox selection in sidebar"}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer ${
                  selectMode
                    ? 'text-white bg-emerald-600 border border-emerald-500 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-500/30'
                    : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:bg-slate-200 dark:hover:bg-white/10'
                }`}
              >
                <FaCheckSquare size={11} className={selectMode ? 'text-white' : 'text-emerald-500'} />
                <span>{selectMode ? (checkedLeads.length > 0 ? `${checkedLeads.length} Selected` : 'Cancel Select') : 'Select Mode'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowBulkAssignModal(true)}
                title="Bulk assign leads by order or selection"
                className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20 flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <FaUsers size={11} /> Bulk assign {checkedLeads.length > 0 ? `(${checkedLeads.length})` : ''}
              </button>
            </div>
          )}
        </div>

        {/* Right Side: Filters Group */}
        <div className="flex items-center gap-1.5 shrink-0 ml-auto relative">
          <div className="h-9 inline-flex items-center gap-1 bg-slate-100 dark:bg-black/40 border border-slate-200 dark:border-white/10 rounded-xl px-2 shadow-inner">
            <FaFilter className="text-slate-400 shrink-0" size={10} />
            
            <select 
              value={selectedBusiness}
              onChange={(e) => { setSelectedBusiness(e.target.value); setSelectedBatch(''); }}
              className="bg-transparent text-slate-800 dark:text-slate-200 text-xs font-bold outline-none cursor-pointer hover:text-emerald-600 dark:hover:text-white border-0 py-1 max-w-[130px] sm:max-w-[150px] truncate"
            >
              {displayBusinesses.length > 1 && <option value="" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-200">Select Business (All)</option>}
              {displayBusinesses.map(biz => <option key={biz.id} value={biz.id} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-200">{biz.name}</option>)}
            </select>

            <div className="w-px h-3.5 bg-slate-200 dark:bg-white/10"></div>

            <select 
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="bg-transparent text-slate-800 dark:text-slate-200 text-xs font-bold outline-none cursor-pointer hover:text-emerald-600 dark:hover:text-white border-0 py-1 max-w-[125px] sm:max-w-[145px] truncate"
            >
              <option value="" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-200">Select Batch (All)</option>
              {displayBatches.map(b => <option key={b.id} value={b.id} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-200">{b.name}</option>)}
            </select>
          </div>
        </div>
      </div>
      )}

      {/* Main Content Area */}
      {needsToSelectBusiness ? (
        <div className="flex-1 bg-[#1a2430] rounded-2xl flex flex-col items-center justify-center text-slate-500 shadow-xl border border-white/5 animate-fade-in-up">
          <FaFilter className="text-6xl text-slate-600 mb-4 opacity-50" />
          <h2 className="text-xl font-semibold text-slate-300">Select a Business to Start</h2>
          <p className="text-sm mt-1">Please select a business from the top dropdown filter to load the data.</p>
        </div>
      ) : activeMode === 'OVERVIEW' ? (
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
            {!isAdmin && !isManager ? (
               <DedicatedCoordinatorOverview selectedBusiness={selectedBusiness} selectedBatch={selectedBatch} />
            ) : (
               <CoordinatorOverview 
                 loggedInUser={user} 
                 setActiveMode={setActiveMode} 
                 selectedBusiness={selectedBusiness} 
                 selectedBatch={selectedBatch} 
               />
            )}
        </div>
      ) : activeMode === 'CRM' ? (
        <div className="flex-1 min-h-0 flex gap-3 overflow-hidden">
          <ContactSidebar 
            activeMode={activeMode} 
            selectedLead={selectedLead} 
            setSelectedLead={(lead) => {
              setSelectedLead(lead);
              if (lead) setShowRightPanel(true);
            }}
            filters={{ selectedBusiness, selectedBatch }}
            onRedirectToCampaign={handleRedirectToCampaign}
            staffFilter={staffFilter}
            setStaffFilter={setStaffFilter}
            onLeadsLoaded={(loadedLeads) => {
              setDashboardLeads(loadedLeads || []);
              setLeadsCount(loadedLeads?.length || 0);
            }}
            onCoordinatorsLoaded={(coords) => {
              if (coords && coords.length > 0) setCoordinators(coords);
            }}
            selectMode={selectMode}
            setSelectMode={setSelectMode}
            checkedLeads={checkedLeads}
            setCheckedLeads={setCheckedLeads}
            onOpenBulkModal={() => setShowBulkAssignModal(true)}
          />

          {selectedLead ? (
            <>
              <ChatArea 
                selectedLead={selectedLead} 
                businessId={selectedBusiness} 
                onClose={() => setSelectedLead(null)}
                showRightPanel={showRightPanel}
                setShowRightPanel={setShowRightPanel}
              />
              {showRightPanel && (
                <RightSidePanel 
                  selectedLead={selectedLead} 
                  activeMode={activeMode} 
                  selectedBusiness={selectedBusiness} 
                  availableBatches={displayBatches}
                  onClose={() => setShowRightPanel(false)}
                  onBatchAssigned={(leadId, batchId) => {
                    setSelectedLead(prev => prev && prev.id === leadId ? { ...prev, batchId } : prev);
                  }}
                />
              )}
            </>
          ) : (
            <div className="flex-1 bg-slate-900/60 backdrop-blur-xl rounded-2xl flex flex-col items-center justify-center text-slate-400 border border-white/10 shadow-xl">
              <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3 shadow-lg shadow-emerald-500/10">
                <FaWhatsapp className="text-4xl" />
              </div>
              <h2 className="text-base font-bold text-white">Select a lead to start</h2>
              <p className="text-xs text-slate-400 mt-0.5">Choose a contact from the left panel</p>
            </div>
          )}
        </div>
      ) : activeMode === 'GHOST' ? (
        <div className="flex-1 flex flex-col gap-3 min-h-0 overflow-hidden">
          <div className="bg-white/80 dark:bg-slate-900/60 backdrop-blur-xl p-3 px-4 rounded-2xl border border-indigo-500/30 shadow-xl flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-black">
                <Eye size={18} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">
                    Ghost Mode Call Campaign
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-500/20 text-indigo-400 border border-indigo-500/40">
                    Staff-wise Live View
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Inspect any coordinator's exact Call Campaign tiles, tables, and phase workflow
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Viewing Staff:</span>
              <select
                value={ghostStaffId}
                onChange={(e) => setGhostStaffId(e.target.value)}
                className="bg-slate-100 dark:bg-black/50 border border-indigo-500/40 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-white outline-none focus:border-indigo-400 min-w-[200px]"
              >
                <option value="">Select Coordinator...</option>
                {coordinators.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName || ''} ({c.businessType || c.role || 'Staff'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {ghostStaffId ? (
            <div className="flex-1 min-h-0 overflow-hidden">
              <StaffCampaignExecution
                filters={{ selectedBusiness, selectedBatch }}
                ghostStaffId={ghostStaffId}
                ghostStaffName={coordinators.find(c => String(c.id) === String(ghostStaffId))?.firstName}
              />
            </div>
          ) : (
            <div className="flex-1 bg-slate-900/60 backdrop-blur-xl rounded-2xl flex flex-col items-center justify-center text-slate-400 border border-white/10 shadow-xl">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-3 shadow-lg shadow-indigo-500/10">
                <Eye className="text-3xl" />
              </div>
              <h2 className="text-base font-bold text-white">Select a Coordinator</h2>
              <p className="text-xs text-slate-400 mt-1 max-w-sm text-center">
                Choose a coordinator from the dropdown above to view their exact campaign tiles, table view, and phase progression.
              </p>
            </div>
          )}
        </div>
      ) : activeMode === 'STATS' ? (
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
          <ManagerCampaignStats filters={{ selectedBusiness, selectedBatch }} isManager={isManager} />
        </div>
      ) : activeMode === 'CALL_CAMPAIGN' ? (
        <div className="flex-1 overflow-hidden">
          <StaffCampaignExecution
            filters={{ selectedBusiness, selectedBatch }}
            redirectLead={redirectLead}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-hidden">
          <CallCampaignModule 
            loggedInUser={user} 
            filters={{ selectedBusiness, selectedBatch }} 
            setActiveMode={setActiveMode}
            setSelectedLead={setSelectedLead}
            redirectLead={redirectLead}
          />
        </div>
      )}

      {/* Auto-Assign Rules Modal */}
      {showRulesModal && (
        <AutoAssignRulesModal
          coordinators={coordinators}
          businessId={selectedBusiness}
          onClose={() => setShowRulesModal(false)}
          onSaved={() => {
            setShowRulesModal(false);
            window.dispatchEvent(new Event('refresh_leads'));
          }}
        />
      )}

      {/* Reusable Bulk Assign Modal (Order & Count + Selection) */}
      {showBulkAssignModal && (
        <BulkAssignModal
          isOpen={showBulkAssignModal}
          onClose={() => setShowBulkAssignModal(false)}
          coordinators={coordinators}
          batches={displayBatches}
          selectedBusiness={selectedBusiness}
          selectedBatch={selectedBatch}
          campaignType="FREE_SEMINAR"
          leads={dashboardLeads}
          checkedLeadIds={checkedLeads}
          onUpdateCheckedLeadIds={(ids) => setCheckedLeads(ids)}
          onOpenSidebarSelectMode={() => {
            setShowBulkAssignModal(false);
            setSelectMode(true);
            toast.success("Tick mode enabled! Select leads in the contacts sidebar.");
          }}
          onSuccess={() => {
            setCheckedLeads([]);
            window.dispatchEvent(new Event('refresh_leads'));
          }}
        />
      )}
    </div>
  );
}