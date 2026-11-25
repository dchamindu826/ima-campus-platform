import React, { useState, useEffect, useRef } from 'react';
import axios from '../../../api/axios';
import { Loader2, Video, MonitorPlay, FileText, FileSignature, CheckCircle, CheckCircle2, ArrowLeft, X, Lock, CalendarDays, FolderOpen, ChevronDown, Maximize, Minimize, Play, SkipForward, Pause, Info, Sparkles, Download, Trophy, Clock, Layers, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';

import YouTube from 'react-youtube';
import { FaYoutube, FaVimeo } from 'react-icons/fa';
import { SiZoom } from 'react-icons/si';
import SecureYoutubePlayer from './SecureYoutubePlayer';
import StudentPaperPortal from './StudentPaperPortal';


export default function CourseView({ courseId, onBack }) {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);
    const [fetchError, setFetchError] = useState(null);
    const [activeTab, setActiveTab] = useState('recordings');
    const [openFolders, setOpenFolders] = useState({});
    
    // Video Playing State
    const [playingVideo, setPlayingVideo] = useState(null);
    const [nextVideo, setNextVideo] = useState(null);

    // Exam Portal States
    const [selectedExamContent, setSelectedExamContent] = useState(null);
    const [showExamPortal, setShowExamPortal] = useState(false);

    // YouTube Secure Player States
    const [ytPlayer, setYtPlayer] = useState(null);
    const [ytPlaying, setYtPlaying] = useState(false);
    const [showYtWarning, setShowYtWarning] = useState(false);
    const [ytWarningAccepted, setYtWarningAccepted] = useState(false);
    const [playType, setPlayType] = useState('zoom'); // 'zoom' or 'yt'
    const user = JSON.parse(localStorage.getItem('user') || '{}') || {};
    const studentIdStr = user.id ? `IMA-STU-${user.id} ${user.firstName||''}` : 'IMA-STUDENT';

    const extractVideoId = (url) => {
        if (!url) return '';
        const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|live\/|watch\?v=|watch\?.+&v=))([^&?]+)/);
        return match ? match[1] : url;
    };

    
    // Fullscreen State & Ref
    const [isFullscreen, setIsFullscreen] = useState(false);
    const modalRef = useRef(null);

    // API Base URL for images
    const getBaseUrl = () => {
        let url = axios.defaults.baseURL || 'https://sm48pro.lk/api';
        return url.endsWith('/') ? url.slice(0, -1) : url;
    };

    const fetchCourseData = () => {
        setLoading(true);
        setFetchError(null);
        axios.get(`/student/module/${courseId}`).then(res => {
            setData(res.data);
            if (res.data?.lessonGroups) {
                const initialOpen = {};
                res.data.lessonGroups.forEach(f => initialOpen[f.id] = true);
                setOpenFolders(initialOpen);
            }
        }).catch(err => {
            console.error(err);
            const msg = err.response?.data?.message || err.response?.data?.error || "Failed to load course contents.";
            setFetchError(msg);
            toast.error(msg);
        }).finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchCourseData();
    }, [courseId]);

    // Fullscreen Change Listener
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const toggleFolder = (folderId) => setOpenFolders(prev => ({ ...prev, [folderId]: !prev[folderId] }));

    const getEmbedUrl = (url) => {
        if (!url) return '';
        try {
            if (url.includes('<iframe')) {
                const srcMatch = url.match(/src=["'](.*?)["']/);
                if (srcMatch) return srcMatch[1];
            }
            if (url.includes('youtube.com') || url.includes('youtu.be')) {
                const ytRegex = /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|live\/|shorts\/))([\w-]{11})/;
                const match = url.match(ytRegex);
                if (match && match[1]) {
                    return `https://www.youtube.com/embed/${match[1]}?rel=0&modestbranding=1&autoplay=1`;
                }
            }
            if (url.includes('vimeo.com')) {
                const vimeoRegex = /(?:vimeo\.com\/|player\.vimeo\.com\/video\/)([0-9]+)/;
                const match = url.match(vimeoRegex);
                if (match && match[1]) {
                    return `https://player.vimeo.com/video/${match[1]}?autoplay=1`;
                }
            }
            if (url.includes('drive.google.com') && url.includes('/view')) {
                return url.replace('/view', '/preview?rm=minimal');
            }
            return url; 
        } catch(e) { return url; }
    };

    const toggleFullScreen = () => {
        if (!document.fullscreenElement) {
            modalRef.current?.requestFullscreen().catch(err => console.log(err));
        } else {
            document.exitFullscreen();
        }
    };

    // 🔥 Find Next Video Logic 🔥
    const findNextVideo = (currentItem) => {
        if (!data) return null;
        const currentData = data[activeTab] || [];
        
        const folderId = currentItem.content_group_id ?? currentItem.contentGroupId ?? currentItem.folder_id;
        let sameFolderItems = currentData.filter(item => String(item.content_group_id ?? item.contentGroupId ?? item.folder_id) === String(folderId));
        sameFolderItems.sort((a, b) => (a.itemOrder || 1) - (b.itemOrder || 1));
        
        const currentIndex = sameFolderItems.findIndex(i => i.id === currentItem.id);
        if (currentIndex !== -1 && currentIndex < sameFolderItems.length - 1) {
            return sameFolderItems[currentIndex + 1];
        }
        return null;
    };

    
    const handlePlayVideo = (item, type = 'zoom') => {
        setPlayType(type);
        setYtWarningAccepted(false);
        let url = '';
        if (type === 'yt') url = item.youtubeLink || item.link || '';
        else if (type === 'vimeo') url = item.vimeoLink;
        else url = (item.link || item.url || '');
        
        if (type === 'yt') {
             setShowYtWarning(true);
             setPlayingVideo({ ...item, secure_link: url });
             setNextVideo(findNextVideo(item));
        } else if (type === 'zoom') {
             if (url.includes('youtube.com') || url.includes('youtu.be')) {
                 setPlayType('yt');
                 setShowYtWarning(true);
                 setPlayingVideo({ ...item, secure_link: url });
                 setNextVideo(findNextVideo(item));
             } else {
                 setPlayingVideo({ ...item, secure_link: getEmbedUrl(url) });
                 setNextVideo(findNextVideo(item));
             }
        } else {
            if (url.includes('youtube.com') || url.includes('youtu.be')) {
                setPlayType('yt');
                setShowYtWarning(true);
                setPlayingVideo({ ...item, secure_link: url });
                setNextVideo(findNextVideo(item));
            } else {
                setPlayingVideo({ ...item, secure_link: getEmbedUrl(url) });
                setNextVideo(findNextVideo(item));
            }
        }
    };


    
    const handleCloseVideo = () => {
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(()=>{});
        }
        setPlayingVideo(null);
        setNextVideo(null);
        setYtPlayer(null);
        setYtPlaying(false);
        setShowYtWarning(false);
    };


    if (loading) return <div className="flex justify-center items-center py-40"><Loader2 className="animate-spin text-red-500" size={50} /></div>;

    const isPaperCourse = parseInt(data?.course?.courseType || data?.course?.group?.classType || 1, 10) === 2;

    const tabs = isPaperCourse ? [
        { 
            id: 'recordings', 
            name: 'Paper Discussions', 
            icon: MonitorPlay, 
            data: data?.recordings || [] 
        },
        { 
            id: 'live', 
            name: 'Live Discussions', 
            icon: Video, 
            data: data?.liveClasses || [] 
        },
        { 
            id: 'documents', 
            name: 'Documents', 
            icon: FileText, 
            data: data?.documents || [] 
        },
        { 
            id: 'testRanking', 
            name: 'Exam Papers & Rankings', 
            icon: Trophy, 
            data: data?.rankingTests || [...(data?.sPapers || []), ...(data?.papers || [])] 
        },
    ] : [
        { id: 'recordings', name: 'Recordings', icon: MonitorPlay, data: data?.recordings || [] },
        { id: 'live', name: 'Live Classes', icon: Video, data: data?.liveClasses || [] },
        { id: 'documents', name: 'Documents', icon: FileText, data: data?.documents || [] },
        { 
            id: 'testRanking', 
            name: 'Test Ranking', 
            icon: Trophy, 
            data: data?.rankingTests || [...(data?.sPapers || []), ...(data?.papers || [])] 
        },
    ];

    const currentTabInfo = tabs.find(t => t.id === activeTab);
    const currentData = currentTabInfo?.data || [];
    const getTypeInt = (id) => ({ live: 1, recordings: 2, documents: 3, testRanking: 4, sPapers: 4, papers: 5 }[id] || 1);
    const getFolderId = (item) => {
        const f = item.content_group_id ?? item.contentGroupId ?? item.folder_id;
        return (f !== null && f !== undefined && f !== '' && f !== 'null' && f !== 'undefined') ? String(f) : '';
    };

    const formatDuration = (mins) => {
        if (!mins) return '60 Mins';
        const total = parseInt(mins, 10);
        const h = Math.floor(total / 60);
        const m = total % 60;
        if (h > 0 && m > 0) return `${h}h ${m}m`;
        if (h > 0) return `${h} Hour${h > 1 ? 's' : ''}`;
        return `${m} Mins`;
    };

    const resolveThumbnailUrl = (thumb) => {
        if (!thumb) return null;
        if (thumb.startsWith('http://') || thumb.startsWith('https://')) return thumb;
        const base = (axios.defaults.baseURL || '').replace('/api', '');
        if (thumb.startsWith('/uploads/') || thumb.startsWith('uploads/')) {
            return `${base}${thumb.startsWith('/') ? '' : '/'}${thumb}`;
        }
        return `${base}/storage/documents/${thumb}`;
    };

    const resolveLecturerPhoto = (photo, name, courseName) => {
        if (photo && (photo.startsWith('http://') || photo.startsWith('https://'))) return photo;
        const base = (axios.defaults.baseURL || '').replace('/api', '');
        if (photo && (photo.startsWith('/uploads/') || photo.startsWith('uploads/'))) {
            return `${base}${photo.startsWith('/') ? '' : '/'}${photo}`;
        }
        const n = (name || '').toLowerCase();
        const c = (courseName || '').toLowerCase();
        if (n.includes('senanayake') || c.includes('01') || c.includes('maths')) {
            return `${base}/uploads/academic/eng-senanayake.png`;
        }
        if (n.includes('jayasuriya') || c.includes('02') || n.includes('doctor') || c.includes('bio')) {
            return `${base}/uploads/academic/dr-jayasuriya.png`;
        }
        if (n.includes('perera') || c.includes('03') || n.includes('chem')) {
            return `${base}/uploads/academic/prof-perera.png`;
        }
        return `${base}/uploads/academic/eng-senanayake.png`;
    };

    // 🔥 Updated UI Layout: Sunrise-themed with contrast for light and dark modes
    const renderRow = (item, index) => {
        const isTest = activeTab === 'testRanking' || activeTab === 'sPapers' || activeTab === 'papers';
        const paperType = item.paper?.paperType || (item.contentType === 'sPaper' ? 'STRUCTURED' : 'MCQ');
        const timerMode = item.paper?.timerMode || 'FLEXIBLE';
        const thumbUrl = resolveThumbnailUrl(item.thumbnail);

        return (
            <div key={item.id} className="bg-[var(--sr-card)] hover:bg-[var(--sr-card-2,#fbf9f5)] border border-[var(--sr-card-border,rgba(0,0,0,0.08))] hover:border-[#F26B25]/40 p-4 sm:p-5 rounded-2xl sm:rounded-3xl shadow-sm hover:shadow-md transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4 group">
                <div className="flex items-start gap-3 sm:gap-4 md:gap-5 flex-1 w-full min-w-0">
                    
                    {/* Responsive Thumbnail */}
                    <div className="w-28 sm:w-36 md:w-48 aspect-[16/10] shrink-0 rounded-xl sm:rounded-2xl bg-gradient-to-br from-[#0B1226] to-[#1A2547] border border-[var(--sr-card-border,rgba(0,0,0,0.08))] overflow-hidden relative flex items-center justify-center shadow-sm">
                        {thumbUrl ? (
                            <img 
                                src={thumbUrl} 
                                alt={item.title || "thumbnail"} 
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                onError={(e) => {
                                    e.currentTarget.style.display = 'none';
                                    const fallback = e.currentTarget.parentElement?.querySelector('.thumb-fallback');
                                    if (fallback) fallback.style.display = 'flex';
                                }}
                            />
                        ) : null}
                        <div 
                            style={{ display: thumbUrl ? 'none' : 'flex' }}
                            className="thumb-fallback w-full h-full flex flex-col items-center justify-center gap-1.5 p-2 text-center text-white"
                        >
                            <span className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center text-[#F26B25] shadow">
                                {isTest ? <Trophy size={18} /> : activeTab === 'documents' ? <FileText size={18} /> : <Play size={18} fill="currentColor" />}
                            </span>
                            <span className="text-[10px] font-black uppercase tracking-wider text-white/80 line-clamp-1">
                                {item.title || (isTest ? "Test Exam" : activeTab === 'documents' ? "Document" : "Lesson Video")}
                            </span>
                        </div>
                    </div>

                    {/* Title & Details */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch py-0.5">
                        <div>
                            {isTest && (
                                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                    <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${
                                        paperType === 'MCQ' ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30' :
                                        paperType === 'STRUCTURED' ? 'bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/30' :
                                        'bg-blue-500/20 text-blue-600 dark:text-blue-300 border border-blue-500/30'
                                    }`}>
                                        {paperType === 'MCQ' ? 'MCQ Only' : paperType === 'STRUCTURED' ? 'Structure Essay' : 'MCQ + Structured'}
                                    </span>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--sr-card-2,#f5f3ee)] border border-[var(--sr-card-border,rgba(0,0,0,0.08))] text-[var(--sr-text)] flex items-center gap-1">
                                        <Clock size={11} className="text-emerald-500" />
                                        {formatDuration(item.paper?.durationMinutes || item.paperTime)}
                                    </span>
                                    {timerMode === 'SCHEDULED' && item.paper?.scheduledStartTime && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30">
                                            ⏰ Scheduled: {new Date(item.paper.scheduledStartTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    )}
                                </div>
                            )}

                            <h4 className="text-[var(--sr-text)] font-black text-sm sm:text-base md:text-lg break-words leading-tight sm:leading-snug mb-1.5" title={item.title}>
                                {item.title}
                            </h4>
                        </div>

                        <p className="text-[11px] sm:text-xs text-[var(--sr-muted)] font-bold flex items-center gap-2 flex-wrap">
                            <span className="flex items-center gap-1">
                                <CalendarDays size={13} className="text-[#F26B25] shrink-0"/> 
                                <span>{item.date ? new Date(item.date).toDateString() : 'Active Session'}</span>
                            </span>
                            {item.durationMinutes && (
                                <span>· ⏱️ {formatDuration(item.durationMinutes)}</span>
                            )}
                            {item.startTime && item.endTime && (
                                <span>· 🕒 {item.startTime} - {item.endTime}</span>
                            )}
                        </p>
                    </div>
                </div>
                
                {/* Action Buttons */}
                <div className="w-full md:w-auto flex shrink-0 pt-2 sm:pt-2.5 md:pt-0 border-t border-[var(--sr-card-border,rgba(0,0,0,0.06))] md:border-0">
                    {activeTab === 'live' && (
                        <a href={item.link} target="_blank" rel="noreferrer" className="w-full md:w-max bg-[#F26B25] hover:bg-[#D9521A] text-white font-black px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md">
                            <Video size={16}/> Join Live
                        </a>
                    )}
                    {activeTab === 'recordings' && (
                        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                            {(item.youtubeLink || (item.link && (item.link.includes('youtube.com') || item.link.includes('youtu.be')))) && (
                                <button onClick={() => handlePlayVideo(item, 'yt')} title="Play via YouTube" className="flex-1 md:flex-none bg-[#FF0000] hover:bg-[#CC0000] text-white font-black px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer hover:scale-105 active:scale-95">
                                    <FaYoutube size={16} /> Watch YouTube
                                </button>
                            )}
                            {item.vimeoLink && (
                                <button onClick={() => handlePlayVideo(item, 'vimeo')} title="Play via Vimeo" className="flex-1 md:flex-none bg-[#1AB7EA] hover:bg-[#1593bd] text-white font-black px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer hover:scale-105 active:scale-95">
                                    <FaVimeo size={16} /> Vimeo
                                </button>
                            )}
                            {(item.link && !item.link.includes('youtube.com') && !item.link.includes('youtu.be')) && (
                                <button onClick={() => handlePlayVideo(item, 'zoom')} title="Play via Zoom" className="flex-1 md:flex-none bg-[#2D8CFF] hover:bg-[#1E74E0] text-white font-black px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md cursor-pointer hover:scale-105 active:scale-95">
                                    <SiZoom size={17} /> Watch on Zoom
                                </button>
                            )}
                            {!item.link && !item.youtubeLink && !item.vimeoLink && (
                                <span className="text-[var(--sr-muted)] text-xs font-bold italic px-2">No Video Available</span>
                            )}
                        </div>
                    )}
                    {activeTab === 'documents' && (
                        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                            {(() => {
                                const fileUrl = item.fileName 
                                    ? (item.fileName.startsWith('http') ? item.fileName : `${getBaseUrl()}/storage/documents/${item.fileName}`)
                                    : (item.link || '');
                                if (!fileUrl) {
                                    return <span className="text-[var(--sr-muted)] text-xs font-bold italic px-2">No Document Available</span>;
                                }
                                return (
                                    <a 
                                        href={fileUrl} 
                                        target="_blank" 
                                        rel="noreferrer" 
                                        download={item.fileName ? item.fileName : undefined} 
                                        className="w-full md:w-max bg-[#1DBDB3] hover:bg-[#0D9488] text-white font-black px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 cursor-pointer"
                                    >
                                        <FileText size={16}/> Download / View PDF
                                    </a>
                                );
                            })()}
                        </div>
                    )}
                    {isTest && (
                        <div className="flex flex-wrap gap-2 w-full md:w-auto">
                            <button 
                                onClick={() => { setSelectedExamContent(item); setShowExamPortal(true); }}
                                className={`w-full md:w-max font-black px-5 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 text-white cursor-pointer ${
                                    paperType === 'MCQ' ? 'bg-emerald-600 hover:bg-emerald-500' :
                                    paperType === 'STRUCTURED' ? 'bg-purple-600 hover:bg-purple-500' :
                                    'bg-blue-600 hover:bg-blue-500'
                                }`}
                            >
                                <Trophy size={16} /> Start Test / Rankings
                            </button>
                            {item.fileName && (
                                <a 
                                    href={`${getBaseUrl()}/storage/documents/${item.fileName}`} 
                                    target="_blank" 
                                    rel="noreferrer" 
                                    download 
                                    className="w-full md:w-max bg-[var(--sr-card-2,#f5f3ee)] hover:bg-[var(--sr-card)] text-[var(--sr-text)] font-black px-4 py-2.5 rounded-xl text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-[var(--sr-card-border,rgba(0,0,0,0.08))]"
                                >
                                    <Download size={15} className="text-[#F26B25]"/> Question PDF
                                </a>
                            )}
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const renderContentRows = () => {
        if (currentData.length === 0) return <div className="text-white/80 text-center py-20 font-medium">No content uploaded yet.</div>;
        
        const folders = (data?.lessonGroups || [])
            .filter(f => parseInt(f.type) === getTypeInt(activeTab) || (activeTab === 'testRanking' && (parseInt(f.type) === 4 || parseInt(f.type) === 5)) || (activeTab === 'documents' && parseInt(f.type) === 2))
            .sort((a, b) => (a.itemOrder || 1) - (b.itemOrder || 1));

        const normalizeFolderTitle = (title) => {
            if (!title) return '';
            return title
                .toLowerCase()
                .replace(/octomber/gi, 'october')
                .replace(/septeber/gi, 'september')
                .replace(/[\s_-]+/g, ' ')
                .replace(/\b(month|batch|මාසය|මාස|පාඩම|පාඩම්)\b/gi, '')
                .trim();
        };

        const monthNames = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
        const sinhalaMonths = ["ජනවාරි", "පෙබරවාරි", "මාර්තු", "අප්‍රේල්", "මැයි", "ජූනි", "ජූලි", "අගෝස්තු", "සැප්තැම්බර්", "ඔක්තෝබර්", "නොවැම්බර්", "දෙසැම්බර්"];

        const isItemMatchFolder = (item, folder) => {
            const fId = getFolderId(item);
            if (fId) {
                if (String(folder.id) === fId) return true;
                if (folder.ids && folder.ids.includes(fId)) return true;

                // If item is assigned to another valid folder, do NOT fallback to month!
                const folderExists = folders.some(f => String(f.id) === fId || (f.ids && f.ids.includes(fId)));
                if (folderExists) return false;
            }
            
            const itemGroupTitle = item.groupTitle || item.group?.title;
            if (itemGroupTitle && folder.title) {
                const rawItem = itemGroupTitle.trim().toLowerCase();
                const rawFolder = folder.title.trim().toLowerCase();
                if (rawItem === rawFolder) return true;

                const normItem = normalizeFolderTitle(itemGroupTitle);
                const normFolder = normalizeFolderTitle(folder.title);
                if (normItem && normFolder && normItem === normFolder) return true;

                const titleFolderExists = folders.some(f => {
                    const fRaw = (f.title || '').trim().toLowerCase();
                    const fNorm = normalizeFolderTitle(f.title);
                    return fRaw === rawItem || (normItem && fNorm && normItem === fNorm);
                });
                if (titleFolderExists) return false;
            }

            // Smart Month matching fallback for cross-batch or uncategorized items
            if (!folder.parentId && folder.title) {
                let targetMonthIdx = -1;
                if (item.date) {
                    try {
                        const d = new Date(item.date);
                        if (!isNaN(d.getTime())) targetMonthIdx = d.getMonth();
                    } catch (err) {}
                }
                if (targetMonthIdx === -1 && item.title) {
                    const titleLower = item.title.toLowerCase();
                    targetMonthIdx = monthNames.findIndex(m => titleLower.includes(m));
                    if (targetMonthIdx === -1) {
                        targetMonthIdx = sinhalaMonths.findIndex(m => titleLower.includes(m));
                    }
                }
                if (targetMonthIdx !== -1) {
                    const engMonth = monthNames[targetMonthIdx];
                    const sinMonth = sinhalaMonths[targetMonthIdx];
                    const fTitleLower = folder.title.toLowerCase();
                    const fNorm = normalizeFolderTitle(folder.title);
                    if (fTitleLower.includes(engMonth) || fTitleLower.includes(sinMonth) ||
                        fNorm.includes(engMonth) || fNorm.includes(sinMonth)) {
                        return true;
                    }
                }
            }

            return false;
        };

        // Separate into root folders (no parent or parent not in folders)
        const allRootFoldersRaw = folders.filter(f => !f.parentId || !folders.some(p => String(p.id) === String(f.parentId)));

        // Merge root folders with the same title to prevent duplicate boxes
        const mergedRootFoldersMap = new Map();
        allRootFoldersRaw.forEach(f => {
            const titleKey = normalizeFolderTitle(f.title) || (f.title || '').trim().toLowerCase();
            if (!mergedRootFoldersMap.has(titleKey)) {
                mergedRootFoldersMap.set(titleKey, { ...f, ids: [String(f.id)] });
            } else {
                mergedRootFoldersMap.get(titleKey).ids.push(String(f.id));
            }
        });
        const rootFolders = Array.from(mergedRootFoldersMap.values());

        // Process each root folder with its subfolders and items
        const processedFolders = rootFolders.map(folder => {
            const subFoldersRaw = folders.filter(f => f.parentId && folder.ids.includes(String(f.parentId)));
            
            const mergedSubMap = new Map();
            subFoldersRaw.forEach(sf => {
                const subTitleKey = normalizeFolderTitle(sf.title) || (sf.title || '').trim().toLowerCase();
                if (!mergedSubMap.has(subTitleKey)) {
                    mergedSubMap.set(subTitleKey, { ...sf, ids: [String(sf.id)] });
                } else {
                    mergedSubMap.get(subTitleKey).ids.push(String(sf.id));
                }
            });
            const subFolders = Array.from(mergedSubMap.values());

            const subFolderData = subFolders.map(sf => {
                const sfItems = currentData
                    .filter(item => isItemMatchFolder(item, sf))
                    .sort((a, b) => (a.itemOrder || 1) - (b.itemOrder || 1));
                return { subFolder: sf, items: sfItems };
            });

            const directItems = currentData
                .filter(item => isItemMatchFolder(item, folder) && !subFolders.some(sf => isItemMatchFolder(item, sf)))
                .sort((a, b) => (a.itemOrder || 1) - (b.itemOrder || 1));

            const totalItemCount = directItems.length + subFolderData.reduce((acc, s) => acc + s.items.length, 0);

            return {
                folder,
                subFolders: subFolderData,
                directItems,
                totalItemCount
            };
        });

        // Visible folders (folders that contain content)
        const visibleFolders = processedFolders.filter(pf => pf.totalItemCount > 0);

        // Uncategorized items (items not matching any folder or subfolder)
        const uncategorizedItems = currentData
            .filter(item => !folders.some(folder => isItemMatchFolder(item, folder)))
            .sort((a, b) => (a.itemOrder || 1) - (b.itemOrder || 1));

        return (
            <div className="flex flex-col gap-4 sm:gap-6">
                {visibleFolders.map(({ folder, subFolders, directItems }) => {
                    const isFolderOpen = openFolders[folder.id] !== false;

                    return (
                        <div key={folder.id} className="bg-black/20 border border-white/10 rounded-xl sm:rounded-2xl overflow-hidden shadow-sm">
                            <div onClick={() => toggleFolder(folder.id)} className="flex justify-between items-center bg-black/20 p-3.5 sm:p-4 md:p-6 cursor-pointer hover:bg-white/10 transition-colors">
                                <h4 className="text-sm sm:text-base md:text-lg font-bold text-white flex items-center gap-2.5 sm:gap-3 min-w-0">
                                    <FolderOpen size={20} className="text-red-500 shrink-0"/> 
                                    <span className="truncate">{folder.title}</span>
                                </h4>
                                <ChevronDown className={`text-white/80 transition-transform shrink-0 ${isFolderOpen ? 'rotate-180' : ''}`} size={18} />
                            </div>
                            {isFolderOpen && (
                                <div className="p-2 sm:p-3.5 md:p-6 flex flex-col gap-3 sm:gap-4 border-t border-white/5">
                                    {/* NESTED SUB-FOLDERS */}
                                    {subFolders.length > 0 && (
                                        <div className="flex flex-col gap-2.5 sm:gap-3">
                                            {subFolders.map(({ subFolder, items: subItems }) => {
                                                const isSubOpen = openFolders[subFolder.id] !== false;

                                                return (
                                                    <div key={subFolder.id} className="bg-black/40 border border-white/10 rounded-lg sm:rounded-xl overflow-hidden">
                                                        <div onClick={() => toggleFolder(subFolder.id)} className="flex justify-between items-center p-2.5 sm:p-3 md:p-4 cursor-pointer hover:bg-white/5 transition-colors gap-2">
                                                            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                                                                <FolderOpen size={16} className="text-indigo-400 shrink-0"/>
                                                                <h5 className="text-xs sm:text-sm md:text-base font-semibold text-slate-200 truncate">{subFolder.title}</h5>
                                                                <span className="shrink-0 text-[8px] sm:text-[9px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 px-1.5 sm:px-2 py-0.5 rounded border border-indigo-500/30 whitespace-nowrap">
                                                                    Sub-folder
                                                                </span>
                                                            </div>
                                                            <ChevronDown className={`text-white/60 transition-transform shrink-0 ${isSubOpen ? 'rotate-180' : ''}`} size={15} />
                                                        </div>
                                                        {isSubOpen && (
                                                            <div className="p-1.5 sm:p-2.5 md:p-3.5 flex flex-col gap-2 border-t border-white/5 bg-black/30">
                                                                {subItems.length === 0 ? (
                                                                    <p className="text-xs text-white/60 text-center py-2 sm:py-3">Empty sub-folder</p>
                                                                ) : (
                                                                    subItems.map((item, index) => renderRow(item, index))
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    {/* DIRECT MAIN FOLDER ITEMS */}
                                    {directItems.length > 0 && (
                                        <div className="flex flex-col gap-2 sm:gap-2.5">
                                            {subFolders.length > 0 && (
                                                <h5 className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-wider px-1 pt-1">
                                                    Main Folder Content
                                                </h5>
                                            )}
                                            {directItems.map((item, index) => renderRow(item, index))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    );
                })}

                {/* UNCATEGORIZED ITEMS */}
                {uncategorizedItems.length > 0 && (
                    <div className="flex flex-col gap-2.5 sm:gap-3">
                        {visibleFolders.length > 0 && (
                            <h4 className="text-[11px] sm:text-xs md:text-sm font-bold text-gray-400 uppercase tracking-wider px-1">
                                Additional Content
                            </h4>
                        )}
                        {uncategorizedItems.map((item, index) => renderRow(item, index))}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="w-full h-full relative animate-fade-in custom-scrollbar">
            {playingVideo ? (
                /* 🔥 VIDEO PLAYER INLINE MODE (Redesigned & Fixed) 🔥 */
                <div className="flex flex-col items-center justify-start w-full h-full min-h-[calc(100vh-120px)] animate-fade-in max-w-[95%] mx-auto px-2 md:px-4">
                    
                    {/* Top Controls (Back Button Only) */}
                    <div className="w-full flex justify-between items-center mb-4 mt-2">
                        <button onClick={handleCloseVideo} className="text-white/80 hover:text-red-400 bg-black/20 hover:bg-white/10 px-5 py-2.5 rounded-xl font-bold flex items-center border border-white/10 transition-colors text-sm shadow-md">
                            <ArrowLeft size={18} className="mr-2" /> Back to Course
                        </button>
                    </div>

                    {/* 🔥 Guide for Zoom Cookies & Safari/iOS Playback 🔥 */}
                    {playType === 'zoom' && (
                        <div className="w-full mb-4 bg-blue-500/10 border border-blue-500/20 rounded-xl p-3.5 flex flex-col gap-2 text-sm text-blue-100 shadow-lg">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2 font-bold text-blue-400">
                                    <Info size={18} /> How to Play Zoom Recording:
                                </div>
                                <a 
                                    href={playingVideo.link || playingVideo.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-sm w-max"
                                >
                                    <ExternalLink size={13} /> Open Directly in Zoom / Browser
                                </a>
                            </div>
                            <ol className="list-decimal pl-5 space-y-1 text-xs sm:text-sm text-blue-200/90">
                                <li>Scroll down inside the video frame and click <b>"Accept Cookies"</b>.</li>
                                <li>Then click the <b>Play button</b> to start watching.</li>
                                <li className="text-amber-300 font-medium">
                                    iPhone (Safari) වල Buffer වෙනවා නම්: <b>Settings → Safari → "Prevent Cross-Site Tracking"</b> OFF කරන්න හෝ ඉහත <b>"Open Directly in Zoom"</b> බොත්තම ඔබන්න.
                                </li>
                            </ol>
                        </div>
                    )}

                    {/* 🔥 Video Player Container 🔥 */}
                    <div 
                        className={`relative bg-black mx-auto w-full ${playType === 'zoom' ? 'aspect-square md:aspect-video' : 'aspect-video'} max-h-[85vh] md:max-h-[80vh] rounded-2xl md:rounded-[2rem] shadow-[0_0_40px_rgba(0,0,0,0.5)] border border-white/10 overflow-hidden isolate [transform:translateZ(0)]`}
                        style={{ WebkitTransform: 'translateZ(0)', transform: 'translateZ(0)', WebkitMaskImage: '-webkit-radial-gradient(white, black)' }}
                    >
                        
                        {/* 🔥 ZOOM MASK: Covers the top header of Zoom cloud player to hide download button 🔥 */}
                        {playType === 'zoom' && (
                            <div className="absolute top-0 left-0 w-full h-[70px] md:h-[64px] bg-[#000000] z-10"></div>
                        )}

                        {playType === 'yt' ? (
                            <SecureYoutubePlayer 
                                videoUrl={playingVideo.secure_link} 
                                studentId={studentIdStr}
                            />
                        ) : (
                            /* 🔥 FIXED IFRAME: Standard responsive iframe for Zoom recordings 🔥 */
                            <iframe 
                                src={playingVideo.secure_link || getEmbedUrl(playingVideo.link)} 
                                className="absolute inset-0 w-full h-full border-none pointer-events-auto bg-black"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen; storage-access *"
                                allowFullScreen={true}
                                webkitallowfullscreen="true"
                                mozallowfullscreen="true"
                                sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-forms allow-storage-access-by-user-activation"
                                title="Video Player"
                            ></iframe>
                        )}
                    </div>

                    {/* 🔥 UP NEXT UI 🔥 */}
                    {nextVideo && (
                        <div className="w-full mt-6 bg-black/20 border border-white/20 p-5 md:p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-6 backdrop-blur-md shadow-lg">
                            <div className="flex-1 min-w-0 text-center md:text-left">
                                <h3 className="text-white/80 text-xs font-bold uppercase tracking-widest mb-1.5 flex items-center justify-center md:justify-start gap-2"><SkipForward size={16} className="text-red-400"/> Up Next</h3>
                                <h2 className="text-white text-lg md:text-xl font-bold line-clamp-2 md:line-clamp-none">{nextVideo.title}</h2>
                            </div>
                            <button onClick={() => handlePlayVideo(nextVideo)} className="w-full md:w-auto bg-red-600 hover:bg-red-500 text-white font-bold px-8 py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shrink-0 shadow-lg shadow-red-600/20 hover:scale-[1.02]">
                                <Play size={18} fill="currentColor" /> Play Next
                            </button>
                        </div>
                    )}
                </div>
            ) : (
                /* 🔥 COURSE CONTENT LIST 🔥 */
                <div className="animate-fade-in w-full h-full pb-10">
                    <button onClick={onBack} className="mb-5 px-4 py-2.5 rounded-2xl bg-[var(--sr-card)] text-[var(--sr-text)] font-extrabold flex items-center gap-2 border border-[var(--sr-card-border,rgba(0,0,0,0.06))] shadow-sm hover:-translate-x-1 transition-transform text-xs sm:text-sm cursor-pointer">
                        <ArrowLeft size={16} /> Back to Subjects
                    </button>

                    <div className="bg-[var(--sr-card)] border border-[var(--sr-card-border,rgba(0,0,0,0.06))] p-6 sm:p-8 rounded-[28px] mb-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
                        <div className="flex flex-col gap-2">
                            <div className="flex items-center gap-3 flex-wrap">
                                <h2 className="text-2xl sm:text-3xl font-black text-[var(--sr-text)] tracking-tight">
                                    {data?.course?.name || 'Subject Content'}
                                </h2>
                                <span className={`text-xs font-black uppercase tracking-wider px-3 py-1 rounded-xl border shrink-0 ${
                                    isPaperCourse
                                        ? 'bg-[#1DBDB3]/15 text-[#0D9488] dark:text-[#1DBDB3] border-[#1DBDB3]/25'
                                        : 'bg-[#F26B25]/15 text-[#F26B25] border-[#F26B25]/25'
                                }`}>
                                    {isPaperCourse ? '📝 Paper Class' : '📘 Theory Class'}
                                </span>
                                {data?.course?.code && (
                                    <span className="text-xs font-black text-[var(--sr-muted)] bg-[var(--sr-card-2,#f5f3ee)] px-3 py-1 rounded-xl border border-[var(--sr-card-border,rgba(0,0,0,0.06))] uppercase tracking-wider">
                                        {data.course.code}
                                    </span>
                                )}
                            </div>
                            {/* Lecturer Avatar Profile Row */}
                            <div className="mt-2.5 flex items-center gap-3">
                                <div className="w-11 h-11 rounded-full overflow-hidden border-2 border-white dark:border-[#1A2547] shadow-sm ring-2 ring-[#F26B25]/25 bg-gradient-to-br from-[#0B1226] to-[#1A2547] shrink-0 flex items-center justify-center">
                                    <img
                                        src={resolveLecturerPhoto(data?.course?.lecturerPhoto, data?.course?.lecturerName, data?.course?.name)}
                                        alt={data?.course?.lecturerName || 'Lecturer'}
                                        className="w-full h-full object-cover object-top"
                                        onError={(e) => { e.currentTarget.style.display = 'none'; }}
                                    />
                                </div>
                                <div className="flex flex-col">
                                    <div className="flex items-center gap-1.5 text-xs sm:text-sm font-black text-[var(--sr-text)]">
                                        <span>{data?.course?.lecturerName || 'Eng. S. Senanayake'}</span>
                                        <CheckCircle2 size={13} className="text-[#1DBDB3] shrink-0" fill="currentColor" />
                                    </div>
                                    <span className="text-[11px] font-bold text-[var(--sr-muted)]">
                                        {data?.course?.lecturerTitle || (data?.course?.id === 8 ? 'Senior Combined Mathematics Specialist' : data?.course?.id === 9 ? 'Consultant Physician & Biology Specialist' : 'Senior Chemistry Lecturer')}
                                        {data?.course?.intakeName && ` · 🚀 ${data.course.intakeName}`}
                                        {data?.course?.yearTitle && ` · 🎓 ${data.course.yearTitle}`}
                                    </span>
                                </div>
                            </div>
                        </div>
                        {isPaperCourse && (
                            <div className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-[#1DBDB3]/15 border border-[#1DBDB3]/30 text-[#0D9488] dark:text-[#1DBDB3] text-xs font-extrabold w-max shadow-sm">
                                <Trophy size={16} /> Paper Class Portal & Exams
                            </div>
                        )}
                    </div>

                    <div className="flex overflow-x-auto gap-2 mb-6 pb-2 custom-scrollbar scroll-smooth no-scrollbar">
                        {tabs.map(tab => (
                            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-xs sm:text-sm whitespace-nowrap transition-all border cursor-pointer ${activeTab === tab.id ? 'bg-[#F26B25] border-[#F26B25] text-white shadow-md' : 'bg-[var(--sr-card)] border-[var(--sr-card-border,rgba(0,0,0,0.06))] text-[var(--sr-muted)] hover:text-[var(--sr-text)]'}`}>
                                <tab.icon size={16} className={activeTab === tab.id ? 'text-white' : 'text-[var(--sr-muted)]'}/> {tab.name} 
                            </button>
                        ))}
                    </div>

                    <div className="min-h-[300px]">
                        {fetchError ? (
                            <div className="text-center py-20 px-4">
                                <p className="text-red-400 font-bold mb-4">{fetchError}</p>
                                <button 
                                    onClick={fetchCourseData} 
                                    className="px-6 py-2.5 bg-red-600 hover:bg-red-500 text-white rounded-xl text-sm font-bold shadow-lg transition-all"
                                >
                                    Retry
                                </button>
                            </div>
                        ) : String(data?.paidStatus) !== '1' ? (
                            <div className="text-center py-20 px-4">
                                <Lock size={40} className="text-red-500 mx-auto mb-4" />
                                <h3 className="text-xl font-bold text-white mb-2">Access Locked</h3>
                                <p className="text-white/90 text-xs md:text-sm">Please settle your payment to view content.</p>
                            </div>
                        ) : renderContentRows()}
                    </div>
                </div>
            )}

            {/* Student Paper / Exam Portal Modal */}
            <StudentPaperPortal
                content={selectedExamContent}
                isOpen={showExamPortal}
                onClose={() => setShowExamPortal(false)}
                onCompleted={() => fetchCourseData()}
            />
        </div>
    );
}