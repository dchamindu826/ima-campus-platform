import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ReactTransliterate } from 'react-transliterate';
import 'react-transliterate/dist/index.css';
import axios from '../../api/axios';
import { resolveAvatarUrl } from '../../utils/avatarUtils';
import {
  FaPaperPlane, FaPaperclip, FaSun, FaMoon, FaMicrophone, FaReply,
  FaTimes, FaFilePdf, FaBolt, FaStop, FaLock, FaClock, FaFileAlt,
  FaTrash, FaPen, FaPlus, FaFileWord, FaFileExcel, FaFile, FaPlay, FaPause, FaDownload
} from 'react-icons/fa';
import { Phone, StickyNote, X, Info, SmilePlus, Zap, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import OutboundDialerModal from '../AfterSeminarCRM/CRM/OutboundDialerModal';
import { useCall } from '../../contexts/CallContext';
import { getAvatarColor, getInitials } from '../../utils/crmUiHelpers';

const BACKEND_URL = axios.defaults.baseURL ? axios.defaults.baseURL.replace(/\/api\/?$/, '') : '';
const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
const COMPOSER_EMOJIS = ['😀', '😊', '😂', '🙏', '👍', '❤️', '🔥', '🎉', '✅', '📚', '📞', '⏰', '👇', '💯', '🤝', '😢'];
const MAX_UPLOAD_MB = 16;
const PLACEHOLDER_TEXTS = ['IMAGE Message', 'AUDIO Message', 'VIDEO Message', 'DOCUMENT Message', 'STICKER Message', 'Sent Media', 'Received Media'];

const mediaSrc = (url) => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) return url;
  return `${BACKEND_URL}${url.startsWith('/') ? '' : '/'}${url}`;
};

const formatDateLabel = (dateString) => {
  const d = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'TODAY';
  if (d.toDateString() === yesterday.toDateString()) return 'YESTERDAY';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const fmtTime = (d) => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const fmtSecs = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** "[Replying to: "xyz..."]\n\nbody" → { quote, body } */
const splitQuote = (text = '') => {
  if (text.startsWith('[Replying to: "')) {
    const end = text.indexOf('"]\n\n');
    if (end !== -1) return { quote: text.substring(15, end), body: text.substring(end + 4) };
  }
  return { quote: null, body: text };
};

const mediaKind = (msg) => {
  const t = String(msg.mediaType || '').toLowerCase();
  const u = String(msg.mediaUrl || '').toLowerCase();
  if (t.includes('webp') || u.endsWith('.webp') || t === 'sticker') return 'sticker';
  if (t.includes('image') || /\.(jpe?g|png|gif)$/.test(u)) return 'image';
  if (t.includes('video') || /\.(mp4|3gp|mov)$/.test(u)) return 'video';
  if (t.includes('audio') || t.includes('ogg') || t.includes('opus') || /\.(ogg|mp3|m4a|aac|amr|opus|webm)$/.test(u)) return 'audio';
  if (t.includes('pdf') || u.endsWith('.pdf')) return 'pdf';
  return 'file';
};

const fileIcon = (name = '') => {
  const n = name.toLowerCase();
  if (n.endsWith('.pdf')) return <FaFilePdf className="text-rose-500" size={22} />;
  if (n.endsWith('.doc') || n.endsWith('.docx')) return <FaFileWord className="text-blue-500" size={22} />;
  if (n.endsWith('.xls') || n.endsWith('.xlsx') || n.endsWith('.csv')) return <FaFileExcel className="text-emerald-600" size={22} />;
  return <FaFile className="text-slate-500" size={22} />;
};

/** Compact WhatsApp-style voice note player */
function VoicePlayer({ src, isDark, outbound }) {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);

  const toggle = () => {
    const a = ref.current;
    if (!a) return;
    if (a.paused) a.play().catch(() => toast.error('This audio format cannot play in this browser. Use download.'));
    else a.pause();
  };

  const accent = outbound ? (isDark ? 'bg-emerald-300' : 'bg-emerald-600') : 'bg-sky-500';
  return (
    <div className="flex items-center gap-2.5 min-w-[230px] py-1">
      <button type="button" onClick={toggle} className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-white ${outbound ? 'bg-emerald-600' : 'bg-sky-500'} shadow-sm`}>
        {playing ? <FaPause size={12} /> : <FaPlay size={12} className="translate-x-[1px]" />}
      </button>
      <div className="flex-1 min-w-0">
        <div
          className={`h-1.5 rounded-full cursor-pointer ${isDark ? 'bg-white/15' : 'bg-black/10'}`}
          onClick={(e) => {
            const a = ref.current;
            if (!a || !duration) return;
            const r = e.currentTarget.getBoundingClientRect();
            a.currentTime = ((e.clientX - r.left) / r.width) * duration;
          }}
        >
          <div className={`h-full rounded-full ${accent}`} style={{ width: `${duration ? (progress / duration) * 100 : 0}%` }} />
        </div>
        <div className={`flex justify-between mt-1 text-[10px] ${isDark ? 'text-[#8696a0]' : 'text-[#667781]'}`}>
          <span>{fmtSecs(playing || progress ? progress : duration)}</span>
          <span className="flex items-center gap-2">
            <button type="button" className="font-bold" onClick={() => { const n = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1; setRate(n); if (ref.current) ref.current.playbackRate = n; }}>{rate}x</button>
            <a href={src} download target="_blank" rel="noreferrer" title="Download"><FaDownload size={9} /></a>
          </span>
        </div>
      </div>
      <audio
        ref={ref}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setProgress(0); }}
        onTimeUpdate={(e) => setProgress(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
        className="hidden"
      />
    </div>
  );
}

export default function ChatArea({ selectedLead, businessId, onClose, showRightPanel, setShowRightPanel }) {
  const { startOutboundCall, socket } = useCall?.() || {};
  const user = useMemo(() => JSON.parse(localStorage.getItem('user') || '{}'), []);

  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const isSendingRef = useRef(false);

  const [chatTheme, setChatTheme] = useState(() => localStorage.getItem('free_seminar_chat_theme') || 'light');
  const isDark = chatTheme === 'dark';

  // attachments + voice
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const mediaRecorderRef = useRef(null);
  const audioChunks = useRef([]);
  const discardRecordingRef = useRef(false);
  const timerRef = useRef(null);
  const fileInputRef = useRef(null);

  // reply / reactions / emoji
  const [replyingTo, setReplyingTo] = useState(null);
  const [reactionPickerFor, setReactionPickerFor] = useState(null);
  const [showComposerEmoji, setShowComposerEmoji] = useState(false);

  // templates / notes / dialer
  const [metaTemplates, setMetaTemplates] = useState([]);
  const [showMetaTemplates, setShowMetaTemplates] = useState(false);
  const [showDialerModal, setShowDialerModal] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [noteContent, setNoteContent] = useState('');

  // quick replies
  const [quickReplies, setQuickReplies] = useState([]);
  const [qrSuggestIndex, setQrSuggestIndex] = useState(0);
  const [showQrManager, setShowQrManager] = useState(false);
  const [qrForm, setQrForm] = useState({ id: null, name: '', message: '', attachment: null, attachmentName: '' });
  const [qrSaving, setQrSaving] = useState(false);

  const [lightbox, setLightbox] = useState(null);
  const scrollRef = useRef(null);
  const isUserScrolledUp = useRef(false);

  const displayName = selectedLead?.name || selectedLead?.phone || 'Contact';
  const avatarInitials = getInitials(selectedLead?.name, selectedLead?.phone);
  const avatarColors = getAvatarColor(displayName);
  const contactAvatarUrl = resolveAvatarUrl([selectedLead?.image, selectedLead?.avatar], selectedLead?.phone, axios.defaults.baseURL);

  const authHeaders = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });

  // ───────────── data ─────────────
  const scrollToBottom = (force = false) => {
    if (!scrollRef.current) return;
    if (force || !isUserScrolledUp.current) {
      setTimeout(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, 60);
    }
  };

  const fetchMessages = useCallback(async (showLoading = true) => {
    if (!selectedLead?.id) return;
    if (showLoading) setLoading(true);
    try {
      const res = await axios.get(`/coordinator-crm/messages/${selectedLead.id}`, { headers: authHeaders() });
      setMessages(Array.isArray(res.data) ? res.data : []);
      scrollToBottom();
    } catch (e) {
      if (showLoading) toast.error('Could not load messages');
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [selectedLead?.id]);

  const fetchMetaTemplates = useCallback(async () => {
    try {
      const res = await axios.get('/coordinator-crm/meta-templates', { headers: authHeaders(), params: { businessId } });
      const list = Array.isArray(res.data) ? res.data : (res.data?.templates || []);
      setMetaTemplates(list.filter(t => !t.status || String(t.status).toUpperCase() === 'APPROVED'));
    } catch (e) { /* ignore */ }
  }, [businessId]);

  const fetchQuickReplies = useCallback(async () => {
    try {
      const res = await axios.get('/coordinator-crm/quick-replies', { headers: authHeaders() });
      setQuickReplies(Array.isArray(res.data) ? res.data : []);
    } catch (e) { /* ignore */ }
  }, []);

  useEffect(() => { fetchQuickReplies(); }, [fetchQuickReplies]);
  useEffect(() => { fetchMetaTemplates(); }, [fetchMetaTemplates]);

  useEffect(() => {
    if (!selectedLead?.id) return undefined;
    isUserScrolledUp.current = false;
    setReplyingTo(null);
    setReactionPickerFor(null);
    fetchMessages(true);
    const interval = setInterval(() => fetchMessages(false), 10000);
    let onInbound;
    if (socket) {
      onInbound = (data) => { if (!data?.leadId || String(data.leadId) === String(selectedLead.id)) fetchMessages(false); };
      socket.on('new_inbound_message', onInbound);
    }
    return () => {
      clearInterval(interval);
      if (socket && onInbound) socket.off('new_inbound_message', onInbound);
    };
  }, [selectedLead?.id, fetchMessages, socket]);

  useEffect(() => {
    if (!selectedFile || !(selectedFile.type?.startsWith('image') || selectedFile.type?.startsWith('audio'))) { setFilePreviewUrl(null); return undefined; }
    const url = URL.createObjectURL(selectedFile);
    setFilePreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);

  useEffect(() => () => clearInterval(timerRef.current), []);

  // 24h customer-service window from the last INBOUND message
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  const windowInfo = useMemo(() => {
    const lastInbound = [...messages].reverse().find(m => m.direction === 'inbound' && m.mediaType !== 'reaction');
    if (!lastInbound) return { open: false, label: 'No reply window — send a template' };
    const msLeft = new Date(lastInbound.createdAt).getTime() + 24 * 3600 * 1000 - now;
    if (msLeft <= 0) return { open: false, label: '24h window closed — send a template' };
    const h = Math.floor(msLeft / 3600000);
    const m = Math.floor((msLeft % 3600000) / 60000);
    return { open: true, urgent: msLeft < 3600000, label: `${h}h ${m}m left to reply free` };
  }, [messages, now]);

  const groupedMessages = useMemo(() => {
    const groups = [];
    messages.forEach(msg => {
      const label = formatDateLabel(msg.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.label === label) last.items.push(msg);
      else groups.push({ label, items: [msg] });
    });
    return groups;
  }, [messages]);

  // ───────────── quick replies ( / trigger ) ─────────────
  const slashQuery = useMemo(() => {
    const m = newMessage.match(/(?:^|\s)\/([\w඀-෿-]*)$/);
    return m ? m[1].toLowerCase() : null;
  }, [newMessage]);

  const qrSuggestions = useMemo(() => {
    if (slashQuery === null) return [];
    return quickReplies.filter(q => q.name.toLowerCase().includes(slashQuery)).slice(0, 8);
  }, [slashQuery, quickReplies]);

  useEffect(() => { setQrSuggestIndex(0); }, [slashQuery]);

  const dataUrlToFile = async (dataUrl, baseName) => {
    const blob = await (await fetch(dataUrl)).blob();
    const mime = blob.type || 'application/octet-stream';
    let ext = (mime.split('/')[1] || 'bin').split(';')[0];
    if (ext === 'mpeg') ext = 'mp3';
    if (ext === 'plain') ext = 'txt';
    return new File([blob], `${baseName}.${ext}`, { type: mime });
  };

  const applyQuickReply = async (qr) => {
    const before = newMessage.replace(/(?:^|\s)\/[\w඀-෿-]*$/, (m) => (m.startsWith(' ') ? ' ' : ''));
    setNewMessage(`${before}${qr.message || ''}`);
    if (qr.attachment) {
      try { setSelectedFile(await dataUrlToFile(qr.attachment, qr.name)); }
      catch (e) { toast.error('Could not load the quick reply attachment'); }
    }
  };

  const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

  const saveQuickReply = async (e) => {
    e.preventDefault();
    const name = qrForm.name.trim().replace(/^\/+/, '').replace(/\s+/g, '_');
    if (!name) return toast.error('Give the quick reply a short name (used after /)');
    if (!qrForm.message.trim() && !qrForm.attachment) return toast.error('Add a message or an attachment');
    if (quickReplies.some(q => q.name.toLowerCase() === name.toLowerCase() && q.id !== qrForm.id)) {
      return toast.error(`/${name} already exists`);
    }
    setQrSaving(true);
    try {
      const payload = { name, message: qrForm.message, attachment: qrForm.attachment || undefined, removeAttachment: !qrForm.attachment };
      if (qrForm.id) {
        const res = await axios.put(`/coordinator-crm/quick-replies/${qrForm.id}`, payload, { headers: authHeaders() });
        setQuickReplies(prev => prev.map(q => (q.id === qrForm.id ? res.data : q)));
        toast.success(`/${name} updated`);
      } else {
        const res = await axios.post('/coordinator-crm/quick-replies', payload, { headers: authHeaders() });
        setQuickReplies(prev => [res.data, ...prev]);
        toast.success(`/${name} saved`);
      }
      setQrForm({ id: null, name: '', message: '', attachment: null, attachmentName: '' });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save quick reply');
    } finally {
      setQrSaving(false);
    }
  };

  const deleteQuickReply = async (qr) => {
    if (!window.confirm(`Delete /${qr.name}?`)) return;
    try {
      await axios.delete(`/coordinator-crm/quick-replies/${qr.id}`, { headers: authHeaders() });
      setQuickReplies(prev => prev.filter(q => q.id !== qr.id));
      if (qrForm.id === qr.id) setQrForm({ id: null, name: '', message: '', attachment: null, attachmentName: '' });
      toast.success('Deleted');
    } catch (e) { toast.error('Failed to delete'); }
  };

  // ───────────── send ─────────────
  const pickFile = (file) => {
    if (!file) return;
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) return toast.error(`File is larger than ${MAX_UPLOAD_MB} MB`);
    setSelectedFile(file);
  };

  const handleSend = async (e, opts = {}) => {
    if (e) e.preventDefault();
    if (isSendingRef.current || !selectedLead?.id) return;
    const text = (opts.text ?? newMessage).trim();
    const file = opts.file ?? selectedFile;
    if (!text && !file && !opts.template) return;

    isSendingRef.current = true;
    setIsSending(true);
    const targetLeadId = selectedLead.id;
    try {
      const formData = new FormData();
      formData.append('leadId', targetLeadId);
      formData.append('senderName', user.firstName || 'Staff');
      formData.append('message', text);
      if (opts.template) {
        formData.append('isTemplate', 'true');
        formData.append('templateName', opts.template.name);
        formData.append('templateLanguage', opts.template.language || 'en');
        formData.append('localUIMessage', opts.template.text || `[Template] ${opts.template.name}`);
      } else if (replyingTo) {
        if (replyingTo.metaMessageId) formData.append('replyToMetaId', replyingTo.metaMessageId);
        const quoted = splitQuote(replyingTo.message || '').body;
        const q = (PLACEHOLDER_TEXTS.includes(quoted) || !quoted ? 'Media' : quoted).replace(/\n/g, ' ').substring(0, 40);
        formData.append('localUIMessage', `[Replying to: "${q}..."]\n\n${text}`);
      } else {
        formData.append('localUIMessage', text);
      }
      if (file && !opts.template) formData.append('media', file);

      const res = await axios.post('/coordinator-crm/messages', formData, { headers: { ...authHeaders(), 'Content-Type': 'multipart/form-data' } });
      if (selectedLead?.id === targetLeadId && res.data) setMessages(prev => [...prev, { ...res.data, reactions: [] }]);
      if (!opts.keepComposer) {
        setNewMessage('');
        setSelectedFile(null);
      }
      setReplyingTo(null);
      isUserScrolledUp.current = false;
      scrollToBottom(true);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to send message', { duration: 5000 });
    } finally {
      isSendingRef.current = false;
      setIsSending(false);
    }
  };

  // ───────────── voice notes (iPhone + Android) ─────────────
  // Browsers record webm (Chrome/Android), ogg (Firefox) or mp4 (Safari/iPhone).
  // The server converts every voice note to OGG/Opus and uploads it to WhatsApp,
  // which is the format both iPhone and Android WhatsApp play as a voice note.
  const pickRecorderMime = () => {
    if (typeof MediaRecorder === 'undefined') return '';
    const options = ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac'];
    return options.find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      toast.error('Voice recording needs HTTPS and microphone permission');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      const mimeType = pickRecorderMime();
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      audioChunks.current = [];
      discardRecordingRef.current = false;
      recorder.ondataavailable = (ev) => { if (ev.data.size > 0) audioChunks.current.push(ev.data); };
      recorder.onstop = () => {
        stream.getTracks().forEach(t => t.stop());
        if (discardRecordingRef.current || audioChunks.current.length === 0) return;
        const mime = recorder.mimeType || mimeType || 'audio/webm';
        const ext = mime.includes('mp4') || mime.includes('aac') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
        const blob = new Blob(audioChunks.current, { type: mime });
        setSelectedFile(new File([blob], `voice_note_${Date.now()}.${ext}`, { type: mime }));
      };
      recorder.start(250);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingDuration(0);
      clearInterval(timerRef.current);
      timerRef.current = setInterval(() => setRecordingDuration(p => p + 1), 1000);
    } catch (err) {
      toast.error('Microphone access denied');
    }
  };

  const stopRecording = (discard = false) => {
    discardRecordingRef.current = discard;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') rec.stop();
    clearInterval(timerRef.current);
    setIsRecording(false);
  };

  // ───────────── reactions ─────────────
  const handleReaction = async (msg, emoji) => {
    setReactionPickerFor(null);
    if (!msg.metaMessageId) return toast.error('This message cannot be reacted to');
    const mine = (msg.reactions || []).find(r => r.from === 'staff');
    const next = mine?.emoji === emoji ? '' : emoji;
    setMessages(prev => prev.map(m => {
      if (m.id !== msg.id) return m;
      const others = (m.reactions || []).filter(r => r.from !== 'staff');
      return { ...m, reactions: next ? [...others, { emoji: next, from: 'staff', by: user.firstName }] : others };
    }));
    try {
      await axios.post('/coordinator-crm/messages/react', { leadId: selectedLead.id, metaMessageId: msg.metaMessageId, emoji: next }, { headers: authHeaders() });
    } catch (err) {
      toast.error(err.response?.data?.error || 'Reaction failed');
      fetchMessages(false);
    }
  };

  // ───────────── internal note ─────────────
  const handleAddInternalNote = async () => {
    if (!noteContent.trim()) return;
    try {
      const res = await axios.post('/coordinator-crm/messages', {
        leadId: selectedLead.id, senderName: user.firstName || 'Staff', message: noteContent.trim(), isInternalNote: true
      }, { headers: authHeaders() });
      setMessages(prev => [...prev, { ...res.data, reactions: [] }]);
      setNoteContent('');
      setShowNoteModal(false);
      scrollToBottom(true);
      toast.success('Internal note saved (student cannot see it)');
    } catch (e) {
      toast.error('Failed to add note');
    }
  };

  const handleMarkUnread = async () => {
    try {
      await axios.post('/coordinator-crm/leads/bulk-action', { action: 'MARK_UNREAD', leadIds: [selectedLead.id] }, { headers: authHeaders() });
      toast.success('Marked as unread');
      onClose?.();
    } catch (e) { toast.error('Failed'); }
  };

  // ───────────── render helpers ─────────────
  const subText = isDark ? 'text-[#8696a0]' : 'text-[#667781]';

  const renderMedia = (msg, outbound) => {
    if (!msg.mediaUrl) return null;
    const src = mediaSrc(msg.mediaUrl);
    const kind = mediaKind(msg);
    const fileName = decodeURIComponent(String(msg.mediaUrl).split('/').pop() || 'Document');
    if (kind === 'sticker') {
      const cleanMedia = msg.mediaUrl.startsWith('/') ? msg.mediaUrl : `/${msg.mediaUrl}`;
      return (
        <img
          src={src}
          alt="sticker"
          className="w-32 h-32 object-contain drop-shadow-md"
          loading="lazy"
          onError={(e) => {
            if (!e.target.dataset.retried) {
              e.target.dataset.retried = 'true';
              e.target.src = cleanMedia;
            }
          }}
        />
      );
    }
    if (kind === 'image') {
      return (
        <button type="button" onClick={() => setLightbox(src)} className="block mb-1 rounded-lg overflow-hidden">
          <img src={src} alt="attachment" className="max-h-72 max-w-[280px] w-full object-cover rounded-lg" loading="lazy" />
        </button>
      );
    }
    if (kind === 'video') return <video src={src} controls preload="metadata" className="max-w-[300px] w-full rounded-lg mb-1" />;
    if (kind === 'audio') return <VoicePlayer src={src} isDark={isDark} outbound={outbound} />;
    return (
      <a href={src} target="_blank" rel="noreferrer" className={`flex items-center gap-3 p-2.5 mb-1 rounded-xl min-w-[220px] ${isDark ? 'bg-black/20 hover:bg-black/30' : 'bg-black/5 hover:bg-black/10'}`}>
        {kind === 'pdf' ? <FaFilePdf className="text-rose-500" size={26} /> : fileIcon(fileName)}
        <div className="min-w-0 flex-1">
          <div className="text-xs font-bold truncate">{msg.message && !PLACEHOLDER_TEXTS.includes(msg.message) ? splitQuote(msg.message).body.split('\n')[0] : fileName}</div>
          <div className={`text-[10px] uppercase ${subText}`}>{kind === 'pdf' ? 'PDF' : fileName.split('.').pop()} · tap to open</div>
        </div>
        <FaDownload size={12} className={subText} />
      </a>
    );
  };

  const renderBubble = (msg) => {
    const text = msg.message || '';
    const outbound = msg.direction === 'outbound';
    const isNote = msg.senderType === 'INTERNAL_NOTE' || text.startsWith('[Internal Note');
    const isSystem = msg.senderType === 'SYSTEM_EVENT' || /customer assigned to|auto-assign|handed off/i.test(text);
    const isMissedCall = /missed call/i.test(text) && !msg.mediaUrl;

    if (isSystem) {
      return (
        <div key={msg.id} className="my-2.5 flex justify-center px-4">
          <div className={`px-4 py-1.5 rounded-full text-[11px] font-medium text-center ${isDark ? 'bg-[#182229] text-slate-300' : 'bg-white/90 text-slate-600 shadow-sm'}`}>
            {text.replace(/^\[.*?\]\s*/, '')}
          </div>
        </div>
      );
    }
    if (isMissedCall) {
      return (
        <div key={msg.id} className="my-2 flex justify-center">
          <span className="bg-rose-100 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/50 text-rose-700 dark:text-rose-300 px-3.5 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5">
            <Phone size={11} /> {text}
          </span>
        </div>
      );
    }
    if (isNote) {
      const header = text.match(/^\[Internal Note(?: • ([^\]]+))?\]/);
      return (
        <div key={msg.id} className="my-3 mx-auto max-w-xl w-full px-2">
          <div className="bg-amber-50 dark:bg-[#36240d] border border-amber-300 dark:border-amber-700 border-dashed rounded-xl p-3 text-xs text-amber-900 dark:text-amber-100">
            <div className="flex items-center justify-between font-bold text-[10.5px] uppercase tracking-wider mb-1 text-amber-700 dark:text-amber-400">
              <span className="flex items-center gap-1.5"><StickyNote size={12} /> Internal note · {header?.[1] || msg.senderName || 'Staff'} · student can’t see</span>
              <span className="font-medium normal-case">{fmtTime(msg.createdAt)}</span>
            </div>
            <p className="whitespace-pre-wrap leading-relaxed">{text.replace(/^\[Internal Note.*?\]\n*/, '')}</p>
          </div>
        </div>
      );
    }

    const kind = msg.mediaUrl ? mediaKind(msg) : null;
    const { quote, body } = splitQuote(text);
    const showBody = body && !(msg.mediaUrl && (PLACEHOLDER_TEXTS.includes(body) || kind === 'file' || kind === 'pdf' || kind === 'sticker'));
    const isSticker = kind === 'sticker' && !quote;
    const senderHeader = outbound
      ? (msg.senderType === 'AI_BOT' ? 'AI bot' : msg.senderType === 'SYSTEM' ? 'Auto-reply' : (msg.senderName || 'Staff'))
      : null;
    const reactions = msg.reactions || [];

    const bubbleBase = isSticker
      ? 'bg-transparent'
      : outbound
        ? (isDark ? 'bg-[#005c4b] text-[#e9edef]' : 'bg-[#d9fdd3] text-[#111b21]')
        : (isDark ? 'bg-[#202c33] text-[#e9edef]' : 'bg-white text-[#111b21]');

    return (
      <div key={msg.id} className={`flex w-full mb-1.5 ${outbound ? 'justify-end' : 'justify-start'} ${reactions.length ? 'mb-4' : ''}`}>
        <div className={`group relative flex items-center gap-1 max-w-[86%] sm:max-w-[70%] ${outbound ? 'flex-row-reverse' : ''}`}>
          <div className={`relative px-2.5 py-1.5 text-[13.5px] leading-relaxed rounded-xl shadow-sm select-text ${bubbleBase} ${outbound ? 'rounded-tr-sm' : 'rounded-tl-sm'}`}>
            {senderHeader && !isSticker && (
              <div className={`text-[11px] font-bold mb-0.5 ${isDark ? 'text-[#25d366]' : 'text-[#008069]'}`}>{senderHeader}</div>
            )}
            {quote && (
              <div className={`mb-1 px-2.5 py-1.5 rounded-lg border-l-4 text-[12px] ${outbound ? 'border-emerald-700' : 'border-sky-500'} ${isDark ? 'bg-black/25 text-slate-300' : 'bg-black/5 text-slate-600'}`}>
                <div className={`text-[10.5px] font-bold ${outbound ? 'text-emerald-700 dark:text-emerald-300' : 'text-sky-600'}`}>{outbound ? 'Student' : 'You'}</div>
                <div className="line-clamp-2">{quote}</div>
              </div>
            )}
            {renderMedia(msg, outbound)}
            {showBody && <p className="whitespace-pre-wrap break-words px-0.5">{body}</p>}
            <div className={`flex items-center justify-end gap-1 text-[10px] mt-0.5 select-none ${isSticker ? 'bg-black/40 text-white rounded-full px-1.5 w-fit ml-auto' : subText}`}>
              {fmtTime(msg.createdAt)}
              {outbound && <CheckCheck size={13} className={msg.metaMessageId ? 'text-sky-500' : ''} />}
            </div>

            {reactions.length > 0 && (
              <div className={`absolute -bottom-3.5 ${outbound ? 'right-2' : 'left-2'} flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[13px] shadow border ${isDark ? 'bg-[#202c33] border-[#0b141a]' : 'bg-white border-slate-100'}`}
                title={reactions.map(r => `${r.emoji} ${r.from === 'customer' ? 'Student' : r.by || 'Staff'}`).join('\n')}>
                {reactions.map((r, i) => <span key={i}>{r.emoji}</span>)}
                {reactions.length > 1 && <span className={`text-[10px] ml-0.5 ${subText}`}>{reactions.length}</span>}
              </div>
            )}
          </div>

          {/* hover actions */}
          <div className={`flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity ${reactionPickerFor === msg.id ? 'opacity-100' : ''}`}>
            <button type="button" title="Reply" onClick={() => { setReplyingTo(msg); setReactionPickerFor(null); }}
              className={`w-7 h-7 rounded-full flex items-center justify-center ${isDark ? 'bg-[#202c33] text-slate-300 hover:text-white' : 'bg-white text-slate-500 hover:text-slate-900'} shadow`}>
              <FaReply size={11} />
            </button>
            {msg.metaMessageId && (
              <button type="button" title="React" onClick={() => setReactionPickerFor(reactionPickerFor === msg.id ? null : msg.id)}
                className={`w-7 h-7 rounded-full flex items-center justify-center ${isDark ? 'bg-[#202c33] text-slate-300 hover:text-white' : 'bg-white text-slate-500 hover:text-slate-900'} shadow`}>
                <SmilePlus size={14} />
              </button>
            )}
          </div>

          {reactionPickerFor === msg.id && (
            <div className={`absolute z-30 -top-11 ${outbound ? 'right-0' : 'left-0'} flex items-center gap-1 px-2 py-1.5 rounded-full shadow-xl border ${isDark ? 'bg-[#233138] border-white/10' : 'bg-white border-slate-200'}`}>
              {REACTIONS.map(em => {
                const active = reactions.some(r => r.from === 'staff' && r.emoji === em);
                return (
                  <button key={em} type="button" onClick={() => handleReaction(msg, em)}
                    className={`text-xl leading-none w-8 h-8 rounded-full hover:scale-125 transition-transform ${active ? 'bg-emerald-500/20' : ''}`}>{em}</button>
                );
              })}
              <button type="button" onClick={() => setReactionPickerFor(null)} className={`ml-1 ${subText}`}><FaTimes size={11} /></button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const btnSoft = isDark
    ? 'bg-[#111b21] hover:bg-[#2a3942] text-slate-200 border-white/10'
    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300';

  // ───────────── UI ─────────────
  return (
    <div
      className={`flex-1 min-w-[340px] h-full flex flex-col rounded-2xl overflow-hidden shadow-xl border relative transition-colors ${isDark ? 'bg-[#0b141a] border-white/10 text-white' : 'bg-[#efeae2] border-slate-200 text-[#111b21]'}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => { e.preventDefault(); pickFile(e.dataTransfer.files?.[0]); }}
    >
      <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: `url(${isDark ? '/whatsapp-bg-dark.png' : '/whatsapp-bg-light.png'})`, backgroundSize: '412px', opacity: isDark ? 0.3 : 0.5 }} />

      {/* HEADER */}
      <div className={`px-4 py-2.5 flex items-center justify-between border-b z-20 shrink-0 ${isDark ? 'bg-[#202c33] border-white/5' : 'bg-[#f0f2f5] border-[#e9edef]'}`}>
        <button type="button" className="flex items-center gap-3 min-w-0 flex-1 text-left mr-2" onClick={() => setShowRightPanel?.(p => !p)} title="Contact info">
          <div className="relative shrink-0">
            {contactAvatarUrl ? (
              <img src={contactAvatarUrl} alt="" className="w-10 h-10 rounded-full object-cover"
                onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.nextElementSibling?.classList.remove('hidden'); }} />
            ) : null}
            <div className={`${contactAvatarUrl ? 'hidden ' : ''}w-10 h-10 rounded-full ${avatarColors.bg} text-white flex items-center justify-center font-bold text-sm`}>{avatarInitials}</div>
          </div>
          <div className="min-w-0">
            <h3 className={`font-bold text-sm leading-tight truncate flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-[#111b21]'}`}>
              {displayName}
              {selectedLead?.webUser && <span className="text-[9px] font-black uppercase tracking-wide bg-sky-500/15 text-sky-600 dark:text-sky-400 px-1.5 py-0.5 rounded">Web</span>}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] truncate">
              <span className={`font-semibold flex items-center gap-1 ${!windowInfo.open ? 'text-rose-500' : windowInfo.urgent ? 'text-amber-500' : 'text-emerald-600 dark:text-emerald-400'}`}>
                <FaClock size={9} /> {windowInfo.label}
              </span>
            </div>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" onClick={() => { const n = isDark ? 'light' : 'dark'; setChatTheme(n); localStorage.setItem('free_seminar_chat_theme', n); }}
            title="Chat theme" className={`hidden xl:block p-2 rounded-full border ${btnSoft}`}>
            {isDark ? <FaSun size={13} className="text-amber-400" /> : <FaMoon size={13} />}
          </button>
          <button type="button"
            onClick={() => (startOutboundCall
              ? startOutboundCall({ lead: selectedLead, businessId: selectedLead?.batch?.businessId || businessId, campaignType: 'FREE_SEMINAR' })
              : setShowDialerModal(true))}
            className="bg-[#00a884] hover:bg-[#02906f] text-white text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 active:scale-95">
            <Phone size={12} /> Call
          </button>
          <button type="button" onClick={() => setShowNoteModal(true)} title="Internal note (student can't see)" className={`p-2 rounded-full border ${btnSoft}`}><StickyNote size={14} /></button>
          <button type="button" onClick={handleMarkUnread} title="Mark as unread" className={`hidden 2xl:block text-[11px] font-semibold px-2.5 py-1.5 rounded-full border ${btnSoft}`}>Unread</button>
          <button type="button" onClick={() => setShowRightPanel?.(!showRightPanel)} title="Contact details"
            className={`p-2 rounded-full border ${showRightPanel ? 'bg-[#00a884]/15 border-[#00a884]/50 text-[#00a884]' : btnSoft}`}><Info size={14} /></button>
          <button type="button" onClick={() => onClose?.()} title="Close chat" className={`p-2 rounded-full border ${btnSoft}`}><X size={14} /></button>
        </div>
      </div>

      {/* FEED */}
      <div ref={scrollRef} onScroll={() => {
        const el = scrollRef.current;
        if (el) isUserScrolledUp.current = el.scrollHeight - (el.scrollTop + el.clientHeight) > 120;
        if (reactionPickerFor) setReactionPickerFor(null);
      }} className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-6 py-3 custom-scrollbar relative z-10">
        <div className="flex justify-center my-2">
          <div className={`px-3 py-1.5 rounded-lg text-[11px] font-medium flex items-center gap-2 ${isDark ? 'bg-[#182229] text-[#ffd279]' : 'bg-[#ffeecd] text-[#54656f]'}`}>
            <FaLock size={9} className="text-amber-500" /> WhatsApp Business chat · {windowInfo.label}
          </div>
        </div>

        {loading && messages.length === 0 ? (
          <div className="my-10 text-center text-xs text-slate-400 animate-pulse">Loading messages…</div>
        ) : groupedMessages.length === 0 ? (
          <div className="my-10 text-center text-xs text-slate-400">No messages yet. Send a template to start.</div>
        ) : groupedMessages.map(group => (
          <React.Fragment key={group.label}>
            <div className="flex justify-center my-3 sticky top-0 z-20">
              <span className={`text-[10px] font-bold px-3 py-1 rounded-lg uppercase tracking-wider shadow-sm ${isDark ? 'bg-[#182229] text-[#8696a0]' : 'bg-white text-[#54656f]'}`}>{group.label}</span>
            </div>
            {group.items.map(renderBubble)}
          </React.Fragment>
        ))}
      </div>

      {/* COMPOSER */}
      <div className={`px-3 pt-2 pb-3 border-t relative z-20 shrink-0 ${isDark ? 'bg-[#202c33] border-white/5' : 'bg-[#f0f2f5] border-slate-200'}`}>
        {/* slash suggestions */}
        {qrSuggestions.length > 0 && (
          <div className={`absolute bottom-full left-3 right-3 mb-2 rounded-2xl shadow-2xl border overflow-hidden ${isDark ? 'bg-[#233138] border-white/10' : 'bg-white border-slate-200'}`}>
            <div className={`px-3 py-2 text-[10.5px] font-bold uppercase tracking-wider flex items-center justify-between ${subText}`}>
              <span className="flex items-center gap-1.5"><Zap size={12} className="text-amber-500" /> Quick replies</span>
              <span className="normal-case font-medium">↑ ↓ to move · Enter to insert</span>
            </div>
            {qrSuggestions.map((qr, i) => (
              <button key={qr.id} type="button" onMouseDown={(e) => { e.preventDefault(); applyQuickReply(qr); }}
                className={`w-full text-left px-3 py-2 flex items-start gap-3 ${i === qrSuggestIndex ? (isDark ? 'bg-white/10' : 'bg-emerald-50') : ''}`}>
                <span className="text-xs font-black text-[#00a884] shrink-0">/{qr.name}</span>
                <span className={`text-xs truncate flex-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{qr.message || ''}</span>
                {qr.attachment && <FaPaperclip size={11} className={subText} />}
              </button>
            ))}
          </div>
        )}

        {/* quick action pills */}
        <div className="flex items-center gap-1.5 mb-2 overflow-x-auto [scrollbar-width:none]">
          <button type="button" onClick={() => setShowMetaTemplates(true)} className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border shrink-0 ${btnSoft}`}>
            <FaFileAlt size={11} className="text-[#00a884]" /> Template
          </button>
          <button type="button" onClick={() => setShowQrManager(true)} className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1.5 border shrink-0 ${btnSoft}`}>
            <FaBolt size={11} className="text-amber-500" /> Quick replies <span className={subText}>({quickReplies.length})</span>
          </button>
          {quickReplies.slice(0, 6).map(qr => (
            <button key={qr.id} type="button" onClick={() => applyQuickReply(qr)} title={qr.message || ''}
              className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${isDark ? 'border-[#00a884]/40 text-[#25d366] hover:bg-[#00a884]/10' : 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'}`}>
              /{qr.name}
            </button>
          ))}
        </div>

        {replyingTo && (
          <div className={`mb-2 flex items-stretch rounded-xl overflow-hidden ${isDark ? 'bg-[#111b21]' : 'bg-white'}`}>
            <div className="w-1 bg-[#00a884]" />
            <div className="flex-1 px-3 py-2 min-w-0">
              <div className="text-[11px] font-bold text-[#00a884]">Replying to {replyingTo.direction === 'inbound' ? displayName : 'yourself'}</div>
              <div className={`text-xs truncate ${subText}`}>{replyingTo.mediaUrl ? `📎 ${mediaKind(replyingTo)}` : ''} {splitQuote(replyingTo.message || '').body}</div>
            </div>
            <button type="button" onClick={() => setReplyingTo(null)} className={`px-3 ${subText}`}><FaTimes /></button>
          </div>
        )}

        {selectedFile && !isRecording && (
          <div className={`mb-2 p-2 rounded-xl flex items-center gap-3 ${isDark ? 'bg-[#111b21]' : 'bg-white'}`}>
            {selectedFile.type?.startsWith('audio') ? <div className="flex-1 flex items-center gap-2"><FaMicrophone className="text-[#00a884] shrink-0" />{filePreviewUrl && <audio src={filePreviewUrl} controls className="h-9 w-full" />}</div>
              : filePreviewUrl ? <img src={filePreviewUrl} alt="" className="w-12 h-12 rounded-lg object-cover" />
                : <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-black/5">{fileIcon(selectedFile.name)}</div>}
            {!selectedFile.type?.startsWith('audio') && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold truncate">{selectedFile.name}</div>
                <div className={`text-[10.5px] ${subText}`}>{(selectedFile.size / 1024).toFixed(0)} KB · add a caption below (optional)</div>
              </div>
            )}
            <button type="button" onClick={() => setSelectedFile(null)} className="p-2 text-slate-400 hover:text-rose-500" title="Remove"><FaTrash size={12} /></button>
          </div>
        )}

        {isRecording ? (
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => stopRecording(true)} title="Cancel" className="w-10 h-10 rounded-full flex items-center justify-center text-rose-500 hover:bg-rose-500/10"><FaTrash size={15} /></button>
            <div className={`flex-1 h-11 rounded-full flex items-center gap-3 px-4 ${isDark ? 'bg-[#111b21]' : 'bg-white'}`}>
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-sm font-bold tabular-nums">{fmtSecs(recordingDuration)}</span>
              <span className={`text-xs ${subText}`}>Recording voice note…</span>
            </div>
            <button type="button" onClick={() => stopRecording(false)} title="Stop" className="w-11 h-11 rounded-full bg-rose-500 text-white flex items-center justify-center"><FaStop size={14} /></button>
          </div>
        ) : (
          <form onSubmit={handleSend} className="flex items-end gap-1.5">
            <input ref={fileInputRef} type="file" className="hidden"
              accept="image/*,video/*,audio/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip"
              onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
            <div className="relative">
              <button type="button" onClick={() => setShowComposerEmoji(v => !v)} className={`w-10 h-10 rounded-full flex items-center justify-center ${subText} hover:bg-black/5`} title="Emoji">😊</button>
              {showComposerEmoji && (
                <div className={`absolute bottom-12 left-0 grid grid-cols-8 gap-1 p-2 rounded-2xl shadow-2xl border z-30 ${isDark ? 'bg-[#233138] border-white/10' : 'bg-white border-slate-200'}`}>
                  {COMPOSER_EMOJIS.map(em => (
                    <button key={em} type="button" className="text-xl w-8 h-8 rounded-lg hover:bg-black/5" onClick={() => { setNewMessage(m => m + em); setShowComposerEmoji(false); }}>{em}</button>
                  ))}
                </div>
              )}
            </div>
            <button type="button" onClick={() => fileInputRef.current?.click()} title="Attach photo, video, PDF or file"
              className={`w-10 h-10 rounded-full flex items-center justify-center ${subText} hover:bg-black/5`}><FaPaperclip size={16} /></button>

            <div className="flex-1 min-w-0">
              <ReactTransliterate
                renderComponent={(props) => (
                  <textarea
                    {...props}
                    rows={1}
                    onKeyDown={(e) => {
                      if (qrSuggestions.length > 0) {
                        if (e.key === 'ArrowDown') { e.preventDefault(); setQrSuggestIndex(i => (i + 1) % qrSuggestions.length); return; }
                        if (e.key === 'ArrowUp') { e.preventDefault(); setQrSuggestIndex(i => (i - 1 + qrSuggestions.length) % qrSuggestions.length); return; }
                        if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); applyQuickReply(qrSuggestions[qrSuggestIndex]); return; }
                        if (e.key === 'Escape') { e.preventDefault(); setNewMessage(m => m.replace(/\/[\w඀-෿-]*$/, '')); return; }
                      }
                      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); return; }
                      props.onKeyDown?.(e);
                    }}
                    placeholder={selectedFile ? 'Add a caption…' : 'Type a message · type / for quick replies'}
                    className={`w-full max-h-32 py-2.5 px-4 text-[13px] rounded-3xl outline-none resize-none ${isDark ? 'bg-[#2a3942] text-white placeholder-slate-400' : 'bg-white text-slate-900 placeholder-slate-400'}`}
                  />
                )}
                value={newMessage}
                onChangeText={setNewMessage}
                lang="si"
                offsetX={0}
                offsetY={10}
                enabled={!newMessage.startsWith('/') && slashQuery === null}
                containerClassName="w-full"
              />
            </div>

            {newMessage.trim() || selectedFile ? (
              <button type="submit" disabled={isSending} className="w-11 h-11 rounded-full bg-[#00a884] hover:bg-[#02906f] disabled:opacity-50 text-white flex items-center justify-center shrink-0 active:scale-95" title="Send">
                {isSending ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <FaPaperPlane size={14} />}
              </button>
            ) : (
              <button type="button" onClick={startRecording} className="w-11 h-11 rounded-full bg-[#00a884] hover:bg-[#02906f] text-white flex items-center justify-center shrink-0 active:scale-95" title="Record voice note">
                <FaMicrophone size={16} />
              </button>
            )}
          </form>
        )}
      </div>

      {showDialerModal && <OutboundDialerModal selectedLead={selectedLead} onClose={() => setShowDialerModal(false)} />}

      {/* IMAGE LIGHTBOX */}
      {lightbox && createPortal(
        <div className="fixed inset-0 z-[200] bg-black/85 flex items-center justify-center p-6" onClick={() => setLightbox(null)}>
          <img src={lightbox} alt="" className="max-h-full max-w-full rounded-xl shadow-2xl" />
          <a href={lightbox} download target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="absolute top-5 right-16 text-white/80 hover:text-white"><FaDownload size={18} /></a>
          <button type="button" className="absolute top-5 right-6 text-white/80 hover:text-white"><FaTimes size={20} /></button>
        </div>
      , document.body)}

      {/* TEMPLATES */}
      {showMetaTemplates && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4" onClick={() => setShowMetaTemplates(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-lg w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2"><FaFileAlt className="text-[#00a884]" /> Approved WhatsApp templates</h3>
              <button type="button" onClick={() => setShowMetaTemplates(false)} className="text-slate-400 hover:text-slate-600"><FaTimes /></button>
            </div>
            <p className="text-xs text-slate-500 mb-4">Templates can be sent even when the 24-hour reply window is closed.</p>
            <div className="max-h-80 overflow-y-auto space-y-2 custom-scrollbar">
              {metaTemplates.length === 0 ? <div className="text-center p-6 text-xs text-slate-400">No approved templates for this number</div>
                : metaTemplates.map(tpl => (
                  <div key={`${tpl.name}-${tpl.language}`} className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700/60 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">{tpl.name} <span className="text-[10px] text-slate-400 font-medium">{tpl.language}</span></h4>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">{tpl.text}</p>
                    </div>
                    <button type="button" onClick={() => { handleSend(null, { template: tpl, text: tpl.text || '' }); setShowMetaTemplates(false); }}
                      className="px-3 py-1.5 bg-[#00a884] text-white rounded-xl text-xs font-semibold shrink-0">Send</button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      , document.body)}

      {/* QUICK REPLY MANAGER */}
      {showQrManager && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4" onClick={() => setShowQrManager(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col border border-slate-200 dark:border-slate-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 pb-3 flex items-center justify-between border-b border-slate-100 dark:border-white/5">
              <div>
                <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2"><Zap size={16} className="text-amber-500" /> My quick replies</h3>
                <p className="text-xs text-slate-500 mt-0.5">Type <b className="text-[#00a884]">/name</b> in the chat box to insert. Only you can see your quick replies.</p>
              </div>
              <button type="button" onClick={() => setShowQrManager(false)} className="text-slate-400 hover:text-slate-600"><FaTimes /></button>
            </div>

            <div className="grid md:grid-cols-2 gap-0 flex-1 min-h-0">
              <form onSubmit={saveQuickReply} className="p-5 space-y-3 border-b md:border-b-0 md:border-r border-slate-100 dark:border-white/5">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">{qrForm.id ? 'Edit quick reply' : 'New quick reply'}</div>
                <div className="flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 overflow-hidden focus-within:border-[#00a884]">
                  <span className="pl-3 text-sm font-black text-[#00a884]">/</span>
                  <input value={qrForm.name} onChange={(e) => setQrForm(f => ({ ...f, name: e.target.value.replace(/\s+/g, '_') }))} placeholder="seminar_link"
                    className="flex-1 bg-transparent px-1.5 py-2.5 text-xs outline-none text-slate-800 dark:text-white" maxLength={40} />
                </div>
                <textarea rows={6} value={qrForm.message} onChange={(e) => setQrForm(f => ({ ...f, message: e.target.value }))} placeholder="Message text…"
                  className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-white outline-none focus:border-[#00a884] resize-none" />
                <div className="flex items-center gap-2">
                  <label className="px-3 py-2 rounded-xl border border-dashed border-slate-300 dark:border-white/15 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer hover:border-[#00a884] flex items-center gap-1.5">
                    <FaPaperclip size={11} /> {qrForm.attachment ? 'Change file' : 'Attach file'}
                    <input type="file" className="hidden" accept="image/*,audio/*,video/*,application/pdf"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (!f) return;
                        if (f.size > 5 * 1024 * 1024) return toast.error('Quick reply files must be under 5 MB');
                        setQrForm(prev => ({ ...prev, attachmentName: f.name }));
                        const dataUrl = await readFileAsDataUrl(f);
                        setQrForm(prev => ({ ...prev, attachment: dataUrl }));
                      }} />
                  </label>
                  {qrForm.attachment && (
                    <span className="text-[11px] text-slate-500 truncate flex-1 flex items-center gap-1">
                      {qrForm.attachmentName || 'attachment'}
                      <button type="button" onClick={() => setQrForm(f => ({ ...f, attachment: null, attachmentName: '' }))} className="text-rose-500"><FaTimes size={10} /></button>
                    </span>
                  )}
                </div>
                <div className="flex gap-2 pt-1">
                  {qrForm.id && (
                    <button type="button" onClick={() => setQrForm({ id: null, name: '', message: '', attachment: null, attachmentName: '' })}
                      className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5">Cancel</button>
                  )}
                  <button type="submit" disabled={qrSaving} className="flex-1 py-2 bg-[#00a884] hover:bg-[#02906f] disabled:opacity-60 text-white rounded-xl text-xs font-bold">
                    {qrSaving ? 'Saving…' : qrForm.id ? 'Save changes' : 'Add quick reply'}
                  </button>
                </div>
              </form>

              <div className="p-3 overflow-y-auto custom-scrollbar min-h-[200px] max-h-[55vh]">
                {quickReplies.length === 0 ? (
                  <div className="text-center text-xs text-slate-400 py-10">No quick replies yet</div>
                ) : quickReplies.map(qr => (
                  <div key={qr.id} className={`p-3 rounded-2xl mb-2 border ${qrForm.id === qr.id ? 'border-[#00a884] bg-emerald-50/60 dark:bg-emerald-500/5' : 'border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-slate-800/50'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#00a884]">/{qr.name} {qr.attachment && <FaPaperclip className="inline ml-1 text-slate-400" size={10} />}</span>
                      <span className="flex items-center gap-1">
                        <button type="button" title="Edit" onClick={() => setQrForm({ id: qr.id, name: qr.name, message: qr.message || '', attachment: qr.attachment || null, attachmentName: qr.attachment ? 'current file' : '' })}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-white/5"><FaPen size={10} /></button>
                        <button type="button" title="Delete" onClick={() => deleteQuickReply(qr)} className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-white/5"><FaTrash size={10} /></button>
                      </span>
                    </div>
                    {qr.message && <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-3 whitespace-pre-wrap">{qr.message}</p>}
                  </div>
                ))}
                <button type="button" onClick={() => setQrForm({ id: null, name: '', message: '', attachment: null, attachmentName: '' })}
                  className="w-full py-2 rounded-xl border border-dashed border-slate-300 dark:border-white/10 text-xs font-semibold text-slate-500 flex items-center justify-center gap-1.5 hover:border-[#00a884]">
                  <FaPlus size={10} /> New
                </button>
              </div>
            </div>
          </div>
        </div>
      , document.body)}

      {/* INTERNAL NOTE */}
      {showNoteModal && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[200] p-4" onClick={() => setShowNoteModal(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-bold text-sm text-slate-800 dark:text-white flex items-center gap-2"><StickyNote className="text-amber-500" size={16} /> Internal note</h3>
              <button type="button" onClick={() => setShowNoteModal(false)} className="text-slate-400 hover:text-slate-600"><FaTimes /></button>
            </div>
            <p className="text-xs text-slate-500 mb-3">Saved in this chat for staff only. It is <b>never</b> sent to the student on WhatsApp.</p>
            <textarea rows={4} value={noteContent} onChange={(e) => setNoteContent(e.target.value)} placeholder="e.g. Called at 5pm, asked to call back tomorrow…" autoFocus
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-white outline-none focus:border-amber-500 mb-4" />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNoteModal(false)} className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:hover:bg-white/5">Cancel</button>
              <button type="button" onClick={handleAddInternalNote} className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl text-xs font-semibold">Save note</button>
            </div>
          </div>
        </div>
      , document.body)}
    </div>
  );
}
