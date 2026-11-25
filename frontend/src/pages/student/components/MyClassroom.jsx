import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../../api/axios';
import { Loader2, BookOpen, ArrowLeft, ChevronRight, PlayCircle, Radio, Video, CalendarClock, FileText, CheckCircle2, Sparkles, GraduationCap, VideoOff, Layers } from 'lucide-react';
import { PageHead, Pill, Empty } from './sunrise/ui';
import { useLiveClasses, joinLiveClass, liveTimeLabel } from './sunrise/useLiveClasses';
import toast from 'react-hot-toast';
import CourseView from './CourseView';

export default function MyClassroom() {
    const [businesses, setBusinesses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedBatch, setSelectedBatch] = useState(null);
    const [selectedBusiness, setSelectedBusiness] = useState(null);
    const [openedCourseId, setOpenedCourseId] = useState(null);
    const [classTypeFilter, setClassTypeFilter] = useState('All'); // 'All', 'Theory', 'Paper'
    const navigate = useNavigate();

    const backendBaseUrl = axios.defaults.baseURL ? axios.defaults.baseURL.replace('/api', '') : 'https://sm48pro.lk';

    const resolveLecturerPhoto = (photo, name, courseName) => {
        if (photo && (photo.startsWith('http://') || photo.startsWith('https://'))) return photo;
        if (photo && (photo.startsWith('/uploads/') || photo.startsWith('uploads/'))) {
            return `${backendBaseUrl}${photo.startsWith('/') ? '' : '/'}${photo}`;
        }
        const n = (name || '').toLowerCase();
        const c = (courseName || '').toLowerCase();
        if (n.includes('senanayake') || c.includes('01')) {
            return `${backendBaseUrl}/uploads/academic/eng-senanayake.png`;
        }
        if (n.includes('jayasuriya') || c.includes('02') || n.includes('doctor')) {
            return `${backendBaseUrl}/uploads/academic/dr-jayasuriya.png`;
        }
        if (n.includes('perera') || c.includes('03') || n.includes('chem')) {
            return `${backendBaseUrl}/uploads/academic/prof-perera.png`;
        }
        return `${backendBaseUrl}/uploads/academic/eng-senanayake.png`;
    };

    const resolveLecturerTitle = (title, name, courseName) => {
        if (title && !title.startsWith('/')) return title;
        const n = (name || '').toLowerCase();
        const c = (courseName || '').toLowerCase();
        if (n.includes('senanayake') || c.includes('01')) return 'Senior Combined Mathematics Specialist';
        if (n.includes('jayasuriya') || c.includes('02')) return 'Consultant Physician & Biology Specialist';
        if (n.includes('perera') || c.includes('03')) return 'Senior Chemistry Lecturer';
        return 'Senior Faculty Lecturer';
    };

    useEffect(() => {
        axios.get('/student/classroom')
            .then(res => {
                const bList = res.data?.businesses || [];
                setBusinesses(bList);
                
                // Collect all batches across businesses
                const allBatches = [];
                bList.forEach(biz => {
                    (biz.batches || []).forEach(batch => {
                        allBatches.push({
                            ...batch,
                            businessId: biz.id,
                            businessName: biz.name,
                            businessLogo: biz.logo
                        });
                    });
                });

                if (allBatches.length > 0) {
                    setSelectedBatch(allBatches[0]);
                    const matchedBiz = bList.find(b => b.id === allBatches[0].businessId) || bList[0];
                    setSelectedBusiness(matchedBiz);
                }
            })
            .catch(() => toast.error("Failed to load classroom data."))
            .finally(() => setLoading(false));
    }, []);

    const allBatches = businesses.flatMap(biz =>
        (biz.batches || []).map(b => ({
            ...b,
            businessId: biz.id,
            businessName: biz.name,
            businessLogo: biz.logo
        }))
    );

    const handleBatchSwitch = (batch) => {
        setSelectedBatch(batch);
        const biz = businesses.find(b => b.id === batch.businessId);
        if (biz) setSelectedBusiness(biz);
        setOpenedCourseId(null);
    };

    if (loading) {
        return (
            <div className="sr-page flex flex-col items-center justify-center py-28 gap-4">
                <Loader2 className="animate-spin text-[#F26B25]" size={44} />
                <p className="text-[14px] font-bold text-[var(--sr-muted)]">Loading your classroom subjects...</p>
            </div>
        );
    }

    if (openedCourseId) {
        return <CourseView courseId={openedCourseId} onBack={() => setOpenedCourseId(null)} />;
    }

    // Extract courses for the selected batch
    let batchCourses = [];
    if (selectedBatch && selectedBatch.groups) {
        const seen = new Map();
        selectedBatch.groups.forEach(group => {
            const gClassType = parseInt(group.classType || 1, 10);
            (group.courses || []).forEach(c => {
                const cType = parseInt(c.courseType || gClassType || 1, 10);
                const key = `${c.id || c.name}`;
                if (!seen.has(key)) {
                    seen.set(key, {
                        ...c,
                        courseType: cType,
                        groupName: group.name,
                        studentPaymentType: c.studentPaymentType || group.type || 3
                    });
                }
            });
        });
        batchCourses = Array.from(seen.values());
    }

    // Apply filters
    const filteredCourses = batchCourses.filter(c => {
        if (classTypeFilter === 'Theory' && c.courseType === 2) return false;
        if (classTypeFilter === 'Paper' && c.courseType !== 2) return false;
        return true;
    });

    const theoryCount = batchCourses.filter(c => c.courseType !== 2).length;
    const paperCount = batchCourses.filter(c => c.courseType === 2).length;

    // Color themes for subject cards
    const cardThemes = [
        {
            bgGradient: 'linear-gradient(135deg, #F26B25 0%, #D9521A 100%)',
            gradient: 'from-[#F26B25] to-[#D9521A]',
            accent: '#F26B25',
            badgeBg: 'bg-[#F26B25]/10 text-[#F26B25] border-[#F26B25]/25',
            glow: 'rgba(242,107,37,0.25)',
            iconBg: 'bg-[#F26B25]',
            btnBg: 'bg-[#F26B25] hover:bg-[#D9521A]'
        },
        {
            bgGradient: 'linear-gradient(135deg, #1DBDB3 0%, #0D9488 100%)',
            gradient: 'from-[#1DBDB3] to-[#0D9488]',
            accent: '#1DBDB3',
            badgeBg: 'bg-[#1DBDB3]/10 text-[#0D9488] dark:text-[#1DBDB3] border-[#1DBDB3]/25',
            glow: 'rgba(29,189,179,0.25)',
            iconBg: 'bg-[#1DBDB3]',
            btnBg: 'bg-[#1DBDB3] hover:bg-[#0D9488]'
        },
        {
            bgGradient: 'linear-gradient(135deg, #0B1226 0%, #1A2547 100%)',
            gradient: 'from-[#0B1226] to-[#24324F]',
            accent: '#0B1226',
            badgeBg: 'bg-[#0B1226]/10 text-[#0B1226] dark:bg-white/10 dark:text-white border-white/20',
            glow: 'rgba(11,18,38,0.25)',
            iconBg: 'bg-[#0B1226] dark:bg-[#24324F]',
            btnBg: 'bg-[#0B1226] hover:bg-[#1A2547] dark:bg-white dark:text-[#0B1226] dark:hover:bg-slate-100'
        }
    ];

    return (
        <div className="sr-page dark-preserve w-full pb-14 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <div className="text-[12px] font-black uppercase tracking-[0.15em] text-[#F26B25]">
                        Academic Portal
                    </div>
                    <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-[var(--sr-text)] tracking-tight mt-1">
                        My Classroom
                    </h1>
                    <p className="text-[13.5px] font-semibold text-[var(--sr-muted)] mt-1">
                        Access video lessons, Zoom recordings, and materials for your enrolled subjects.
                    </p>
                </div>

                {/* Intake Switcher (if student is enrolled in multiple batches) */}
                {allBatches.length > 1 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full">
                        <span className="text-xs font-black uppercase tracking-wider text-[var(--sr-muted)] shrink-0 mr-1">
                            Intake:
                        </span>
                        {allBatches.map(b => (
                            <button
                                key={b.id}
                                type="button"
                                onClick={() => handleBatchSwitch(b)}
                                className={`px-4 py-2 rounded-2xl text-[12.5px] font-black shrink-0 transition-all cursor-pointer ${
                                    selectedBatch?.id === b.id
                                        ? 'bg-[#F26B25] text-white shadow-md'
                                        : 'bg-[var(--sr-card)] text-[var(--sr-muted)] hover:text-[var(--sr-text)] border border-[var(--sr-card-border,rgba(0,0,0,0.06))]'
                                }`}
                            >
                                {b.name}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Live Strip (when class is live or scheduled soon) */}
            <LiveStrip />

            {/* Empty state if not enrolled in any batch */}
            {allBatches.length === 0 ? (
                <div className="sr-card p-10 text-center rounded-3xl mt-4">
                    <Empty
                        icon={BookOpen}
                        title="No Enrolled Classes Found"
                        text="You are not enrolled in any active programmes yet. Explore available courses and enroll to unlock your classroom."
                    />
                    <button
                        type="button"
                        onClick={() => navigate('/student/explore')}
                        className="mt-6 inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#F26B25] hover:bg-[#D9521A] text-white font-extrabold text-[14px] shadow-lg hover:shadow-xl transition-all cursor-pointer"
                    >
                        Explore Available Courses <ChevronRight size={17} />
                    </button>
                </div>
            ) : (
                <>
                    {/* Intake Hero Banner */}
                    <div className="mb-8 rounded-[28px] p-6 sm:p-8 bg-[var(--sr-card)] border border-[var(--sr-card-border,rgba(0,0,0,0.06))] shadow-[0_4px_24px_rgba(0,0,0,0.04)] relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-gradient-to-br from-[#F26B25]/10 via-[#1DBDB3]/10 to-transparent blur-3xl pointer-events-none" />

                        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="flex items-start sm:items-center gap-4 sm:gap-5">
                                <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-[22px] bg-gradient-to-br from-[#0B1226] to-[#1A2547] p-3.5 flex items-center justify-center shrink-0 shadow-md">
                                    <img
                                        src={selectedBatch?.logo || selectedBusiness?.logo || '/logo.png'}
                                        onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/logo.png'; }}
                                        className="w-full h-full object-contain"
                                        alt=""
                                    />
                                </span>
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-[#F26B25]/15 text-[#F26B25] border border-[#F26B25]/25">
                                            {selectedBusiness?.name || 'Combined Mathematics'}
                                        </span>
                                        <span className="text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 flex items-center gap-1">
                                            <CheckCircle2 size={12} /> Full Syllabus Access
                                        </span>
                                    </div>
                                    <h2 className="text-xl sm:text-2xl md:text-3xl font-black text-[var(--sr-text)] tracking-tight mt-1.5">
                                        {selectedBatch?.name || 'Classroom Intake'}
                                    </h2>
                                    <p className="text-[13px] font-semibold text-[var(--sr-muted)] mt-1">
                                        All your active theory lectures, Zoom recordings, and paper materials are unlocked below.
                                    </p>
                                </div>
                            </div>

                            {/* Class Format Filters */}
                            <div className="flex items-center gap-2 self-start md:self-auto shrink-0 bg-[var(--sr-card-2,#f8f6f0)] dark:bg-black/20 p-1.5 rounded-2xl border border-[var(--sr-card-border,rgba(0,0,0,0.06))]">
                                <button
                                    type="button"
                                    onClick={() => setClassTypeFilter('All')}
                                    className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                        classTypeFilter === 'All'
                                            ? 'bg-[var(--sr-navy)] text-white dark:bg-white dark:text-[#0B1226] shadow-sm'
                                            : 'text-[var(--sr-muted)] hover:text-[var(--sr-text)]'
                                    }`}
                                >
                                    All ({batchCourses.length})
                                </button>
                                {theoryCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setClassTypeFilter('Theory')}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                            classTypeFilter === 'Theory'
                                                ? 'bg-[#F26B25] text-white shadow-sm'
                                                : 'text-[var(--sr-muted)] hover:text-[var(--sr-text)]'
                                        }`}
                                    >
                                        📘 Theory ({theoryCount})
                                    </button>
                                )}
                                {paperCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setClassTypeFilter('Paper')}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
                                            classTypeFilter === 'Paper'
                                                ? 'bg-[#1DBDB3] text-white shadow-sm'
                                                : 'text-[var(--sr-muted)] hover:text-[var(--sr-text)]'
                                        }`}
                                    >
                                        📝 Paper ({paperCount})
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Section Title */}
                    <div className="flex items-center justify-between mb-5">
                        <h3 className="text-lg sm:text-xl font-black text-[var(--sr-text)] flex items-center gap-2.5">
                            <span className="w-8 h-8 rounded-xl bg-[#F26B25]/15 text-[#F26B25] flex items-center justify-center">
                                <GraduationCap size={18} />
                            </span>
                            Enrolled Subjects ({filteredCourses.length})
                        </h3>
                    </div>

                    {/* Large Modern Subject Cards Grid */}
                    {filteredCourses.length === 0 ? (
                        <div className="sr-card p-12 text-center rounded-3xl">
                            <Empty
                                icon={BookOpen}
                                title={`No ${classTypeFilter} subjects found`}
                                text="Try selecting 'All' from the filters above."
                            />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {filteredCourses.map((course, idx) => {
                                const theme = cardThemes[idx % cardThemes.length];
                                const isPaper = course.courseType === 2;
                                const lecturerImg = resolveLecturerPhoto(course.lecturerPhoto, course.lecturerName, course.name);
                                const lecturerRole = resolveLecturerTitle(course.lecturerTitle, course.lecturerName, course.name);

                                return (
                                    <div
                                        key={course.id}
                                        onClick={() => setOpenedCourseId(course.id)}
                                        className="group rounded-[28px] bg-[var(--sr-card)] border border-[var(--sr-card-border,rgba(0,0,0,0.06))] p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_20px_40px_rgba(0,0,0,0.08)] cursor-pointer relative overflow-hidden"
                                    >
                                        {/* Subtle top gradient accent */}
                                        <div
                                            style={{ background: theme.bgGradient }}
                                            className="absolute top-0 left-0 right-0 h-1.5"
                                        />

                                        <div>
                                            {/* Card Top Row: Large Elegant ERP Logo Badge + Format & Access */}
                                            <div className="flex items-center justify-between gap-3 mb-5">
                                                <div className="flex items-center gap-3">
                                                    {/* 🔥 Large Enhanced ERP Logo Badge 🔥 */}
                                                    <div 
                                                        style={{ background: theme.bgGradient }}
                                                        className="w-14 h-14 sm:w-16 sm:h-16 rounded-[22px] flex flex-col items-center justify-center text-white shadow-lg group-hover:scale-105 group-hover:shadow-xl transition-all duration-300 ring-2 ring-white/35 dark:ring-white/15 border border-white/20 shrink-0 relative overflow-hidden"
                                                    >
                                                        <div className="absolute -top-3 -left-3 w-8 h-8 rounded-full bg-white/30 blur-sm pointer-events-none" />
                                                        <GraduationCap size={20} className="text-white drop-shadow-sm mb-0.5" />
                                                        <span className="text-[12px] sm:text-[13px] font-black tracking-wider uppercase leading-none drop-shadow">
                                                            ERP
                                                        </span>
                                                    </div>
                                                    <div>
                                                        <span className="block text-[11px] font-black uppercase tracking-wider text-[var(--sr-muted)]">
                                                            {course.stream || selectedBusiness?.name || 'Classroom'}
                                                        </span>
                                                        <span className="block text-xs font-bold text-[var(--sr-text)] mt-0.5">
                                                            {isPaper ? '📝 Paper Class' : '📘 Theory Class'}
                                                        </span>
                                                    </div>
                                                </div>

                                                <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 shrink-0 flex items-center gap-1 shadow-xs">
                                                    <CheckCircle2 size={11} /> Full Access
                                                </span>
                                            </div>

                                            {/* Big Bold Subject Title */}
                                            <h3 className="text-xl sm:text-2xl font-black text-[var(--sr-text)] tracking-tight leading-snug group-hover:text-[#F26B25] transition-colors mt-2">
                                                {course.name}
                                            </h3>

                                            {/* 🔥 Dedicated Lecturer Profile Row with Photo 🔥 */}
                                            <div className="mt-4 p-3 rounded-2xl bg-[var(--sr-card-2,#f8f6f0)] dark:bg-black/25 border border-[var(--sr-card-border,rgba(0,0,0,0.06))] flex items-center gap-3 group/lecturer transition-all hover:border-[#F26B25]/30">
                                                <div className="relative shrink-0">
                                                    <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-white dark:border-[#1A2547] shadow-md ring-2 ring-[#F26B25]/25 bg-gradient-to-br from-[#0B1226] to-[#1A2547] flex items-center justify-center">
                                                        <img 
                                                            src={lecturerImg} 
                                                            alt={course.lecturerName || 'Lecturer'} 
                                                            className="w-full h-full object-cover object-top group-hover/lecturer:scale-110 transition-transform duration-300"
                                                            onError={(e) => {
                                                                e.currentTarget.style.display = 'none';
                                                                const fb = e.currentTarget.parentElement?.querySelector('.lecturer-initial');
                                                                if (fb) fb.style.display = 'flex';
                                                            }}
                                                        />
                                                        <div 
                                                            style={{ display: 'none' }}
                                                            className="lecturer-initial w-full h-full items-center justify-center font-black text-white text-base bg-gradient-to-br from-[#F26B25] to-[#D9521A]"
                                                        >
                                                            {(course.lecturerName || 'L').charAt(0)}
                                                        </div>
                                                    </div>
                                                    <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0B1226] flex items-center justify-center text-[9px] font-black text-white shadow-sm" title="Verified Faculty">
                                                        ✓
                                                    </span>
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="text-[13.5px] sm:text-[14.5px] font-black text-[var(--sr-text)] truncate leading-tight group-hover/lecturer:text-[#F26B25] transition-colors">
                                                            {course.lecturerName || (course.id === 8 ? 'Eng. S. Senanayake' : course.id === 9 ? 'Dr. K. Jayasuriya' : 'Prof. H. Perera')}
                                                        </span>
                                                        <CheckCircle2 size={13} className="text-[#1DBDB3] shrink-0" fill="currentColor" />
                                                    </div>
                                                    <span className="block text-[11px] sm:text-[11.5px] font-bold text-[var(--sr-muted)] truncate mt-0.5">
                                                        {lecturerRole}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Content Highlights */}
                                            <div className="mt-5 pt-4 border-t border-[var(--sr-card-border,rgba(0,0,0,0.06))] space-y-2">
                                                <div className="flex items-center gap-2 text-xs font-bold text-[var(--sr-muted)]">
                                                    <span className="w-5 h-5 rounded-lg bg-[#F26B25]/10 text-[#F26B25] flex items-center justify-center shrink-0">
                                                        <PlayCircle size={12} />
                                                    </span>
                                                    <span>Video Lessons & Zoom Replays</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-xs font-bold text-[var(--sr-muted)]">
                                                    <span className="w-5 h-5 rounded-lg bg-[#1DBDB3]/10 text-[#0D9488] dark:text-[#1DBDB3] flex items-center justify-center shrink-0">
                                                        <Radio size={12} />
                                                    </span>
                                                    <span>Live Interactive Classes & Zoom</span>
                                                </div>
                                                <div className="flex items-center gap-2 text-xs font-bold text-[var(--sr-muted)]">
                                                    <span className="w-5 h-5 rounded-lg bg-[#0B1226]/10 dark:bg-white/10 text-[var(--sr-text)] flex items-center justify-center shrink-0">
                                                        <FileText size={12} />
                                                    </span>
                                                    <span>Structured Notes & PDF Tutes</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Bottom Action Button */}
                                        <div className="mt-6 pt-4 border-t border-[var(--sr-card-border,rgba(0,0,0,0.06))] flex items-center justify-between">
                                            <span className="text-[12px] font-extrabold text-[var(--sr-muted)]">
                                                Start Learning
                                            </span>
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setOpenedCourseId(course.id);
                                                }}
                                                className={`px-4 py-2.5 rounded-xl text-white font-extrabold text-xs flex items-center gap-1.5 shadow-md group-hover:shadow-lg transition-all ${theme.btnBg} cursor-pointer`}
                                            >
                                                Enter Subject <ChevronRight size={15} className="group-hover:translate-x-0.5 transition-transform" />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

/** Live now / next live strip with the attendance-marking Join button. */
function LiveStrip() {
    const { liveNow, next, reload } = useLiveClasses();
    const live = liveNow || next;
    if (!live) return null;
    return (
        <div className={`mb-6 rounded-[24px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${liveNow ? 'dark-preserve text-white shadow-lg' : 'sr-card'}`}
            style={liveNow ? { background: 'linear-gradient(135deg,#F26B25,#D9521A)' } : undefined}>
            <span className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${liveNow ? 'bg-white text-[#F26B25]' : 'bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)]'}`}>
                {liveNow ? <Radio size={22} className="animate-pulse" /> : <CalendarClock size={22} />}
            </span>
            <div className="min-w-0 flex-1">
                <div className={`text-[11.5px] font-extrabold uppercase tracking-[0.1em] ${liveNow ? 'text-white/80' : 'text-[var(--sr-muted)]'}`}>{liveNow ? 'Live now' : 'Next live class'}{live.attended ? ' · ✓ attendance marked' : ''}</div>
                <div className={`text-[16px] font-extrabold truncate ${liveNow ? '' : 'text-[var(--sr-text)]'}`}>{live.title || live.courseName}</div>
                <div className={`text-[12.5px] truncate ${liveNow ? 'text-white/75' : 'text-[var(--sr-muted)]'}`}>{liveTimeLabel(live)}</div>
            </div>
            {liveNow && (
                <button type="button" onClick={() => joinLiveClass(liveNow, reload)} className="h-11 px-5 rounded-2xl bg-white text-[#C24A12] font-extrabold text-[14px] flex items-center justify-center gap-2 cursor-pointer shadow-md hover:scale-105 active:scale-95 transition-all">
                    <Video size={17} /> Join & mark attendance
                </button>
            )}
        </div>
    );
}
