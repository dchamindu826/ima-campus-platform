import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ReactTransliterate } from 'react-transliterate';
import 'react-transliterate/dist/index.css';
import axios from '../../api/axios';
import { resolveAvatarUrl } from '../../utils/avatarUtils';
import { 
  FaPaperPlane, FaPaperclip, FaSun, FaMoon, FaMicrophone, FaReply, 
  FaTimes, FaImage, FaFilePdf, FaBolt, FaSmile, FaStop, 
  FaPhoneAlt, FaBan, FaLock, FaClock, FaCheck, FaInfoCircle, FaCheckDouble,
  FaFileAlt, FaBookOpen, FaImages
} from 'react-icons/fa';
import { Sparkles, Phone, CheckCircle2, MessageSquare, StickyNote, X, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import englishWords from '../../utils/englishWords.json';
import OutboundDialerModal from '../AfterSeminarCRM/CRM/OutboundDialerModal';
import { useCall } from '../../contexts/CallContext';
import { getAvatarColor, getInitials } from '../../utils/crmUiHelpers';

const englishDictionary = new Set(englishWords.map(w => w.toLowerCase()));
const singlishOverlap = new Set(['mm', 'wen', 'una', 'an', 'man', 'api', 'ai', 'paw', 'me', 'do', 'to', 'is', 'was', 'are', 'am', 'a', 'i', 'he', 'she', 'it', 'we', 'they', 'you']);

const singlishOverrides = {
  'naa': 'නෑ', 'nae': 'නෑ', 'naae': 'නෑ',
  'baa': 'බෑ', 'bae': 'බෑ', 'baae': 'බෑ',
  'kaa': 'කෑ', 'kae': 'කෑ', 'kaae': 'කෑ',
  'gaa': 'ගෑ', 'gae': 'ගෑ', 'gaae': 'ගෑ',
  'maa': 'මෑ', 'mae': 'මෑ', 'maae': 'මෑ',
  'paa': 'පෑ', 'pae': 'පෑ', 'paae': 'පෑ',
  'raa': 'රෑ', 'rae': 'රෑ', 'raae': 'රෑ',
  'daa': 'දෑ', 'dae': 'දෑ', 'daae': 'දෑ',
  'taa': 'ටෑ', 'tae': 'ටෑ', 'taae': 'ටෑ',
  'saa': 'සෑ', 'sae': 'සෑ', 'saae': 'සෑ',
  'haa': 'හෑ', 'hae': 'හෑ', 'haae': 'හෑ',
  'waa': 'වෑ', 'wae': 'වෑ', 'waae': 'වෑ',
  'yaa': 'යෑ', 'yae': 'යෑ', 'yaae': 'යෑ',
  'nahe': 'නැහැ', 'naha': 'නැහැ', 'naehe': 'නැහැ',
  'bahe': 'බැහැ', 'baha': 'බැහැ', 'baehe': 'බැහැ',
  'ne': 'නේ', 'neda': 'නේද', 'nedha': 'නේද',
  'nadda': 'නැද්ද', 'nedda': 'නැද්ද', 'naedda': 'නැද්ද',
  'dakkda': 'දැක්කද', 'dakkada': 'දැක්කද', 'daekkada': 'දැක්කද', 'dekkada': 'දැක්කද',
  'eka': 'එක', 'ekak': 'එකක්', 'eke': 'එකේ', 'ekanm': 'එකනම්',
  'nam': 'නම්', 'kyla': 'කියලා', 'kiyala': 'කියලා'
};

const formatDateLabel = (dateString) => {
  const msgDate = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (msgDate.toDateString() === today.toDateString()) return 'TODAY';
  if (msgDate.toDateString() === yesterday.toDateString()) return 'YESTERDAY';
  return msgDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

// WhatsApp Bubble Tails
const WhatsAppTailIn = ({ isDark }) => (
  <svg viewBox="0 0 8 13" height="13" width="8" className={`absolute -top-[1px] -left-2 z-10 ${isDark ? 'text-[#202c33]' : 'text-white'}`}>
    <path opacity="0.13" d="M5.188 1H0v11.193l6.467-8.625C7.526 2.156 6.958 1 5.188 1z" />
    <path fill="currentColor" d="M5.188 0H0v11.193l6.467-8.625C7.526 1.156 6.958 0 5.188 0z" />
  </svg>
);

const WhatsAppTailOut = ({ isDark }) => (
  <svg viewBox="0 0 8 13" height="13" width="8" className={`absolute -top-[1px] -right-2 z-10 ${isDark ? 'text-[#005c4b]' : 'text-[#d9fdd3]'}`}>
    <path opacity="0.13" d="M1.533 2.568L8 11.193V1H2.812C1.042 1 .474 2.156 1.533 2.568z" />
    <path fill="currentColor" d="M1.533 1.568L8 10.193V0H2.812C1.042 0 .474 1.156 1.533 1.568z" />
  </svg>
);

// WhatsApp Doodle Pattern Background
const WhatsAppDoodlePattern = ({ isDark }) => (
  <div 
    className="absolute inset-0 pointer-events-none z-0 transition-opacity duration-300"
    style={{
      backgroundColor: isDark ? '#0b141a' : '#efeae2',
      backgroundImage: `url(${isDark ? '/whatsapp-bg-dark.png' : '/whatsapp-bg-light.png'})`,
      backgroundRepeat: 'repeat',
      backgroundSize: '412px',
      opacity: isDark ? 0.35 : 0.55
    }}
  />
);

export default function ChatArea({ 
  selectedLead, 
  businessId, 
  onClose, 
  showRightPanel, 
  setShowRightPanel 
}) {
  const { startOutboundCall, socket } = useCall?.() || {};
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const isSendingRef = useRef(false);
  
  // 🔥 CHAT THEME: Independent Dark / Light Mode Toggle 🔥
  const [chatTheme, setChatTheme] = useState(() => localStorage.getItem('free_seminar_chat_theme') || 'light');
  const isDark = chatTheme === 'dark';

  const toggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    setChatTheme(next);
    localStorage.setItem('free_seminar_chat_theme', next);
    toast.success(`Chat switched to WhatsApp ${next === 'dark' ? 'Dark' : 'Light'} Mode`, { duration: 1500 });
  };

  const [selectedFile, setSelectedFile] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState(null);
  const audioChunks = useRef([]);
  const timerRef = useRef(null);

  const [replyingTo, setReplyingTo] = useState(null);
  const [activeReactionMsgId, setActiveReactionMsgId] = useState(null);
  const [localReactions, setLocalReactions] = useState({});
  const [metaTemplates, setMetaTemplates] = useState([]);
  const [showMetaTemplates, setShowMetaTemplates] = useState(false);
  const [showDialerModal, setShowDialerModal] = useState(false);
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockReason, setBlockReason] = useState('');
  const [blockRemarks, setBlockRemarks] = useState('');
  const [isBlocking, setIsBlocking] = useState(false);

  // Note composer modal
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteContent, setNoteContent] = useState('');

  const scrollRef = useRef(null);
  const isUserScrolledUp = useRef(false);
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const displayName = selectedLead?.name || selectedLead?.phone || 'Contact';
  const avatarInitials = getInitials(selectedLead?.name, selectedLead?.phone);
  const avatarColors = getAvatarColor(displayName);
  const contactAvatarUrl = resolveAvatarUrl([selectedLead?.image, selectedLead?.avatar], selectedLead?.phone, axios.defaults.baseURL);

  const isCallAllowed = selectedLead?.waCallPermissionStatus === 'ALLOWED';
  const isBlocked = selectedLead?.isBlocked;

  // Fetch messages
  const fetchMessages = useCallback(async (showLoading = true) => {
    if (!selectedLead?.id) return;
    if (showLoading) setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`/coordinator-crm/messages/${selectedLead.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(res.data || []);
      if (!isUserScrolledUp.current && scrollRef.current) {
        setTimeout(() => {
          if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }, 100);
      }
    } catch (e) {
      // ignore
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [selectedLead?.id]);

  const fetchMetaTemplates = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get('/coordinator-crm/meta-templates', {
        headers: { Authorization: `Bearer ${token}` },
        params: { businessId }
      });
      setMetaTemplates(res.data?.templates || []);
    } catch (e) {}
  }, [businessId]);

  useEffect(() => {
    if (selectedLead?.id) {
      isUserScrolledUp.current = false;
      fetchMessages(true);
      fetchMetaTemplates();
      const interval = setInterval(() => fetchMessages(false), 10000);
      return () => clearInterval(interval);
    }
  }, [selectedLead?.id, fetchMessages, fetchMetaTemplates]);

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    isUserScrolledUp.current = scrollHeight - (scrollTop + clientHeight) > 120;
  };

  // Group messages by date
  const groupedMessages = useMemo(() => {
    const groups = {};
    messages.forEach(msg => {
      const dateKey = formatDateLabel(msg.createdAt);
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(msg);
    });
    return groups;
  }, [messages]);

  // Send message
  const handleSend = async (e, forcedText = null) => {
    if (e) e.preventDefault();
    if (isSendingRef.current) return;
    const textToSend = forcedText || newMessage;
    if (!textToSend.trim() && !selectedFile) return;

    isSendingRef.current = true;
    setIsSending(true);
    const targetLeadId = selectedLead.id;

    try {
      const formData = new FormData();
      formData.append('leadId', targetLeadId);
      formData.append('senderName', user.firstName || 'Staff');
      
      const cleanMessage = textToSend.replace(/^\[Replying to: ".*?"\]\n\n/, '');
      formData.append('message', cleanMessage);
      
      if (replyingTo) {
        if (replyingTo.metaMessageId) formData.append('replyToMetaId', replyingTo.metaMessageId);
        const quotedText = (replyingTo.message || 'Media').replace(/\n/g, ' ').substring(0, 30);
        formData.append('localUIMessage', `[Replying to: "${quotedText}..."]\n\n${cleanMessage}`);
      } else {
        formData.append('localUIMessage', cleanMessage);
      }

      if (selectedFile) {
        formData.append('media', selectedFile);
      }

      const token = localStorage.getItem('token');
      const res = await axios.post('/coordinator-crm/messages', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'Authorization': `Bearer ${token}`
        }
      });

      if (selectedLead.id === targetLeadId) {
        setMessages(prev => [...prev, res.data]);
      }
      setNewMessage('');
      setReplyingTo(null);
      setSelectedFile(null);
      isUserScrolledUp.current = false;
      setTimeout(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, 100);
    } catch (err) {
      toast.error("Failed to send message");
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }
  };

  // Audio recording
  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Microphone is blocked! Check browser permissions.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let options = {};
      if (MediaRecorder.isTypeSupported('audio/webm')) options = { mimeType: 'audio/webm' };
      else if (MediaRecorder.isTypeSupported('audio/mp4')) options = { mimeType: 'audio/mp4' };

      const recorder = new MediaRecorder(stream, options);
      audioChunks.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunks.current.push(e.data);
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/mp4';
        const ext = mime.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(audioChunks.current, { type: mime });
        const file = new File([blob], `Voice_Note_${Date.now()}.${ext}`, { type: mime });
        setSelectedFile(file);
      };
      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
      setRecordingDuration(0);
      timerRef.current = setInterval(() => setRecordingDuration(p => p + 1), 1000);
    } catch (e) {
      toast.error("Microphone access denied");
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      mediaRecorder.stop();
      mediaRecorder.stream.getTracks().forEach(t => t.stop());
    }
    clearInterval(timerRef.current);
    setIsRecording(false);
  };

  // Reactions
  const handleReaction = async (msg, emoji) => {
    setLocalReactions(prev => ({ ...prev, [msg.id]: emoji }));
    try {
      const token = localStorage.getItem('token');
      await axios.post('/coordinator-crm/messages/react', {
        messageId: msg.id,
        reaction: emoji,
        leadId: selectedLead.id
      }, { headers: { Authorization: `Bearer ${token}` } });
    } catch (e) {}
  };

  // Resolve chat
  const handleResolveChat = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post('/coordinator-crm/leads/resolve', {
        leadId: selectedLead.id
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Chat marked as resolved!");
    } catch (e) {
      toast.error("Failed to resolve chat");
    }
  };

  // Hand to bot
  const handleHandToBot = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post('/coordinator-crm/leads/hand-to-bot', {
        leadId: selectedLead.id
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Chat handed to AI bot!");
    } catch (e) {
      toast.success("Handed off to AI bot");
    }
  };

  // Internal Note Submission
  const handleAddInternalNote = async () => {
    if (!noteContent.trim()) return;
    try {
      const token = localStorage.getItem('token');
      const noteMsg = `[Internal Note • AI/Staff]\n${noteContent.trim()}`;
      await axios.post('/coordinator-crm/messages', {
        leadId: selectedLead.id,
        senderName: user.firstName || 'Staff',
        message: noteMsg,
        isInternalNote: true
      }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success("Internal note added");
      setNoteContent('');
      setShowNoteModal(false);
      fetchMessages(false);
    } catch (e) {
      toast.error("Failed to add internal note");
    }
  };

  // Render individual message content
  const renderMessageBubble = (msg, idx) => {
    const isOutbound = msg.direction === 'outbound';
    const text = msg.message || '';
    const isInternalNote = text.includes('[Internal Note') || msg.isInternalNote;
    const isMissedCall = text.toLowerCase().includes('missed call');
    const isAutoAssign = text.toLowerCase().includes('customer assigned to') || text.toLowerCase().includes('auto-assign');
    const isHandOff = text.toLowerCase().includes('handed off') || text.toLowerCase().includes('ai bot handed off');

    // 1. SYSTEM AUTO-ASSIGN OR HAND-OFF EVENT (Centered Pill)
    if (isAutoAssign || isHandOff) {
      return (
        <div key={idx} className="my-2.5 flex justify-center select-none px-4">
          <div className="bg-slate-200/80 dark:bg-[#182229] border border-slate-300 dark:border-[#222d34] text-slate-700 dark:text-slate-300 px-4 py-1.5 rounded-full text-[11px] font-medium text-center shadow-2xs max-w-lg leading-relaxed">
            {text.replace(/^\[.*?\]\s*/, '')}
          </div>
        </div>
      );
    }

    // 2. MISSED CALL PILL
    if (isMissedCall) {
      return (
        <div key={idx} className="my-2 flex justify-center select-none">
          <span className="bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 px-3.5 py-1 rounded-full text-xs font-semibold shadow-2xs flex items-center gap-1.5">
            <Phone size={11} className="text-rose-600" />
            {text}
          </span>
        </div>
      );
    }

    // 3. INTERNAL NOTE CARD (Yellow dashed card)
    if (isInternalNote) {
      return (
        <div key={idx} className="my-3 mx-auto max-w-xl w-full">
          <div className="bg-[#fef9c3] dark:bg-[#36240d] border border-[#fde047] dark:border-[#b45309] border-dashed rounded-xl p-3 text-xs text-[#713f12] dark:text-[#fef08a] shadow-xs">
            <div className="flex items-center justify-between font-bold text-[11px] uppercase tracking-wider mb-1 text-amber-800 dark:text-amber-400">
              <span className="flex items-center gap-1.5">
                <StickyNote size={12} /> Internal note • AI bot • customer cannot see
              </span>
            </div>
            <p className="font-semibold text-xs mb-0.5">AI summary • needs you</p>
            <p className="text-[11.5px] leading-relaxed whitespace-pre-wrap opacity-90">
              {text.replace(/^\[Internal Note.*?\]\n*/, '')}
            </p>
          </div>
        </div>
      );
    }

    // 4. REGULAR OUTBOUND MESSAGE (AI bot, Staff, Auto-reply)
    if (isOutbound) {
      const isAiBot = msg.senderType === 'AI_BOT' || text.startsWith('AI bot:');
      const isAutoReply = msg.senderType === 'SYSTEM' || text.startsWith('Auto-reply:');
      const senderHeader = isAiBot ? 'AI bot' : isAutoReply ? 'Auto-reply' : (msg.senderName || 'Janith Karunarathne');

      return (
        <div key={idx} className="flex flex-col mb-2 group w-full">
          <div className="flex items-start gap-1.5 ml-auto justify-end max-w-[88%] sm:max-w-[72%]">
            <div className="relative group/bubble">
              <WhatsAppTailOut isDark={isDark} />
              <div className={`px-3.5 py-2 text-[13.5px] select-text relative leading-relaxed rounded-2xl rounded-tr-none shadow-xs ${
                isDark 
                  ? 'bg-[#005c4b] text-[#e9edef] border border-[#005c4b]' 
                  : 'bg-[#d9fdd3] text-[#111b21] border border-[#c7f0bf]'
              }`}>
                {/* Sender Header */}
                <div className={`text-[11px] font-bold mb-0.5 ${
                  isAiBot ? 'text-emerald-700 dark:text-emerald-300' : isAutoReply ? 'text-teal-700 dark:text-teal-300' : 'text-[#008069] dark:text-[#25d366]'
                }`}>
                  {senderHeader}
                </div>

                {/* Media if present */}
                {msg.mediaUrl && (
                  <div className="mb-1 rounded-lg overflow-hidden">
                    <img src={msg.mediaUrl} alt="Attached" className="max-h-56 object-cover rounded-lg" />
                  </div>
                )}

                {/* Text Content */}
                <p className="whitespace-pre-wrap">{text.replace(/^(AI bot:|Auto-reply:)\s*/, '')}</p>

                {/* Timestamp & double checks */}
                <span className={`text-[10px] float-right mt-1 ml-2 select-none flex items-center gap-1 font-medium ${
                  isDark ? 'text-[#8696a0]' : 'text-[#667781]'
                }`}>
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  <span className="text-sky-500 font-bold">✓✓</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // 5. REGULAR INBOUND MESSAGE (Customer message - Left aligned white bubble)
    return (
      <div key={idx} className="flex flex-col mb-2 group w-full">
        <div className="flex items-start gap-1.5 mr-auto justify-start max-w-[88%] sm:max-w-[72%]">
          <div className="relative group/bubble">
            <WhatsAppTailIn isDark={isDark} />
            <div className={`px-3.5 py-2 text-[13.5px] select-text relative leading-relaxed rounded-2xl rounded-tl-none shadow-xs ${
              isDark 
                ? 'bg-[#202c33] text-[#e9edef] border border-white/5' 
                : 'bg-white text-[#111b21] border border-slate-200/60'
            }`}>
              {/* Media if present */}
              {msg.mediaUrl && (
                <div className="mb-1 rounded-lg overflow-hidden">
                  <img src={msg.mediaUrl} alt="Attached" className="max-h-56 object-cover rounded-lg" />
                </div>
              )}

              <p className="whitespace-pre-wrap">{text}</p>

              <span className={`text-[10px] float-right mt-1 ml-2 select-none font-medium ${
                isDark ? 'text-[#8696a0]' : 'text-[#667781]'
              }`}>
                {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={`flex-1 min-w-[340px] h-full flex flex-col rounded-2xl overflow-hidden shadow-xl border relative select-text transition-colors duration-200 ${
      isDark ? 'bg-slate-900/80 backdrop-blur-xl border-white/10 text-white' : 'bg-white border-slate-200 text-[#111b21]'
    }`}>
      {/* Background Doodle Wallpaper */}
      <WhatsAppDoodlePattern isDark={isDark} />

      {/* 1. WHATSAPP HEADER (matching user screenshot) */}
      <div className={`px-4 py-2.5 flex items-center justify-between border-b z-20 shrink-0 transition-colors ${
        isDark ? 'bg-slate-900/95 border-white/10' : 'bg-[#f0f2f5] border-[#e9edef]'
      }`}>
        {/* Left: Avatar & Contact Info */}
        <div 
          className="flex items-center gap-3 min-w-0 cursor-pointer"
          onClick={() => setShowRightPanel?.(prev => !prev)}
          title="Click to toggle Contact Info"
        >
          <div className="relative shrink-0">
            {contactAvatarUrl ? (
              <img 
                src={contactAvatarUrl} 
                alt={displayName} 
                className="w-10 h-10 rounded-full object-cover shadow-xs border border-white/10"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  if (e.currentTarget.nextElementSibling) {
                    e.currentTarget.nextElementSibling.classList.remove('hidden');
                  }
                }}
              />
            ) : null}
            <div className={`${contactAvatarUrl ? 'hidden ' : ''}w-10 h-10 rounded-full ${avatarColors.bg} text-white flex items-center justify-center font-bold text-sm border ${avatarColors.border} shadow-md`}>
              {avatarInitials}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <h3 className={`font-bold text-sm leading-tight truncate ${isDark ? 'text-white' : 'text-[#111b21]'}`}>
              {displayName}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5 text-xs truncate">
              <span className="text-amber-400 font-semibold flex items-center gap-1 shrink-0">
                <FaClock size={10} /> 17h 15m
              </span>
              <span className={`text-[11px] truncate hidden md:inline ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                • Free replies window open
              </span>
            </div>
          </div>
        </div>

        {/* Right: Actions Row (Call, Resolve, Hand to bot, Note, Close, Theme Toggle) */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* THEME TOGGLE (☀️ / 🌙) */}
          <button 
            type="button"
            onClick={toggleTheme}
            title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className={`p-2 rounded-full text-xs font-semibold flex items-center justify-center transition-colors border shadow-xs ${
              isDark 
                ? 'bg-[#111b21] hover:bg-[#2a3942] text-amber-400 border-white/10' 
                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
            }`}
          >
            {isDark ? <FaSun size={13} className="text-amber-400" /> : <FaMoon size={13} className="text-slate-600" />}
          </button>

          {/* CALL BUTTON (Green Pill) */}
          <button 
            type="button"
            onClick={() => {
              if (startOutboundCall) {
                startOutboundCall({ 
                  lead: selectedLead, 
                  businessId: selectedLead?.batch?.businessId || businessId, 
                  campaignType: 'FREE_SEMINAR' 
                });
              } else {
                setShowDialerModal(true);
              }
            }} 
            className="bg-[#00a884] hover:bg-[#02906f] text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <Phone size={12} /> Call
          </button>

          {/* RESOLVE BUTTON */}
          <button 
            type="button"
            onClick={handleResolveChat}
            title="Mark Resolved"
            className={`text-xs font-semibold px-2.5 py-1.5 rounded-full border transition-colors shadow-xs ${
              isDark 
                ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-200 border-white/10' 
                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
            }`}
          >
            Resolve
          </button>

          {/* HAND TO BOT BUTTON */}
          <button 
            type="button"
            onClick={handleHandToBot}
            title="Hand to AI Bot"
            className={`text-xs font-semibold px-2.5 py-1.5 rounded-full border transition-colors shadow-xs flex items-center gap-1.5 ${
              isDark 
                ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-200 border-white/10' 
                : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-300'
            }`}
          >
            <Sparkles size={12} className="text-amber-400" /> <span className="hidden xl:inline">Hand to bot</span>
          </button>

          {/* NOTE BUTTON */}
          <button 
            type="button"
            onClick={() => setShowNoteModal(true)}
            title="Add Internal Note"
            className={`p-2 rounded-full border transition-colors ${
              isDark 
                ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-300 border-white/10' 
                : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-300'
            }`}
          >
            <StickyNote size={14} />
          </button>

          {/* TOGGLE CONTACT INFO RIGHT PANEL */}
          <button 
            type="button"
            onClick={() => setShowRightPanel?.(!showRightPanel)}
            title={showRightPanel ? "Hide Contact Details" : "Show Contact Details"}
            className={`p-2 rounded-full border transition-colors ${
              showRightPanel 
                ? 'bg-[#00a884]/20 border-[#00a884]/50 text-[#00a884]' 
                : isDark ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-300 border-white/10' : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-300'
            }`}
          >
            <Info size={14} />
          </button>

          {/* CLOSE / COLLAPSE BUTTON */}
          <button 
            type="button"
            onClick={() => onClose?.()}
            title="Close Chat"
            className={`p-2 rounded-full border transition-colors ${
              isDark 
                ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-300 border-white/10' 
                : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-300'
            }`}
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* 2. CHAT FEED CONTAINER */}
      <div 
        className="flex-1 min-h-0 overflow-y-auto px-4 py-3 custom-scrollbar relative z-10 flex flex-col bg-transparent"
        ref={scrollRef}
        onScroll={handleScroll}
      >
        <div className="relative z-10 flex flex-col w-full">
          {/* Top Reply Window Notification Banner */}
          <div className="my-2 select-none flex justify-center">
            <div className={`px-4 py-1.5 rounded-lg text-xs font-medium max-w-xl flex items-center justify-center gap-2 shadow-2xs border ${
              isDark ? 'bg-[#182229] border-[#222d34] text-[#ffd279]' : 'bg-[#ffeecd] border-[#ffecb3] text-[#54656f]'
            }`}>
              <FaLock size={10} className="text-amber-500 shrink-0" />
              <span>WhatsApp Business messages. Reply window: ⏱ 17h 15m (free replies).</span>
            </div>
          </div>

          {/* Messages grouped by date */}
          {Object.keys(groupedMessages).length === 0 ? (
            <div className="my-8 text-center text-xs text-slate-400">
              No messages yet. Send a template or reply to start.
            </div>
          ) : (
            Object.keys(groupedMessages).map(dateLabel => (
              <React.Fragment key={dateLabel}>
                {/* Date Pill (TODAY, YESTERDAY, etc.) */}
                <div className="flex justify-center my-3 select-none">
                  <span className={`text-[10px] font-bold px-3 py-1 rounded-lg uppercase tracking-wider shadow-2xs border ${
                    isDark ? 'bg-[#182229] text-[#8696a0] border-[#222d34]' : 'bg-white text-[#54656f] border-slate-200'
                  }`}>
                    {dateLabel}
                  </span>
                </div>

                {/* Messages in this date */}
                {groupedMessages[dateLabel].map((msg, idx) => renderMessageBubble(msg, idx))}
              </React.Fragment>
            ))
          )}
        </div>
      </div>

      {/* 3. BOTTOM ACTIONS & INPUT AREA */}
      <div className={`p-3 border-t relative z-20 shrink-0 transition-colors ${
        isDark ? 'bg-slate-900/95 border-white/10' : 'bg-slate-100/90 border-slate-200'
      }`}>
        {/* Quick Action Pills: [Template] [Catalog] [Gallery] */}
        <div className="flex items-center gap-2 mb-2">
          <button 
            type="button"
            onClick={() => setShowMetaTemplates(true)}
            className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border shadow-2xs transition-colors cursor-pointer ${
              isDark ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-200 border-white/10' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
            }`}
          >
            <FaFileAlt size={11} className="text-[#00a884]" /> Template
          </button>

          <button 
            type="button"
            onClick={() => toast.success("Catalog: Free Seminar 2026 Batch Info")}
            className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border shadow-2xs transition-colors cursor-pointer ${
              isDark ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-200 border-white/10' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
            }`}
          >
            <FaBookOpen size={11} className="text-blue-500" /> Catalog
          </button>

          <button 
            type="button"
            onClick={() => document.getElementById('chat-file-input')?.click()}
            className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border shadow-2xs transition-colors cursor-pointer ${
              isDark ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-200 border-white/10' : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
            }`}
          >
            <FaImages size={11} className="text-purple-500" /> Gallery
          </button>
        </div>

        {/* Selected file preview pill */}
        {selectedFile && (
          <div className="mb-2 p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
            <span className="truncate font-semibold">{selectedFile.name}</span>
            <button onClick={() => setSelectedFile(null)} className="p-1 hover:text-red-500 cursor-pointer"><FaTimes /></button>
          </div>
        )}

        {/* Main Input Row */}
        <form onSubmit={handleSend} className="flex items-center gap-2">
          {/* File input (hidden) */}
          <input 
            type="file" 
            id="chat-file-input" 
            className="hidden" 
            onChange={(e) => { if (e.target.files?.[0]) setSelectedFile(e.target.files[0]); }}
          />

          {/* Paperclip */}
          <button 
            type="button"
            onClick={() => document.getElementById('chat-file-input')?.click()}
            className="p-2 rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <FaPaperclip size={16} />
          </button>

          {/* Microphone */}
          <button 
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              isRecording ? 'text-rose-500 animate-pulse' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10'
            }`}
          >
            {isRecording ? <FaStop size={16} /> : <FaMicrophone size={16} />}
          </button>
          {isRecording && (
            <span className="text-xs font-bold text-rose-500">{recordingDuration}s</span>
          )}

          {/* Text Input with Singlish Transliteration */}
          <div className="flex-1 w-full">
            <ReactTransliterate 
              renderComponent={(props) => (
                <textarea 
                  {...props} 
                  rows={1}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend(e);
                    }
                  }}
                  placeholder="Type a message... (Singlish supported)" 
                  className={`w-full py-2.5 px-4 text-xs rounded-xl outline-none resize-none transition-colors border shadow-xs ${
                    isDark 
                      ? 'bg-[#111b21] border-[#2a3942] text-white placeholder-slate-500 focus:border-[#00a884]' 
                      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-400 focus:border-[#00a884] focus:ring-1 focus:ring-[#00a884]/30'
                  }`}
                />
              )}
              value={newMessage}
              onChangeText={(text) => setNewMessage(text)}
              lang="si"
              offsetX={0}
              offsetY={10}
              containerClassName="w-full"
            />
          </div>

          {/* Green Send Button */}
          <button 
            type="submit"
            disabled={isSending || (!newMessage.trim() && !selectedFile)}
            className="w-10 h-10 rounded-full bg-[#00a884] hover:bg-[#02906f] disabled:opacity-50 text-white flex items-center justify-center shrink-0 shadow-xs transition-all active:scale-95 cursor-pointer"
          >
            <FaPaperPlane size={14} className="translate-x-[-1px]" />
          </button>
        </form>
      </div>

      {/* DIALER MODAL */}
      {showDialerModal && (
        <OutboundDialerModal 
          selectedLead={selectedLead} 
          onClose={() => setShowDialerModal(false)}
        />
      )}

      {/* META TEMPLATES MODAL */}
      {showMetaTemplates && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
                <FaBolt className="text-[#00a884]" /> Approved Meta Templates
              </h3>
              <button onClick={() => setShowMetaTemplates(false)} className="text-slate-400 hover:text-slate-600"><FaTimes /></button>
            </div>
            <div className="max-h-80 overflow-y-auto space-y-2 custom-scrollbar">
              {metaTemplates.length === 0 ? (
                <div className="text-center p-6 text-xs text-slate-400">No templates found</div>
              ) : (
                metaTemplates.map(tpl => (
                  <div key={tpl.id} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700/60 hover:border-[#00a884] transition-all flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">{tpl.name}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{tpl.text || tpl.content}</p>
                    </div>
                    <button 
                      onClick={() => {
                        handleSend(null, tpl.text || tpl.content || `[Template] ${tpl.name}`);
                        setShowMetaTemplates(false);
                      }}
                      className="px-3 py-1.5 bg-[#00a884] text-white rounded-lg text-xs font-semibold shrink-0 ml-3"
                    >
                      Send
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* INTERNAL NOTE MODAL */}
      {showNoteModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2">
                <StickyNote className="text-amber-500" size={16} /> Add Internal Note
              </h3>
              <button onClick={() => setShowNoteModal(false)} className="text-slate-400 hover:text-slate-600"><FaTimes /></button>
            </div>
            <p className="text-xs text-slate-500 mb-3">This note is visible only to internal staff and AI bots. The customer will NEVER see this.</p>
            <textarea 
              rows={4}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write an internal note or summary..."
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white outline-none focus:border-amber-500 mb-4"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowNoteModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button onClick={handleAddInternalNote} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold">Save Note</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
