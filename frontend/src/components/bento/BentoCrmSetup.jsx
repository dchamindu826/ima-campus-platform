import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import axios from '../../api/axios';
import toast from 'react-hot-toast';
import {
  Lock,
  Unlock,
  ShieldCheck,
  Key,
  MessageSquare,
  Repeat,
  PlusCircle,
  Edit2,
  Trash2,
  Save,
  Server,
  Loader2,
  Copy,
  CheckCircle2,
  Eye,
  EyeOff,
  RefreshCw,
  ClipboardCheck,
  XCircle,
  FileText,
  Paperclip,
  Power,
  UploadCloud,
  Bot,
} from 'lucide-react';

export default function BentoCrmSetup() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Businesses State
  const [businesses, setBusinesses] = useState([]);
  const [selectedBusiness, setSelectedBusiness] = useState('');

  // Active Tab: 'FREE_SEMINAR' | 'AFTER_SEMINAR' | 'META_OTP'
  const initialTab = searchParams.get('tab') === 'after-seminar' ? 'AFTER_SEMINAR' : 'FREE_SEMINAR';
  const [activeTab, setActiveTab] = useState(initialTab);
  const [batches, setBatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // SECTION 01: AUTO REPLY STATE (ALWAYS OPEN / UNLOCKED)
  const [replies, setReplies] = useState([]);
  const [stepOrder, setStepOrder] = useState(1);
  const [newMessage, setNewMessage] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [editingReplyId, setEditingReplyId] = useState(null);
  const [savingReply, setSavingReply] = useState(false);

  // SECTION 02: WHATSAPP CREDENTIALS LOCK STATE (LOCKED WITH PASSCODE 10954)
  const [isApiUnlocked, setIsApiUnlocked] = useState(
    () => sessionStorage.getItem('sm48_wa_api_unlocked') === '10954'
  );
  const [passcode, setPasscode] = useState('');
  const [passcodeVisible, setPasscodeVisible] = useState(false);
  const [passcodeShake, setPasscodeShake] = useState(false);

  // SECTION 02: WHATSAPP API CREDENTIALS
  const [waNumId, setWaNumId] = useState('');
  const [waId, setWaId] = useState('');
  const [metaKey, setMetaKey] = useState('');
  const [metaKeyVisible, setMetaKeyVisible] = useState(false);
  const [botMode, setBotMode] = useState('OFF'); // OFF, AI_ONLY, AUTO_REPLY_ONLY, BOTH
  const [openSemActive, setOpenSemActive] = useState(false);
  const [allocatedBatch, setAllocatedBatch] = useState('');
  const [welcomeMessageText, setWelcomeMessageText] = useState('');
  const [btnAllowText, setBtnAllowText] = useState('');
  const [btnStopText, setBtnStopText] = useState('');
  const [geminiKeys, setGeminiKeys] = useState(['', '', '', '', '']);

  // Meta OTP Verification State
  const [metaOtps, setMetaOtps] = useState([]);
  const [refreshingOtps, setRefreshingOtps] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // AI Knowledge Base
  const [pdfFile, setPdfFile] = useState(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);

  // URL Query Sync
  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'after-seminar' && activeTab !== 'AFTER_SEMINAR') {
      setActiveTab('AFTER_SEMINAR');
    } else if (tabParam === 'free-seminar' && activeTab !== 'FREE_SEMINAR') {
      setActiveTab('FREE_SEMINAR');
    }
  }, [searchParams]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'FREE_SEMINAR') {
      setSearchParams({ tab: 'free-seminar' });
    } else if (tab === 'AFTER_SEMINAR') {
      setSearchParams({ tab: 'after-seminar' });
    } else {
      setSearchParams({ tab: 'meta-otp' });
    }
  };

  // Passcode Unlock for Section 02 (API Setup)
  const handleUnlockApi = (e) => {
    if (e) e.preventDefault();
    if (passcode.trim() === '10954') {
      sessionStorage.setItem('sm48_wa_api_unlocked', '10954');
      setIsApiUnlocked(true);
      setPasscode('');
      toast.success('WhatsApp API Credentials Unlocked!');
    } else {
      setPasscodeShake(true);
      toast.error('Access Denied. Incorrect passcode.');
      setTimeout(() => setPasscodeShake(false), 700);
      setPasscode('');
    }
  };

  const handleLockApi = () => {
    sessionStorage.removeItem('sm48_wa_api_unlocked');
    setIsApiUnlocked(false);
    setPasscode('');
    toast.success('WhatsApp API Setup locked.');
  };

  // Load Businesses on Mount
  useEffect(() => {
    fetchBusinesses();
  }, []);

  // Fetch Settings & Auto Replies whenever business or tab changes
  useEffect(() => {
    if (selectedBusiness) {
      if (activeTab === 'META_OTP') {
        fetchMetaOtps();
      } else {
        fetchBatches();
        fetchSettings();
        fetchReplies();
      }
    }
  }, [selectedBusiness, activeTab]);

  const fetchBusinesses = async () => {
    try {
      const res = await axios.get('/admin/businesses');
      setBusinesses(res.data || []);
      if (res.data && res.data.length > 0 && !selectedBusiness) {
        setSelectedBusiness(res.data[0].id.toString());
      }
    } catch (error) {
      console.error('Failed to load businesses', error);
      toast.error('Failed to load businesses');
    }
  };

  const fetchBatches = async () => {
    try {
      const res = await axios.get(`/admin/batches/${selectedBusiness}`);
      setBatches(res.data.batches || res.data || []);
    } catch (error) {
      console.error('Failed to load batches', error);
    }
  };

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `/admin/crm/settings/${selectedBusiness}/${activeTab}?t=${new Date().getTime()}`
      );
      if (res.data && res.data.id) {
        setWaNumId(res.data.waNumId || '');
        setWaId(res.data.waId || '');
        setMetaKey(res.data.metaApiKey || '');
        setGeminiKeys(res.data.geminiKeys || ['', '', '', '', '']);
        setBotMode(res.data.botMode || 'OFF');
        setOpenSemActive(Boolean(res.data.openSemActive));
        setAllocatedBatch(res.data.batchId || '');
        setWelcomeMessageText(res.data.welcomeMessageText || '');
        setBtnAllowText(res.data.btnAllowText || '');
        setBtnStopText(res.data.btnStopText || '');
      } else {
        resetSettings();
      }
    } catch (error) {
      console.error('Settings load error', error);
      resetSettings();
    } finally {
      setLoading(false);
    }
  };

  const resetSettings = () => {
    setWaNumId('');
    setWaId('');
    setMetaKey('');
    setGeminiKeys(['', '', '', '', '']);
    setBotMode('OFF');
    setOpenSemActive(false);
    setAllocatedBatch('');
    setWelcomeMessageText('');
    setBtnAllowText('');
    setBtnStopText('');
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await axios.post('/admin/crm/settings', {
        businessId: selectedBusiness,
        campaignType: activeTab,
        metaApiKey: metaKey,
        waId,
        waNumId,
        geminiKeys,
        botMode,
        openSemActive,
        welcomeMessageText,
        btnAllowText,
        btnStopText,
        batchId: activeTab === 'FREE_SEMINAR' ? allocatedBatch : null,
      });
      toast.success(
        `${activeTab === 'FREE_SEMINAR' ? 'Free Seminar' : 'After Seminar'} WhatsApp API Settings Saved!`
      );
      fetchSettings();
    } catch (error) {
      console.error('Failed to save settings', error);
      toast.error('Failed to save WhatsApp API settings.');
    } finally {
      setSaving(false);
    }
  };

  // Auto Reply Operations (Section 01)
  const fetchReplies = async () => {
    try {
      const res = await axios.get(
        `/admin/crm/auto-reply?businessId=${selectedBusiness}&campaignType=${activeTab}`
      );
      setReplies(res.data || []);
      setStepOrder((res.data || []).length + 1);
    } catch (error) {
      console.error('Failed to load auto replies', error);
    }
  };

  const handleSaveReply = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() && !attachment) {
      toast.error('Please enter message text or select an attachment');
      return;
    }

    setSavingReply(true);
    const formData = new FormData();
    formData.append('businessId', selectedBusiness);
    formData.append('campaignType', activeTab);
    formData.append('stepOrder', stepOrder);
    formData.append('message', newMessage);
    if (attachment) formData.append('attachment', attachment);

    try {
      if (editingReplyId) {
        await axios.put(`/admin/crm/auto-reply/${editingReplyId}`, formData);
        toast.success(`Auto Reply Step #${stepOrder} updated successfully!`);
      } else {
        await axios.post('/admin/crm/auto-reply', formData);
        toast.success(`Auto Reply Step #${stepOrder} added successfully!`);
      }
      setNewMessage('');
      setAttachment(null);
      setEditingReplyId(null);
      fetchReplies();
    } catch (error) {
      console.error('Reply save error', error);
      toast.error(editingReplyId ? 'Failed to update reply' : 'Failed to add reply');
    } finally {
      setSavingReply(false);
    }
  };

  const handleEditReply = (reply) => {
    setEditingReplyId(reply.id);
    setStepOrder(reply.stepOrder);
    setNewMessage(reply.message || '');
    setAttachment(null);
  };

  const handleCancelReplyEdit = () => {
    setEditingReplyId(null);
    setNewMessage('');
    setAttachment(null);
    setStepOrder(replies.length + 1);
  };

  const handleDeleteReply = async (id, step) => {
    if (!window.confirm(`Are you sure you want to delete Auto Reply Step #${step}?`)) return;
    try {
      await axios.delete(`/admin/crm/auto-reply/${id}`);
      toast.success(`Step #${step} deleted successfully`);
      fetchReplies();
    } catch (error) {
      console.error('Delete reply error', error);
      toast.error('Failed to delete reply');
    }
  };

  // Meta OTP Operations
  const fetchMetaOtps = async () => {
    setRefreshingOtps(true);
    try {
      const res = await axios.get('/admin/crm/meta-otps');
      setMetaOtps(res.data || []);
    } catch (error) {
      console.error('Failed to load Meta OTPs', error);
      toast.error('Failed to load OTP verification codes');
    } finally {
      setRefreshingOtps(false);
    }
  };

  const copyToClipboard = (text, id, label = 'Copied') => {
    let copyVal = text;
    const match = text.match(/\b\d{5,6}\b/);
    if (match) copyVal = match[0];
    navigator.clipboard.writeText(copyVal);
    setCopiedId(id);
    toast.success(`${label}: ${copyVal}`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleUploadPDF = async (e) => {
    e.preventDefault();
    if (!pdfFile) return toast.error('Select a PDF file');
    setUploadingPdf(true);
    const fd = new FormData();
    fd.append('businessId', selectedBusiness);
    fd.append('pdfFile', pdfFile);
    try {
      await axios.post('/admin/crm/knowledge-base', fd);
      toast.success('Knowledge Base updated with AI PDF document!');
      setPdfFile(null);
    } catch (error) {
      console.error('PDF upload error', error);
      toast.error('Failed to upload PDF');
    } finally {
      setUploadingPdf(false);
    }
  };

  return (
    <div className="w-full space-y-6 animate-fade-in text-[var(--tx)] pb-12">
      {/* 1. TOP HEADER: TITLE & BUSINESS SELECTOR */}
      <div className="p-6 rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="p-3 rounded-2xl bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25 shrink-0">
            <Server size={24} />
          </span>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-extrabold text-[var(--tx)]">CRM Setup &amp; Message Automation</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25">
                Official Cloud API
              </span>
            </div>
            <p className="text-xs text-[var(--mu)] mt-0.5">
              Manage WhatsApp Cloud API credentials and automated message response sequences.
            </p>
          </div>
        </div>

        {/* Business Selector */}
        <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end">
          <span className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider shrink-0">
            Business:
          </span>
          <select
            value={selectedBusiness}
            onChange={(e) => setSelectedBusiness(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] focus:outline-none focus:border-[#17B8AE] cursor-pointer"
          >
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 2. CAMPAIGN NAVIGATION TABS */}
      <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-xs flex-wrap">
        <button
          type="button"
          onClick={() => handleTabChange('FREE_SEMINAR')}
          className={`flex-1 min-w-[180px] py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'FREE_SEMINAR'
              ? 'bg-[#17B8AE] text-[#0B0F14] shadow-md font-black'
              : 'text-[var(--mu)] hover:text-[var(--tx)] hover:bg-[var(--tile2)]'
          }`}
        >
          <MessageSquare size={15} />
          <span>Free Seminar Setup</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('AFTER_SEMINAR')}
          className={`flex-1 min-w-[180px] py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'AFTER_SEMINAR'
              ? 'bg-[#F26A21] text-white shadow-md font-black'
              : 'text-[var(--mu)] hover:text-[var(--tx)] hover:bg-[var(--tile2)]'
          }`}
        >
          <Repeat size={15} />
          <span>After Seminar Setup</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('META_OTP')}
          className={`py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer ${
            activeTab === 'META_OTP'
              ? 'bg-purple-600 text-white shadow-md font-black'
              : 'text-[var(--mu)] hover:text-[var(--tx)] hover:bg-[var(--tile2)]'
          }`}
        >
          <ShieldCheck size={15} />
          <span>Meta Verification OTPs</span>
        </button>
      </div>

      {/* 3. VIEW: META VERIFICATION CODES TAB */}
      {activeTab === 'META_OTP' ? (
        <div className="p-6 rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-4 border-b border-[var(--line)]">
            <div>
              <h3 className="text-base font-extrabold text-[var(--tx)] flex items-center gap-2">
                <ShieldCheck className="text-purple-400" size={20} />
                <span>Recent Meta Verification OTP Logs</span>
              </h3>
              <p className="text-xs text-[var(--mu)] mt-0.5">
                Verification codes received from Facebook/Meta on your active CRM WhatsApp numbers.
              </p>
            </div>
            <button
              type="button"
              onClick={fetchMetaOtps}
              disabled={refreshingOtps}
              className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center gap-2 transition shadow-sm cursor-pointer disabled:opacity-60"
            >
              <RefreshCw size={13} className={refreshingOtps ? 'animate-spin' : ''} />
              <span>{refreshingOtps ? 'Refreshing...' : 'Refresh OTP Codes'}</span>
            </button>
          </div>

          {refreshingOtps && metaOtps.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="animate-spin text-purple-400" size={32} />
              <span className="text-xs font-bold text-[var(--mu)]">Fetching latest OTPs...</span>
            </div>
          ) : metaOtps.length === 0 ? (
            <div className="text-center py-16 bg-[var(--tile2)]/40 rounded-2xl border border-dashed border-[var(--line)]">
              <ShieldCheck className="text-[var(--mu)] mx-auto mb-3" size={40} />
              <p className="text-sm font-bold text-[var(--tx)]">No verification codes received yet.</p>
              <p className="text-xs text-[var(--mu)] mt-1">
                When Meta sends an OTP to your WhatsApp Cloud numbers, it appears here instantly.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {metaOtps.map((otp) => {
                let codeVal = 'OTP';
                const codeMatch = (otp.message || '').match(/\b\d{5,6}\b/);
                if (codeMatch) codeVal = codeMatch[0];

                return (
                  <div
                    key={otp.id}
                    className="p-4 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] hover:border-purple-500/40 transition flex flex-col justify-between gap-3 shadow-xs"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <span className="text-[9.5px] font-black uppercase tracking-wider text-[var(--mu)] bg-[var(--tile)] border border-[var(--line)] px-2 py-0.5 rounded-md inline-block mb-1.5">
                          Sender: Meta
                        </span>
                        <h4 className="text-xs font-bold text-[var(--tx)] line-clamp-2" title={otp.message}>
                          {otp.message}
                        </h4>
                      </div>
                      <span className="text-[10px] text-[var(--mu)] shrink-0 font-mono">
                        {new Date(otp.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[var(--line)]">
                      <span className="text-[11px] text-[var(--mu)]">
                        Target: <strong className="text-[var(--tx)]">{otp.errorMsg ? `+${otp.errorMsg}` : 'Global Setup'}</strong>
                      </span>

                      <button
                        type="button"
                        onClick={() => copyToClipboard(otp.message, otp.id, 'OTP Code')}
                        className="px-3 py-1.5 rounded-xl bg-purple-600/15 hover:bg-purple-600 hover:text-white text-purple-400 border border-purple-500/30 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
                      >
                        {copiedId === otp.id ? (
                          <>
                            <ClipboardCheck size={13} className="text-emerald-400" />
                            <span className="text-emerald-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={13} />
                            <span>Copy: <strong>{codeVal}</strong></span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-[#17B8AE]" size={36} />
        </div>
      ) : (
        /* 4. MAIN 2-COLUMN VIEW (SECTION 01: AUTO REPLY + SECTION 02: API CREDENTIALS) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ========================================================================= */}
          {/* SECTION 01: AUTO REPLY SEQUENCE BUILDER (7 COLS) - COMPLETELY UNLOCKED */}
          {/* ========================================================================= */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="p-6 rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm flex flex-col gap-5">
              <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25">
                    <MessageSquare size={18} />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-[var(--tx)]">
                      01 · Auto Reply Sequence
                    </h2>
                    <p className="text-xs text-[var(--mu)]">
                      Automated message sequence sent to incoming leads for {activeTab === 'FREE_SEMINAR' ? 'Free Seminar' : 'After Seminar'}.
                    </p>
                  </div>
                </div>

                <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-[var(--tile2)] border border-[var(--line)] text-[#17B8AE]">
                  {replies.length} Steps Active
                </span>
              </div>

              {/* Add / Edit Step Form */}
              <form onSubmit={handleSaveReply} className="p-4 rounded-2xl bg-[var(--tile2)]/70 border border-[var(--line)] flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[var(--tx)] flex items-center gap-1.5">
                    <PlusCircle size={14} className="text-[#17B8AE]" />
                    <span>{editingReplyId ? `Edit Step #${stepOrder}` : 'Add New Sequence Step'}</span>
                  </span>
                  {editingReplyId && (
                    <button
                      type="button"
                      onClick={handleCancelReplyEdit}
                      className="text-xs text-red-400 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      <XCircle size={12} />
                      <span>Cancel Edit</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-1">
                    <label className="text-[10.5px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Step Order *
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={stepOrder}
                      onChange={(e) => setStepOrder(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-center text-xs font-black text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <label className="text-[10.5px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Attachment (Image / PDF / Tute)
                    </label>
                    <input
                      type="file"
                      onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                      className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)] file:mr-2.5 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-[#17B8AE]/15 file:text-[#17B8AE] file:text-[10px] file:font-bold cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[10.5px] font-bold text-[var(--mu)] uppercase tracking-wider block">
                      Message Text *
                    </label>
                    <span className="text-[10px] text-[var(--mu)]">
                      WhatsApp formatting: *bold*, _italic_, ~strike~
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    required={!attachment}
                    placeholder="Enter auto-reply message content..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE] leading-relaxed resize-y"
                  />
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="submit"
                    disabled={savingReply}
                    className="px-5 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 flex items-center gap-1.5 transition shadow-sm cursor-pointer disabled:opacity-60"
                  >
                    {savingReply ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={13} />
                    )}
                    <span>{editingReplyId ? 'Update Step' : 'Add Sequence Step'}</span>
                  </button>
                </div>
              </form>

              {/* Active Sequence Visual Timeline */}
              <div className="flex flex-col gap-3">
                <span className="text-xs font-bold text-[var(--tx)] uppercase tracking-wider block">
                  Configured Sequence Steps ({replies.length})
                </span>

                {replies.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[var(--mu)] bg-[var(--tile2)]/40 rounded-2xl border border-dashed border-[var(--line)]">
                    No auto-reply steps configured yet. Use the form above to add Step 1.
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {replies.map((reply) => (
                      <div
                        key={reply.id}
                        className="p-4 rounded-2xl bg-[var(--tile2)]/70 border border-[var(--line)] hover:border-[#17B8AE]/40 transition flex items-start justify-between gap-4 group shadow-xs"
                      >
                        <div className="w-8 h-8 rounded-xl bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25 flex items-center justify-center text-xs font-black shrink-0">
                          #{reply.stepOrder}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-[var(--tx)] whitespace-pre-wrap leading-relaxed">
                            {reply.message}
                          </p>

                          {reply.attachment && (
                            <div className="mt-2.5">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-[10.5px] font-bold text-[#17B8AE]">
                                <Paperclip size={11} />
                                <span>{reply.attachmentType || 'File'} Attached</span>
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditReply(reply)}
                            className="p-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition cursor-pointer"
                            title="Edit Step"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReply(reply.id, reply.stepOrder)}
                            className="p-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                            title="Delete Step"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* AI Document Ingestion (PDF) */}
            <div className="p-5 rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm">
              <div className="flex items-center gap-2 mb-1.5">
                <FileText size={18} className="text-purple-400" />
                <h3 className="text-sm font-bold text-[var(--tx)]">AI Knowledge Base (PDF Training)</h3>
              </div>
              <p className="text-xs text-[var(--mu)] mb-3">
                Upload course FAQs or timetable PDFs to empower Gemini AI responses for student questions.
              </p>
              <form onSubmit={handleUploadPDF} className="flex items-center gap-3">
                <input
                  type="file"
                  accept=".pdf"
                  required
                  onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
                  className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:bg-purple-500/20 file:text-purple-300 file:text-[10px] file:font-bold cursor-pointer"
                />
                <button
                  type="submit"
                  disabled={uploadingPdf}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  {uploadingPdf ? <Loader2 size={13} className="animate-spin" /> : <UploadCloud size={13} />}
                  <span>Upload &amp; Train AI</span>
                </button>
              </form>
            </div>
          </div>

          {/* ========================================================================= */}
          {/* SECTION 02: WHATSAPP API & CREDENTIALS (5 COLS) - LOCKED WITH PASSCODE 10954 */}
          {/* ========================================================================= */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="p-6 rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm flex flex-col gap-5">
              {/* Section Header with Lock Status Indicator */}
              <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-[#F26A21]/15 text-[#F26A21] border border-[#F26A21]/25">
                    <Key size={18} />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold text-[var(--tx)]">
                      02 · WhatsApp API Setup
                    </h2>
                    <p className="text-xs text-[var(--mu)]">
                      Phone Number ID, WABA ID &amp; Meta Permanent Token.
                    </p>
                  </div>
                </div>

                {isApiUnlocked ? (
                  <button
                    type="button"
                    onClick={handleLockApi}
                    className="px-2.5 py-1 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-[11px] font-bold text-[var(--mu)] hover:text-red-400 hover:border-red-500/30 transition flex items-center gap-1 cursor-pointer"
                    title="Lock API Credentials"
                  >
                    <Lock size={12} />
                    <span>Lock</span>
                  </button>
                ) : (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/25 flex items-center gap-1">
                    <Lock size={10} /> Locked
                  </span>
                )}
              </div>

              {/* IF SECTION 02 IS LOCKED: RENDER PIN PASSCODE PROMPT */}
              {!isApiUnlocked ? (
                <div
                  className={`p-6 rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)] flex flex-col items-center text-center gap-4 transition-all duration-300 ${
                    passcodeShake ? 'animate-bounce border-red-500/50' : ''
                  }`}
                >
                  <div className="w-14 h-14 rounded-2xl bg-[#F26A21]/15 border border-[#F26A21]/30 text-[#F26A21] flex items-center justify-center shadow-xs">
                    <Lock size={26} />
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--tx)]">
                      API Credentials Protected
                    </h3>
                    <p className="text-xs text-[var(--mu)] mt-1 max-w-xs leading-relaxed">
                      Enter the authorized 5-digit passcode (10954) to configure WhatsApp Phone Number ID, WABA ID, and Meta API Access Token.
                    </p>
                  </div>

                  <form onSubmit={handleUnlockApi} className="w-full max-w-xs flex flex-col gap-3 mt-1">
                    <div className="relative w-full">
                      <input
                        type={passcodeVisible ? 'text' : 'password'}
                        maxLength={5}
                        placeholder="•••••"
                        value={passcode}
                        onChange={(e) => setPasscode(e.target.value.replace(/\D/g, ''))}
                        className="w-full py-2.5 px-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-center text-xl font-mono font-black tracking-[0.4em] text-[var(--tx)] placeholder:tracking-normal placeholder:font-sans focus:outline-none focus:border-[#F26A21]"
                      />
                      <button
                        type="button"
                        onClick={() => setPasscodeVisible(!passcodeVisible)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--mu)] hover:text-[var(--tx)] p-1 cursor-pointer"
                      >
                        {passcodeVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={passcode.length < 5}
                      className="w-full py-2.5 rounded-xl bg-[#F26A21] text-white text-xs font-bold hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 transition shadow-sm cursor-pointer"
                    >
                      <Unlock size={14} />
                      <span>Unlock WhatsApp API</span>
                    </button>
                  </form>
                </div>
              ) : (
                /* IF UNLOCKED: RENDER FULL WHATSAPP API FORM */
                <form onSubmit={handleSaveSettings} className="flex flex-col gap-4">
                  {/* 1. WA PHONE NUMBER ID */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      WhatsApp Phone Number ID *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        placeholder="e.g. 105938472910482"
                        value={waNumId}
                        onChange={(e) => setWaNumId(e.target.value)}
                        className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-mono font-bold text-[var(--tx)] focus:outline-none focus:border-[#F26A21]"
                      />
                      {waNumId && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(waNumId, 'waNumId', 'Phone Number ID')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--mu)] hover:text-[#17B8AE] p-1 cursor-pointer"
                          title="Copy Number ID"
                        >
                          <Copy size={13} />
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--mu)] mt-0.5">
                      Phone Number ID from Meta WhatsApp Cloud API dashboard.
                    </p>
                  </div>

                  {/* 2. WA BUSINESS ACCOUNT ID (WABA ID) */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      WABA ID / Business Account ID *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        placeholder="e.g. 392019482710492"
                        value={waId}
                        onChange={(e) => setWaId(e.target.value)}
                        className="w-full pl-3 pr-9 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-mono font-bold text-[var(--tx)] focus:outline-none focus:border-[#F26A21]"
                      />
                      {waId && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(waId, 'waId', 'WABA ID')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--mu)] hover:text-[#17B8AE] p-1 cursor-pointer"
                          title="Copy WABA ID"
                        >
                          <Copy size={13} />
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-[var(--mu)] mt-0.5">
                      WhatsApp Business Account ID identifier in Meta Business Manager.
                    </p>
                  </div>

                  {/* 3. META API ACCESS TOKEN */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Meta Permanent API Token *
                    </label>
                    <div className="relative">
                      <input
                        type={metaKeyVisible ? 'text' : 'password'}
                        required
                        placeholder="EAAG..."
                        value={metaKey}
                        onChange={(e) => setMetaKey(e.target.value)}
                        className="w-full pl-3 pr-16 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-mono text-[var(--tx)] focus:outline-none focus:border-[#F26A21]"
                      />
                      <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setMetaKeyVisible(!metaKeyVisible)}
                          className="text-[var(--mu)] hover:text-[var(--tx)] p-1 cursor-pointer"
                        >
                          {metaKeyVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                        {metaKey && (
                          <button
                            type="button"
                            onClick={() => copyToClipboard(metaKey, 'metaKey', 'Access Token')}
                            className="text-[var(--mu)] hover:text-[#17B8AE] p-1 cursor-pointer"
                            title="Copy Access Token"
                          >
                            <Copy size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[10px] text-[var(--mu)] mt-0.5">
                      Permanent System User Token with whatsapp_business_messaging rights.
                    </p>
                  </div>

                  {/* 4. CONDITIONAL BATCH ALLOCATION (FOR FREE SEMINAR) */}
                  {activeTab === 'FREE_SEMINAR' && (
                    <div className="p-3.5 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] space-y-2.5">
                      <span className="text-xs font-bold text-[var(--tx)] block">
                        Free Seminar Batch Allocation
                      </span>
                      <div>
                        <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                          Target Batch for Registrations *
                        </label>
                        <select
                          value={allocatedBatch}
                          onChange={(e) => setAllocatedBatch(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                        >
                          <option value="">-- Select Active Seminar Batch --</option>
                          {batches.map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.batchName || b.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <label className="flex items-center gap-2 cursor-pointer pt-1">
                        <input
                          type="checkbox"
                          checked={openSemActive}
                          onChange={(e) => setOpenSemActive(e.target.checked)}
                          className="rounded border-[var(--line)] text-[#17B8AE] focus:ring-0 cursor-pointer w-3.5 h-3.5"
                        />
                        <span className="text-xs font-bold text-[var(--tx)]">
                          Auto-enroll incoming leads into this seminar batch
                        </span>
                      </label>
                    </div>
                  )}

                  {/* 5. BOT MODE TOGGLES */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1.5">
                      Bot Mode
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {[
                        { id: 'OFF', label: 'Off' },
                        { id: 'AUTO_REPLY_ONLY', label: 'Auto Reply' },
                        { id: 'AI_ONLY', label: 'AI Only' },
                        { id: 'BOTH', label: 'Both' },
                      ].map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => setBotMode(mode.id)}
                          className={`py-2 px-2 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                            botMode === mode.id
                              ? 'bg-[#F26A21] text-white border-[#F26A21] shadow-sm'
                              : 'bg-[var(--tile2)] text-[var(--tx)] border-[var(--line)] hover:border-[#F26A21]'
                          }`}
                        >
                          <Power size={11} />
                          <span>{mode.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 6. WELCOME MESSAGE & ANTI-BAN BUTTONS */}
                  <div className="p-3.5 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] space-y-2.5">
                    <span className="text-xs font-bold text-[var(--tx)] block">
                      Welcome Message &amp; Anti-Ban Action Buttons
                    </span>
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Initial Message (Pre-Sequence)
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Welcome! Would you like details?"
                        value={welcomeMessageText}
                        onChange={(e) => setWelcomeMessageText(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9.5px] font-bold text-emerald-400 uppercase tracking-wider block mb-0.5">
                          Allow Button
                        </label>
                        <input
                          type="text"
                          maxLength={20}
                          placeholder="Yes, send details"
                          value={btnAllowText}
                          onChange={(e) => setBtnAllowText(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-emerald-400 focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="text-[9.5px] font-bold text-red-400 uppercase tracking-wider block mb-0.5">
                          Stop Button
                        </label>
                        <input
                          type="text"
                          maxLength={20}
                          placeholder="Stop messages"
                          value={btnStopText}
                          onChange={(e) => setBtnStopText(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-red-400 focus:outline-none focus:border-red-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 7. SAVE BUTTON */}
                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-3 rounded-xl bg-[#F26A21] text-white text-xs font-bold hover:brightness-110 flex items-center justify-center gap-2 transition shadow-md cursor-pointer disabled:opacity-60"
                  >
                    {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    <span>Save {activeTab === 'FREE_SEMINAR' ? 'Free Seminar' : 'After Seminar'} API Setup</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
