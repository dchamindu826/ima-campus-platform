import React, { useState, useEffect, useRef, useMemo } from 'react';
import axios from "../../../api/axios";
import {
    Loader2, Bell, AlertTriangle, CheckCircle, Calendar, Clock,
    User, X, Smartphone, Download, AlertCircle, Apple,
    Video, Play, Radio, CalendarDays, Lock, BookOpen,
    Camera, Sparkles, Plus, Check, Trophy, Award, TrendingUp,
    BarChart3, ChevronRight, MessageSquare, CheckCircle2, FileText,
    ArrowRight, Layers, Eye, RefreshCw, GraduationCap, Target, HelpCircle,
    ChevronDown, ChevronUp, Copy, ExternalLink, Truck, Wallet, PhoneCall, ArrowUpRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { resolveAvatarUrl } from '../../../utils/avatarUtils';

export default function StudentOverview({ setActiveTab }) {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [currentTime, setCurrentTime] = useState(new Date());
    const [selectedImage, setSelectedImage] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    // Academic Progress, Leaderboard & Paper History States
    const [paperData, setPaperData] = useState(null);
    const [paperLoading, setPaperLoading] = useState(true);
    const [selectedClassFilter, setSelectedClassFilter] = useState('ALL');
    const [selectedTestForBreakdown, setSelectedTestForBreakdown] = useState(null);
    const [activeLeaderboardPaperId, setActiveLeaderboardPaperId] = useState(null);
    const [customLeaderboardData, setCustomLeaderboardData] = useState(null);
    const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
    const [showAllRankings, setShowAllRankings] = useState(false);

    // App Banner State (Dismissible)
    const [showAppBanner, setShowAppBanner] = useState(() => {
        return localStorage.getItem('hide_student_app_banner') !== 'true';
    });

    const handleDismissAppBanner = () => {
        setShowAppBanner(false);
        localStorage.setItem('hide_student_app_banner', 'true');
    };

    const [currentUser, setCurrentUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user') || '{}') || {};
        } catch {
            return {};
        }
    });

    const user = currentUser;
    const backendBaseUrl = axios.defaults.baseURL ? axios.defaults.baseURL.replace('/api', '') : 'https://sm48pro.lk';

    const avatarUrl = resolveAvatarUrl(
        currentUser.image,
        currentUser.phone || currentUser.whatsapp,
        axios.defaults.baseURL
    );
    const hasCustomPhoto = currentUser.image && 
                           currentUser.image !== 'default.png' && 
                           currentUser.image !== 'null' && 
                           !String(currentUser.image).startsWith('chat_dps/');
    const profilePic = avatarUrl;

    useEffect(() => {
        const handleUserUpdate = () => {
            try {
                setCurrentUser(JSON.parse(localStorage.getItem('user') || '{}') || {});
            } catch (e) {}
        };
        window.addEventListener('storage', handleUserUpdate);
        window.addEventListener('user-updated', handleUserUpdate);
        return () => {
            window.removeEventListener('storage', handleUserUpdate);
            window.removeEventListener('user-updated', handleUserUpdate);
        };
    }, []);

    const studentFirstName = currentUser.fName || currentUser.firstName || 'Student';
    const studentFullName = `${currentUser.fName || currentUser.firstName || 'Student'} ${currentUser.lName || currentUser.lastName || ''}`.trim();

    // 1-Click Direct Avatar Upload
    const handleDirectImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image size must be less than 5MB');
            return;
        }

        setIsUploading(true);
        const toastId = toast.loading('Uploading profile picture...');
        try {
            const formData = new FormData();
            formData.append('image', file);
            if (currentUser.addressHouseNo) formData.append('addressHouseNo', currentUser.addressHouseNo);
            if (currentUser.addressStreet) formData.append('addressStreet', currentUser.addressStreet);
            if (currentUser.city) formData.append('city', currentUser.city);
            if (currentUser.district) formData.append('district', currentUser.district);

            const res = await axios.post('/student/profile/update', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            const newImage = res.data?.image || file.name;
            const updatedUser = { ...currentUser, image: newImage };
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setCurrentUser(updatedUser);
            window.dispatchEvent(new Event('user-updated'));

            toast.success('Awesome! Profile picture updated! 🎉', { id: toastId, icon: '📸' });
        } catch (err) {
            console.error('Failed to upload profile picture:', err);
            toast.error(err.response?.data?.error || err.response?.data?.message || 'Failed to upload profile picture', { id: toastId });
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        
        // 1. Fetch Student Dashboard
        axios.get('/student/dashboard')
            .then(res => {
                setData(res.data);
                if (res.data?.alerts) {
                    res.data.alerts.forEach(alert => {
                        if (alert.type === 'locked') toast.error(alert.msg, { duration: 8000 });
                        else toast(alert.msg, { icon: '⚠️', duration: 5000 });
                    });
                }
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));

        // 2. Fetch Paper Progress & Exams
        axios.get('/papers/student/progress')
            .then(res => {
                setPaperData(res.data);
                if (res.data?.latestLeaderboard?.paperId) {
                    setActiveLeaderboardPaperId(res.data.latestLeaderboard.paperId);
                }
            })
            .catch(err => console.error("Paper progress error:", err))
            .finally(() => setPaperLoading(false));

        return () => clearInterval(timer);
    }, []);

    // Load paper leaderboard for a specific test
    const loadPaperLeaderboard = async (paperId) => {
        if (!paperId) return;
        setActiveLeaderboardPaperId(paperId);
        setLoadingLeaderboard(true);
        try {
            const res = await axios.get(`/papers/${paperId}/leaderboard`);
            setCustomLeaderboardData(res.data);
        } catch (err) {
            console.error("Leaderboard error:", err);
            toast.error("Failed to load paper leaderboard");
        } finally {
            setLoadingLeaderboard(false);
        }
    };

    // Chat with Paper Guider Trigger
    const handleChatWithGuider = (test) => {
        setSelectedTestForBreakdown(null);
        window.dispatchEvent(new CustomEvent('open-paper-guider-chat', {
            detail: {
                paperId: test?.paperId,
                testTitle: test?.testTitle,
                courseId: test?.courseId,
                batchId: test?.batchId,
                className: test?.courseName || test?.batchName || test?.classLabel
            }
        }));
        toast.success("Opening Chat with Paper Guider...", { icon: '🎓' });
    };

    // Filter tests by selected class
    const filteredTests = useMemo(() => {
        const list = paperData?.recentTests || [];
        if (selectedClassFilter === 'ALL') return list;
        return list.filter(t => 
            String(t.courseId) === String(selectedClassFilter) || 
            String(t.batchId) === String(selectedClassFilter) ||
            `batch_${t.batchId}` === String(selectedClassFilter) ||
            t.className === selectedClassFilter ||
            t.classLabel === selectedClassFilter
        );
    }, [paperData, selectedClassFilter]);

    // Calculate class-specific metrics & academic level
    const classMetrics = useMemo(() => {
        const list = filteredTests;
        const total = list.length;
        if (total === 0) {
            return {
                totalTaken: 0,
                averageScore: 0,
                averagePercentage: 0,
                highestScore: 0,
                passRate: 0,
                level: 1,
                levelTitle: 'Rising Aspirant',
                levelBadge: 'Level 1'
            };
        }
        const totalScore = list.reduce((sum, item) => sum + (item.score || 0), 0);
        const totalPerc = list.reduce((sum, item) => sum + (item.percentage || 0), 0);
        const highestScore = Math.max(...list.map(i => i.score || 0));
        const passCount = list.filter(i => i.isPassed).length;
        const avgPerc = parseFloat((totalPerc / total).toFixed(1));

        let level = 1;
        let levelTitle = 'Rising Aspirant';
        let levelBadge = 'Level 1';

        if (avgPerc >= 85 && total >= 2) {
            level = 5;
            levelTitle = 'Master Scholar (Distinction)';
            levelBadge = 'Level 5';
        } else if (avgPerc >= 75) {
            level = 4;
            levelTitle = 'Elite Performer (Merit)';
            levelBadge = 'Level 4';
        } else if (avgPerc >= 65) {
            level = 3;
            levelTitle = 'High Achiever';
            levelBadge = 'Level 3';
        } else if (avgPerc >= 50) {
            level = 2;
            levelTitle = 'Steady Climber';
            levelBadge = 'Level 2';
        }

        return {
            totalTaken: total,
            averageScore: parseFloat((totalScore / total).toFixed(1)),
            averagePercentage: avgPerc,
            highestScore,
            passRate: Math.round((passCount / total) * 100),
            level,
            levelTitle,
            levelBadge
        };
    }, [filteredTests]);

    // Active Leaderboard Data
    const activeLeaderboard = useMemo(() => {
        if (customLeaderboardData) {
            return {
                title: customLeaderboardData.paper?.title || 'Class Leaderboard',
                totalMarks: customLeaderboardData.paper?.totalMarks || 100,
                ranks: (customLeaderboardData.leaderboard || []).map(r => ({
                    rank: r.rank,
                    studentId: r.studentId,
                    name: r.studentName,
                    phone: r.phone,
                    score: r.score,
                    grade: r.grade,
                    avatar: r.image,
                    isMe: Number(r.studentId) === Number(currentUser?.id)
                })),
                myStanding: customLeaderboardData.myStanding,
                podium: customLeaderboardData.podium
            };
        }
        if (paperData?.latestLeaderboard) {
            const ranks = paperData.latestLeaderboard.ranks || [];
            return {
                title: paperData.latestLeaderboard.testTitle || 'Latest Paper Leaderboard',
                totalMarks: paperData.latestLeaderboard.totalMarks || 100,
                ranks: ranks.map(r => ({
                    ...r,
                    isMe: Number(r.studentId) === Number(currentUser?.id)
                })),
                myStanding: paperData.latestLeaderboard.myStanding,
                podium: paperData.latestLeaderboard.podium
            };
        }
        return null;
    }, [customLeaderboardData, paperData, currentUser]);

    // Time-based greeting
    const getGreeting = () => {
        const hour = currentTime.getHours();
        if (hour < 12) return 'Good Morning';
        if (hour < 17) return 'Good Afternoon';
        return 'Good Evening';
    };

    // Helper: Parse time
    const parseTimeComponents = (timeStr) => {
        if (!timeStr) return { h: 0, m: 0 };
        const clean = String(timeStr).trim().toUpperCase();
        const isPM = clean.includes('PM');
        const isAM = clean.includes('AM');
        const numbers = clean.replace(/[^\d:]/g, '');
        const parts = numbers.split(':').map(Number);
        let h = parts[0] || 0;
        const m = parts[1] || 0;
        if (isPM && h < 12) h += 12;
        if (isAM && h === 12) h = 0;
        return { h, m };
    };

    // Live Class Logic (Timezone-Aware for Sri Lanka Asia/Colombo)
    const getLiveClassInfo = (c) => {
        if (!c || !c.date) return null;

        let y, mo, d;
        try {
            const dObj = new Date(c.date);
            if (!isNaN(dObj.getTime())) {
                const slFormatter = new Intl.DateTimeFormat('en-CA', {
                    timeZone: 'Asia/Colombo',
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit'
                });
                const parts = slFormatter.format(dObj).split('-').map(Number);
                y = parts[0];
                mo = parts[1];
                d = parts[2];
            }
        } catch (e) {
            console.error("Date format error:", e);
        }

        if (!y || !mo || !d) {
            const datePart = String(c.date).split('T')[0];
            const parts = datePart.split('-').map(Number);
            y = parts[0];
            mo = parts[1];
            d = parts[2];
        }
        if (!y || !mo || !d) return null;

        const { h: startH, m: startM } = parseTimeComponents(c.startTime);
        const sDate = new Date(y, mo - 1, d, startH, startM, 0, 0);

        let eDate;
        if (c.endTime) {
            const { h: endH, m: endM } = parseTimeComponents(c.endTime);
            eDate = new Date(y, mo - 1, d, endH, endM, 0, 0);
            if (eDate <= sDate) {
                eDate.setDate(eDate.getDate() + 1);
            }
        } else {
            eDate = new Date(sDate.getTime() + 2 * 60 * 60 * 1000);
        }

        let joinUrl = c.link ? String(c.link).trim() : '';
        if (joinUrl && !joinUrl.startsWith('http://') && !joinUrl.startsWith('https://')) {
            joinUrl = `https://${joinUrl}`;
        }

        return { ...c, startObj: sDate, endObj: eDate, safeLink: joinUrl };
    };

    // Find the current or upcoming live class
    const activeOrUpcomingLive = useMemo(() => {
        if (!data?.upcomingLives || data.upcomingLives.length === 0) return null;
        for (const c of data.upcomingLives) {
            const info = getLiveClassInfo(c);
            if (!info) continue;
            const expiryTime = info.endObj.getTime() + (6 * 60 * 60 * 1000);
            if (expiryTime > currentTime.getTime()) {
                const diff = info.startObj - currentTime;
                const isLiveNow = diff <= 0 && currentTime <= info.endObj;
                const isOvertime = diff <= 0 && currentTime > info.endObj;
                return { ...info, isLiveNow, isOvertime, diff };
            }
        }
        return null;
    }, [data?.upcomingLives, currentTime]);

    return (
        <div className="w-full max-w-7xl mx-auto space-y-6 pb-20 relative">

            {/* Hidden Input for 1-Click Profile Photo Upload */}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/jpg"
                className="hidden"
                onChange={handleDirectImageUpload}
            />

            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            {/* 📱 OPTIONAL OFFICIAL APP BANNER (DISMISSIBLE) 📱 */}
            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            {showAppBanner && (
                <div className="p-4 sm:p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#0c121e]/90 shadow-sm backdrop-blur-xl flex flex-col md:flex-row items-center justify-between gap-4 relative overflow-hidden transition-all">
                    <button
                        type="button"
                        onClick={handleDismissAppBanner}
                        className="absolute top-3 right-3 text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 transition-colors z-20 cursor-pointer"
                        title="Dismiss banner"
                        aria-label="Dismiss banner"
                    >
                        <X size={15} />
                    </button>

                    <div className="flex items-center gap-3.5 w-full md:w-auto text-left z-10 pr-6 md:pr-0">
                        <div className="p-3 rounded-2xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/25 shrink-0">
                            <Smartphone size={22} />
                        </div>
                        <div>
                            <h4 className="text-slate-900 dark:text-white font-extrabold text-sm sm:text-base tracking-tight leading-snug">
                                Official IMA Campus Mobile App
                            </h4>
                            <p className="text-slate-500 dark:text-slate-400 text-xs font-medium">
                                Access lectures, exams, and lecture tutes anywhere on Android & iOS.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5 w-full md:w-auto z-10">
                        <a
                            href="https://play.google.com/store/apps/details?id=com.imaacademyapp"
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white text-xs font-bold transition-all shadow-sm"
                        >
                            <img src="https://upload.wikimedia.org/wikipedia/commons/d/d0/Google_Play_Arrow_logo.svg" alt="Play Store" className="w-4 h-4 shrink-0" />
                            <span>Play Store</span>
                        </a>

                        <a
                            href="https://apps.apple.com/lk/app/ima-campus/id6759137655"
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 md:flex-none flex items-center justify-center gap-2 px-3.5 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white text-xs font-bold transition-all shadow-sm"
                        >
                            <Apple size={16} className="text-slate-800 dark:text-white shrink-0" />
                            <span>App Store</span>
                        </a>
                    </div>
                </div>
            )}

            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            {/* 🍱 BENTO ROW 1: HERO TILE (8 COLS) + LIVE CLASS RADAR (4 COLS) 🍱 */}
            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                
                {/* HERO BENTO TILE */}
                <div className="lg:col-span-8 p-5 sm:p-7 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-2xl relative overflow-hidden flex flex-col justify-between gap-6 transition-all">
                    
                    {/* Subtle Crimson Radial Glow on Corner */}
                    <div className="absolute -top-16 -right-16 w-56 h-56 bg-[#F26A21]/10 rounded-full blur-3xl pointer-events-none"></div>

                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 z-10 text-center sm:text-left">
                        
                        {/* Profile Avatar with 1-Click Upload Trigger */}
                        <div 
                            onClick={() => fileInputRef.current?.click()}
                            className="relative group cursor-pointer shrink-0"
                            title="Click to update your photo"
                        >
                            <div className="w-20 h-20 sm:w-22 sm:h-22 rounded-2xl p-1 bg-gradient-to-tr from-[#F26A21] via-[#FA6400] to-[#17B8AE] shadow-md group-hover:scale-105 transition-all">
                                <div className="w-full h-full rounded-[14px] bg-slate-900 overflow-hidden relative flex items-center justify-center">
                                    {isUploading ? (
                                        <Loader2 className="animate-spin text-[#F26A21]" size={26} />
                                    ) : profilePic ? (
                                        <>
                                            <img
                                                src={profilePic}
                                                alt="Profile"
                                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                                onError={(e) => {
                                                    e.target.onerror = null;
                                                    e.target.src = resolveAvatarUrl(null, currentUser.phone || currentUser.whatsapp, axios.defaults.baseURL);
                                                }}
                                            />
                                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                                <Camera size={20} className="text-white drop-shadow" />
                                            </div>
                                        </>
                                    ) : (
                                        <span className="text-white font-black text-2xl">
                                            {(studentFirstName || 'ST').substring(0, 2).toUpperCase()}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-[#F26A21] text-white flex items-center justify-center border-2 border-white dark:border-[#0c121e] shadow-sm group-hover:scale-110 transition-transform">
                                <Camera size={11} strokeWidth={2.5} />
                            </div>
                        </div>

                        {/* Welcome Text & Badges */}
                        <div className="flex-1 min-w-0">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F26A21]/10 border border-[#F26A21]/25 text-[#F26A21] text-[10px] font-bold uppercase tracking-wider mb-2">
                                <Sparkles size={11} className="text-[#F26A21]" />
                                <span>Academic Term 2026</span>
                            </div>
                            <h2 className="text-xl sm:text-2xl lg:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-tight">
                                {getGreeting()}, <span className="text-[#F26A21]">{studentFirstName}</span>!
                            </h2>
                            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-1 font-medium leading-relaxed max-w-xl">
                                Welcome to your student dashboard. Access scheduled live lectures, revise recorded video modules, and track your paper ranking standings.
                            </p>

                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold">
                                    <User size={12} className="text-[#F26A21]" />
                                    <span>ID: {currentUser.phone || currentUser.whatsapp || 'STU-001'}</span>
                                </span>
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-300 text-xs font-semibold">
                                    <BookOpen size={12} className="text-[#F26A21]" />
                                    <span>{data?.enrolledCount || 0} Enrolled Subjects</span>
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Quick Action Navigation CTAs */}
                    <div className="pt-4 border-t border-slate-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-3 z-10">
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={() => setActiveTab('mycourses')}
                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F26A21] hover:bg-[#E05810] text-white font-bold text-xs shadow-md shadow-[#F26A21]/25 transition-all cursor-pointer"
                            >
                                <Video size={15} />
                                <span>Go to Classroom</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('courses')}
                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white font-bold text-xs transition-all cursor-pointer"
                            >
                                <BookOpen size={15} />
                                <span>Explore Courses</span>
                            </button>
                        </div>
                        <span className="hidden sm:inline-block text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                            Sri Lanka Asia/Colombo Time
                        </span>
                    </div>
                </div>

                {/* LIVE CLASS RADAR BENTO TILE */}
                <div className="lg:col-span-4 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-2xl flex flex-col justify-between gap-5 relative overflow-hidden transition-all">
                    
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <div className="flex items-center gap-2">
                                <div className={`w-2.5 h-2.5 rounded-full ${
                                    activeOrUpcomingLive?.isLiveNow 
                                        ? 'bg-[#F26A21] animate-ping' 
                                        : 'bg-emerald-500'
                                }`} />
                                <span className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                    Live Radar
                                </span>
                            </div>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/10">
                                {activeOrUpcomingLive?.isLiveNow ? 'SESSION LIVE' : 'SCHEDULE'}
                            </span>
                        </div>

                        {activeOrUpcomingLive ? (
                            <div className="space-y-3">
                                {activeOrUpcomingLive.isLiveNow ? (
                                    <div className="p-3 rounded-2xl bg-[#F26A21]/10 border border-[#F26A21]/25 text-[#F26A21] flex items-center gap-2 text-xs font-extrabold animate-pulse">
                                        <Radio size={16} className="text-[#F26A21]" />
                                        <span>ACTIVE LIVE CLASS NOW</span>
                                    </div>
                                ) : (
                                    <div className="p-3 rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-300 flex items-center gap-2 text-xs font-bold">
                                        <Calendar size={15} className="text-[#F26A21]" />
                                        <span>Upcoming Scheduled Lecture</span>
                                    </div>
                                )}

                                <div>
                                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                                        {activeOrUpcomingLive.title || activeOrUpcomingLive.courseName}
                                    </h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                                        {activeOrUpcomingLive.courseName || 'Live Online Class'}
                                    </p>
                                </div>

                                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/10 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 font-semibold">
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-400">Date:</span>
                                        <span>{new Date(activeOrUpcomingLive.date).toLocaleDateString()}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <span className="text-slate-400">Start:</span>
                                        <span className="text-[#F26A21] font-bold">{activeOrUpcomingLive.startTime || 'Scheduled'}</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="py-6 text-center space-y-2">
                                <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-400 dark:text-slate-500">
                                    <Radio size={22} />
                                </div>
                                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                    No Active Live Session
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-[200px] mx-auto">
                                    Check back during your batch class hours or watch past recordings.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Button */}
                    <div>
                        {activeOrUpcomingLive?.safeLink ? (
                            <a
                                href={activeOrUpcomingLive.safeLink}
                                target="_blank"
                                rel="noreferrer"
                                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#F26A21] hover:bg-[#E05810] text-white font-bold text-xs shadow-md shadow-[#F26A21]/25 transition-all cursor-pointer"
                            >
                                <Play size={14} className="fill-white" />
                                <span>{activeOrUpcomingLive.isLiveNow ? 'Join Live (Zoom)' : 'Open Class Link'}</span>
                            </a>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setActiveTab('mycourses')}
                                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-white font-bold text-xs transition-all cursor-pointer"
                            >
                                <Video size={14} />
                                <span>Watch Recorded Lessons</span>
                            </button>
                        )}
                    </div>
                </div>

            </div>

            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            {/* 🍱 BENTO ROW 2: 4 METRICS CARDS 🍱 */}
            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
                
                {/* Metric 1: Enrolled Courses */}
                <div 
                    onClick={() => setActiveTab('mycourses')}
                    className="p-4 sm:p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm backdrop-blur-2xl cursor-pointer hover:border-[#F26A21]/50 transition-all group"
                >
                    <div className="flex items-center justify-between mb-3">
                        <div className="p-2.5 rounded-2xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/25 group-hover:scale-110 transition-transform">
                            <BookOpen size={18} />
                        </div>
                        <ArrowUpRight size={15} className="text-slate-400 group-hover:text-[#F26A21] dark:group-hover:text-[#F26A21] transition-colors" />
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                        {data?.enrolledCount || 0}
                    </p>
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                        Enrolled Courses
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                        Active student access
                    </p>
                </div>

                {/* Metric 2: Video Lessons */}
                <div 
                    onClick={() => setActiveTab('mycourses')}
                    className="p-4 sm:p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm backdrop-blur-2xl cursor-pointer hover:border-[#F26A21]/50 transition-all group"
                >
                    <div className="flex items-center justify-between mb-3">
                        <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/10 group-hover:scale-110 transition-transform">
                            <Video size={18} />
                        </div>
                        <ArrowUpRight size={15} className="text-slate-400 group-hover:text-[#F26A21] dark:group-hover:text-[#F26A21] transition-colors" />
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                        {data?.stats?.unlockedVideos ?? 0}
                    </p>
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                        Video Lessons
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                        On-demand streaming
                    </p>
                </div>

                {/* Metric 3: Study Materials */}
                <div 
                    onClick={() => setActiveTab('mycourses')}
                    className="p-4 sm:p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm backdrop-blur-2xl cursor-pointer hover:border-[#F26A21]/50 transition-all group"
                >
                    <div className="flex items-center justify-between mb-3">
                        <div className="p-2.5 rounded-2xl bg-slate-100 dark:bg-white/[0.06] text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/10 group-hover:scale-110 transition-transform">
                            <FileText size={18} />
                        </div>
                        <ArrowUpRight size={15} className="text-slate-400 group-hover:text-[#F26A21] dark:group-hover:text-[#F26A21] transition-colors" />
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                        {data?.stats?.studyMaterials ?? 0}
                    </p>
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                        Study Materials
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                        PDFs, Tutes & Guides
                    </p>
                </div>

                {/* Metric 4: Academic Standing / Clear Status */}
                <div 
                    onClick={() => setActiveTab('history')}
                    className="p-4 sm:p-5 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm backdrop-blur-2xl cursor-pointer hover:border-[#F26A21]/50 transition-all group"
                >
                    <div className="flex items-center justify-between mb-3">
                        <div className="p-2.5 rounded-2xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/25 group-hover:scale-110 transition-transform">
                            <CheckCircle2 size={18} />
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-500/20">
                            Clear
                        </span>
                    </div>
                    <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                        {data?.duePayments && data.duePayments.length > 0 ? `${data.duePayments.length} Due` : 'All Paid'}
                    </p>
                    <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5">
                        Tuition Status
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                        Verified student
                    </p>
                </div>

            </div>

            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            {/* 🍱 BENTO ROW 3: ENROLLED COURSES (7 COLS) + LEADERBOARD (5 COLS) 🍱 */}
            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                
                {/* ENROLLED SUBJECTS & CLASSROOM LAUNCHER (7 COLS) */}
                <div className="lg:col-span-7 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-2xl flex flex-col justify-between transition-all">
                    <div>
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/25">
                                    <Video size={16} />
                                </div>
                                <div>
                                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                        My Active Classroom
                                    </h3>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Subjects you have verified enrollment for
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setActiveTab('courses')}
                                className="text-xs font-bold text-[#F26A21] hover:underline flex items-center gap-1 cursor-pointer"
                            >
                                <span>Browse All</span>
                                <ChevronRight size={14} />
                            </button>
                        </div>

                        {data?.enrolledCourses && data.enrolledCourses.length > 0 ? (
                            <div className="space-y-3">
                                {data.enrolledCourses.map((c) => (
                                    <div
                                        key={c.id}
                                        className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 hover:bg-slate-100/80 dark:bg-white/[0.03] dark:hover:bg-white/[0.06] border border-slate-200/70 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all group"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="w-10 h-10 rounded-xl bg-[#F26A21]/10 dark:bg-rose-500/15 text-[#F26A21] border border-[#F26A21]/25 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                                                {c.code || 'SUB'}
                                            </div>
                                            <div>
                                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-tight">
                                                    {c.name}
                                                </h4>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                                    Lecturer: <span className="font-semibold text-slate-700 dark:text-slate-300">{c.lecturerName || 'Faculty Instructor'}</span>
                                                </p>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => setActiveTab('mycourses')}
                                            className="self-end sm:self-center flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F26A21] hover:bg-[#E05810] text-white text-xs font-bold shadow-sm shadow-[#F26A21]/20 transition-all cursor-pointer"
                                        >
                                            <span>Enter</span>
                                            <ArrowRight size={13} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="py-10 text-center space-y-3">
                                <div className="w-14 h-14 mx-auto rounded-3xl bg-slate-100 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-slate-400">
                                    <BookOpen size={24} />
                                </div>
                                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                                    No Enrolled Courses Found
                                </h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                                    You have not enrolled in any subjects yet. Choose your grade and batch to get started.
                                </p>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('courses')}
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-[#F26A21] hover:bg-[#E05810] text-white text-xs font-bold shadow-md shadow-[#F26A21]/25 transition-all cursor-pointer"
                                >
                                    <span>Browse Courses & Enroll</span>
                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
                        <span>Total {data?.enrolledCount || 0} active subject modules</span>
                        <span className="font-semibold text-[#F26A21]">IMA LMS Secured</span>
                    </div>
                </div>

                {/* ACADEMIC STANDING & CLASS LEADERBOARD (5 COLS) */}
                <div className="lg:col-span-5 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-2xl flex flex-col justify-between transition-all">
                    <div>
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                            <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/25">
                                    <Trophy size={16} />
                                </div>
                                <div>
                                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                        Academic Leaderboard
                                    </h3>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {activeLeaderboard?.title || 'Exam & Paper Rankings'}
                                    </p>
                                </div>
                            </div>

                            {activeLeaderboard?.myStanding && (
                                <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300 border border-[#F26A21]/25">
                                    Rank #{activeLeaderboard.myStanding.rank}
                                </span>
                            )}
                        </div>

                        {/* Top 3 Podium */}
                        {activeLeaderboard?.podium ? (
                            <div className="grid grid-cols-3 gap-2 py-2 mb-4">
                                
                                {/* 2nd Place */}
                                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/10 flex flex-col items-center text-center">
                                    <span className="text-[10px] font-black uppercase text-slate-400 mb-1">2nd</span>
                                    <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-white/10 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 mb-1.5 overflow-hidden">
                                        {activeLeaderboard.podium.second?.image ? (
                                            <img src={`${backendBaseUrl}/storage/images/${activeLeaderboard.podium.second.image}`} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            (activeLeaderboard.podium.second?.name || '2nd').charAt(0)
                                        )}
                                    </div>
                                    <p className="text-[11px] font-bold text-slate-800 dark:text-white truncate w-full">
                                        {activeLeaderboard.podium.second?.name || 'Contender'}
                                    </p>
                                    <span className="text-[10px] font-black text-[#F26A21]">
                                        {activeLeaderboard.podium.second?.score || 0} pts
                                    </span>
                                </div>

                                {/* 1st Place */}
                                <div className="p-2.5 rounded-2xl bg-rose-50/70 dark:bg-rose-500/10 border border-[#F26A21]/25 flex flex-col items-center text-center -translate-y-1 shadow-sm">
                                    <span className="text-[10px] font-black uppercase text-[#F26A21] mb-1">1st 👑</span>
                                    <div className="w-11 h-11 rounded-xl bg-[#F26A21] text-white flex items-center justify-center font-bold text-xs mb-1.5 overflow-hidden shadow-sm">
                                        {activeLeaderboard.podium.first?.image ? (
                                            <img src={`${backendBaseUrl}/storage/images/${activeLeaderboard.podium.first.image}`} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            (activeLeaderboard.podium.first?.name || '1st').charAt(0)
                                        )}
                                    </div>
                                    <p className="text-[11px] font-extrabold text-slate-900 dark:text-white truncate w-full">
                                        {activeLeaderboard.podium.first?.name || 'Champion'}
                                    </p>
                                    <span className="text-[10px] font-black text-[#F26A21] dark:text-rose-300">
                                        {activeLeaderboard.podium.first?.score || 0} pts
                                    </span>
                                </div>

                                {/* 3rd Place */}
                                <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/10 flex flex-col items-center text-center">
                                    <span className="text-[10px] font-black uppercase text-slate-400 mb-1">3rd</span>
                                    <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-white/10 flex items-center justify-center font-bold text-xs text-slate-700 dark:text-slate-200 mb-1.5 overflow-hidden">
                                        {activeLeaderboard.podium.third?.image ? (
                                            <img src={`${backendBaseUrl}/storage/images/${activeLeaderboard.podium.third.image}`} alt="" className="w-full h-full object-cover" />
                                        ) : (
                                            (activeLeaderboard.podium.third?.name || '3rd').charAt(0)
                                        )}
                                    </div>
                                    <p className="text-[11px] font-bold text-slate-800 dark:text-white truncate w-full">
                                        {activeLeaderboard.podium.third?.name || 'Contender'}
                                    </p>
                                    <span className="text-[10px] font-black text-[#F26A21]">
                                        {activeLeaderboard.podium.third?.score || 0} pts
                                    </span>
                                </div>

                            </div>
                        ) : null}

                        {/* Student Personal Standing Card */}
                        {activeLeaderboard?.myStanding ? (
                            <div className="p-3.5 rounded-2xl bg-[#F26A21]/10 border border-[#F26A21]/25 flex items-center justify-between">
                                <div>
                                    <p className="text-[10px] font-bold text-[#F26A21] uppercase tracking-wider">
                                        Your Standing
                                    </p>
                                    <p className="text-xs font-black text-slate-900 dark:text-white mt-0.5">
                                        Score: {activeLeaderboard.myStanding.score} / {activeLeaderboard.totalMarks} ({activeLeaderboard.myStanding.grade || 'A'})
                                    </p>
                                </div>
                                <span className="text-base font-black text-[#F26A21]">
                                    #{activeLeaderboard.myStanding.rank}
                                </span>
                            </div>
                        ) : (
                            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200/60 dark:border-white/10 text-center">
                                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                    Complete quizzes and test papers to compete in class leaderboard rankings.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between">
                        <span className="text-[11px] text-slate-400 font-medium">Verified by Marking Queue</span>
                        <span className="text-xs font-bold text-[#F26A21]">Live Rankings</span>
                    </div>
                </div>

            </div>

            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            {/* 🍱 BENTO ROW 4: CAMPUS ANNOUNCEMENTS (6 COLS) + QUICK LMS SERVICES (6 COLS) 🍱 */}
            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                
                {/* CAMPUS ANNOUNCEMENTS (6 COLS) */}
                <div className="lg:col-span-6 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-2xl flex flex-col justify-between transition-all">
                    <div>
                        <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                            <div className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/25">
                                <Bell size={16} />
                            </div>
                            <div>
                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                    Campus Bulletins & Notices
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Official news from coordinators and faculty
                                </p>
                            </div>
                        </div>

                        <div className="space-y-3">
                            {data?.posts && data.posts.length > 0 ? (
                                data.posts.map((post) => {
                                    const postImage = post.image && post.image !== 'default.png' && post.image !== 'null' 
                                        ? `${backendBaseUrl}/storage/posts/${post.image}` 
                                        : null;
                                    return (
                                        <div
                                            key={post.id}
                                            className="p-3.5 rounded-2xl bg-slate-50 hover:bg-slate-100/80 dark:bg-white/[0.03] dark:hover:bg-white/[0.06] border border-slate-200/70 dark:border-white/10 transition-all flex flex-col sm:flex-row gap-3.5"
                                        >
                                            {postImage && (
                                                <img
                                                    src={postImage}
                                                    onClick={() => setSelectedImage(postImage)}
                                                    alt="Post"
                                                    className="w-full sm:w-28 h-24 object-cover rounded-xl cursor-pointer hover:opacity-90 transition-opacity shrink-0 border border-slate-200/80 dark:border-white/10"
                                                />
                                            )}
                                            <div className="flex-1 min-w-0">
                                                <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white line-clamp-1">
                                                    {post.title}
                                                </h4>
                                                <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                                                    {post.caption || post.description}
                                                </p>
                                                <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-2 font-medium">
                                                    <Calendar size={11} />
                                                    <span>{new Date(post.created_at).toLocaleDateString()}</span>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="py-8 text-center text-slate-400 text-xs">
                                    No new campus bulletins posted at this time.
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
                        <span>Latest 5 updates</span>
                        <span className="font-semibold text-[#F26A21]">IMA Academic Board</span>
                    </div>
                </div>

                {/* QUICK LMS SERVICES & HUB (6 COLS) */}
                <div className="lg:col-span-6 p-5 sm:p-6 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#0c121e]/90 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-2xl flex flex-col justify-between transition-all">
                    <div>
                        <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-slate-100 dark:border-white/[0.06]">
                            <div className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/25">
                                <Sparkles size={16} />
                            </div>
                            <div>
                                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                                    Quick Services & Essentials
                                </h3>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    Direct access to learning material and support hubs
                                </p>
                            </div>
                        </div>

                        {/* 4 Bento Action Tiles */}
                        <div className="grid grid-cols-2 gap-3">
                            
                            {/* Service 1: Delivery Hub */}
                            <div
                                onClick={() => setActiveTab('delivery')}
                                className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 hover:bg-rose-50/60 dark:bg-white/[0.03] dark:hover:bg-rose-500/10 border border-slate-200/70 dark:border-white/10 hover:border-rose-300 dark:hover:border-rose-500/30 cursor-pointer transition-all group"
                            >
                                <div className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] w-fit mb-2.5 group-hover:scale-110 transition-transform">
                                    <Truck size={17} />
                                </div>
                                <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                    Delivery Hub
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    Tute tracking & postal dispatch
                                </p>
                            </div>

                            {/* Service 2: Payment History */}
                            <div
                                onClick={() => setActiveTab('history')}
                                className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 hover:bg-rose-50/60 dark:bg-white/[0.03] dark:hover:bg-rose-500/10 border border-slate-200/70 dark:border-white/10 hover:border-rose-300 dark:hover:border-rose-500/30 cursor-pointer transition-all group"
                            >
                                <div className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] w-fit mb-2.5 group-hover:scale-110 transition-transform">
                                    <Wallet size={17} />
                                </div>
                                <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                    Payments & Slips
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    Fee receipts & transaction log
                                </p>
                            </div>

                            {/* Service 3: Profile Settings */}
                            <div
                                onClick={() => setActiveTab('profile')}
                                className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 hover:bg-rose-50/60 dark:bg-white/[0.03] dark:hover:bg-rose-500/10 border border-slate-200/70 dark:border-white/10 hover:border-rose-300 dark:hover:border-rose-500/30 cursor-pointer transition-all group"
                            >
                                <div className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] w-fit mb-2.5 group-hover:scale-110 transition-transform">
                                    <User size={17} />
                                </div>
                                <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                    Student Profile
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    Address, avatar & contact
                                </p>
                            </div>

                            {/* Service 4: LMS Help & Coordinator Support */}
                            <div
                                onClick={() => {
                                    window.dispatchEvent(new CustomEvent('open-inquiry-widget'));
                                    toast.success('Connecting with campus coordinator...', { icon: '💬' });
                                }}
                                className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 hover:bg-rose-50/60 dark:bg-white/[0.03] dark:hover:bg-rose-500/10 border border-slate-200/70 dark:border-white/10 hover:border-rose-300 dark:hover:border-rose-500/30 cursor-pointer transition-all group"
                            >
                                <div className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] w-fit mb-2.5 group-hover:scale-110 transition-transform">
                                    <MessageSquare size={17} />
                                </div>
                                <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
                                    Campus Support
                                </h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    Inquiry desk & coordinators
                                </p>
                            </div>

                        </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between text-xs text-slate-400">
                        <span>LMS Support Desk Available</span>
                        <span className="font-semibold text-[#F26A21]">24/7 Portal</span>
                    </div>
                </div>

            </div>

            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            {/* 🔍 FULL SCREEN IMAGE VIEWER 🔍 */}
            {/* ═══════════════════════════════════════════════════════════════════════════════ */}
            {selectedImage && (
                <div 
                    className="fixed inset-0 z-[400] bg-slate-950/80 backdrop-blur-2xl flex items-center justify-center p-4 animate-in fade-in duration-200" 
                    onClick={() => setSelectedImage(null)}
                >
                    <button 
                        className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full p-2.5 transition-all cursor-pointer"
                        aria-label="Close image"
                    >
                        <X size={22} />
                    </button>
                    <img 
                        src={selectedImage} 
                        alt="Zoom preview" 
                        className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl border border-white/20 animate-in zoom-in-95 duration-200" 
                    />
                </div>
            )}

        </div>
    );
}
