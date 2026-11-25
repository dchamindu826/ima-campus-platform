import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from '../../../api/axios';
import { Loader2, BookOpen, Layers, ArrowLeft, ChevronRight, PlayCircle, Radio, Video, CalendarClock, FileText } from 'lucide-react';
import { PageHead, Pill, Empty } from './sunrise/ui';
import { useLiveClasses, joinLiveClass, liveTimeLabel } from './sunrise/useLiveClasses';
import toast from 'react-hot-toast';
import CourseView from './CourseView';

export default function MyClassroom() {
    const [businesses, setBusinesses] = useState([]);
    const [loading, setLoading] = useState(true);

    const [selectionLevel, setSelectionLevel] = useState(0);
    const [selectedBusiness, setSelectedBusiness] = useState(null);
    const [selectedStream, setSelectedStream] = useState(null);
    const [selectedBatch, setSelectedBatch] = useState(null);

    const [openedCourseId, setOpenedCourseId] = useState(null);
    const [activeStream, setActiveStream] = useState('All');
    const [classTypeFilter, setClassTypeFilter] = useState('All'); // 'All', 'Theory', 'Paper'

    const backendBaseUrl = axios.defaults.baseURL ? axios.defaults.baseURL.replace('/api', '') : 'https://sm48pro.lk';

    useEffect(() => {
        axios.get('/student/classroom')
            .then(res => setBusinesses(res.data?.businesses || []))
            .catch(() => toast.error("Failed to load data."))
            .finally(() => setLoading(false));
    }, []);

    const getImageUrl = (imageName) => imageName && imageName !== 'null' && imageName !== 'default.png'
        ? `${backendBaseUrl}/storage/icons/${imageName}`
        : '/logo.png';

    const handleBusinessSelect = (biz) => {
        setSelectedBusiness(biz);

        const streams = getEnrolledStreams(biz);

        if (biz.batches && biz.batches.length === 1) {
            setSelectedBatch(biz.batches[0]);

            if (streams.length === 1) {
                setSelectedStream(streams[0]);
                setSelectionLevel(3);
            } else {
                setSelectionLevel(1);
            }
        } else if (biz.batches && biz.batches.length > 1) {
            if (streams.length === 1) {
                setSelectedStream(streams[0]);
                setSelectionLevel(2); // Skip stream selection
            } else {
                setSelectionLevel(1);
            }
        } else {
            toast.error("No batches found for this business.");
        }
    };

    const getEnrolledStreams = (business) => {
        if (!business) return [];
        const streams = new Set();
        let hasCommon = false;
        business.batches?.forEach(b => {
            b.groups?.forEach(g => {
                g.courses?.forEach(c => {
                    if (c.stream) streams.add(c.stream);
                    else hasCommon = true;
                });
            });
        });
        const arr = Array.from(streams);
        if (hasCommon) arr.push("Common Subjects");
        return arr;
    };

    const getFilteredBatches = () => {
        if (!selectedBusiness || !selectedStream) return [];
        return selectedBusiness.batches.filter(b => {
            return b.groups.some(g =>
                g.courses.some(c =>
                    (c.stream === selectedStream) || (!c.stream && selectedStream === "Common Subjects")
                )
            );
        });
    };

    const handleBack = () => {
        if (openedCourseId) {
            setOpenedCourseId(null);
            return;
        }
        if (selectionLevel > 0) {
            if (selectionLevel === 1) {
                setSelectionLevel(0);
                setSelectedBusiness(null);
            } else if (selectionLevel === 2) {
                const streams = getEnrolledStreams(selectedBusiness);
                if (streams.length === 1) {
                    setSelectionLevel(0);
                    setSelectedBusiness(null);
                    setSelectedStream(null);
                } else {
                    setSelectionLevel(1);
                    setSelectedStream(null);
                }
                setSelectedBatch(null);
                setActiveStream('All');
                setClassTypeFilter('All');
            } else if (selectionLevel === 3) {
                if (selectedBusiness?.batches?.length === 1) {
                    const streams = getEnrolledStreams(selectedBusiness);
                    if (streams.length === 1) {
                        setSelectionLevel(0);
                        setSelectedBusiness(null);
                        setSelectedBatch(null);
                        setSelectedStream(null);
                    } else {
                        setSelectionLevel(1);
                        setSelectedBatch(null);
                        setSelectedStream(null);
                        setActiveStream('All');
                    }
                } else {
                    setSelectionLevel(2);
                    setSelectedBatch(null);
                    setActiveStream('All');
                }
                setClassTypeFilter('All');
            }
        }
    };

    const renderGroupedCourses = () => {
        if (!selectedBatch || !selectedBatch.groups) {
            return (
                <div className="sr-card"><Empty icon={BookOpen} title="No subjects found for this batch" /></div>
            );
        }

        // 🔥 Separate Full Payment IDs for Theory and Paper to prevent cross-filtering
        const fullPaymentTheoryIds = new Set();
        const fullPaymentPaperIds = new Set();
        selectedBatch.groups.forEach(group => {
            const gClassType = parseInt(group.classType || 1, 10);
            if (group.type !== 1) {
                group.courses?.forEach(c => {
                    const cType = parseInt(c.courseType || gClassType || 1, 10);
                    if (cType === 2) fullPaymentPaperIds.add(c.id);
                    else fullPaymentTheoryIds.add(c.id);
                });
            }
        });

        // Calculate count of Theory vs Paper courses across batch groups
        let totalTheoryCourses = 0;
        let totalPaperCourses = 0;
        const countedTheoryIds = new Set();
        const countedPaperIds = new Set();

        selectedBatch.groups.forEach(group => {
            const gClassType = parseInt(group.classType || 1, 10);
            let cList = group.courses || [];
            if (group.type === 1) {
                const excludeSet = gClassType === 2 ? fullPaymentPaperIds : fullPaymentTheoryIds;
                cList = cList.filter(c => !excludeSet.has(c.id));
            }
            cList.forEach(c => {
                const cType = parseInt(c.courseType || gClassType || 1, 10);
                if (cType === 2) {
                    if (!countedPaperIds.has(c.id)) {
                        countedPaperIds.add(c.id);
                        totalPaperCourses++;
                    }
                } else {
                    if (!countedTheoryIds.has(c.id)) {
                        countedTheoryIds.add(c.id);
                        totalTheoryCourses++;
                    }
                }
            });
        });

        let hasAnyCourse = false;

        const content = selectedBatch.groups.flatMap((group, gIdx) => {
            const isPaperGroup = parseInt(group.classType || 1, 10) === 2;

            // Class Type filter check
            if (classTypeFilter === 'Theory' && isPaperGroup) return [];
            if (classTypeFilter === 'Paper' && !isPaperGroup) return [];

            let coursesForGroup = group.courses || [];

            // 🔥 FIX: Deduplicate courses by name and courseType in case of duplicate database records
            const seenCourses = new Map();
            coursesForGroup.forEach(c => {
                const key = `${(c.name || '').trim().toLowerCase()}_${c.courseType || group.classType || 1}`;
                if (!seenCourses.has(key)) {
                    seenCourses.set(key, c);
                }
            });
            coursesForGroup = Array.from(seenCourses.values());

            // 🔥 FIX: Remove subjects from monthly group if already in corresponding full payment
            if (group.type === 1) {
                const excludeSet = isPaperGroup ? fullPaymentPaperIds : fullPaymentTheoryIds;
                coursesForGroup = coursesForGroup.filter(c => !excludeSet.has(c.id));
            }

            // Filter by selected stream
            if (activeStream !== 'All') {
                coursesForGroup = coursesForGroup.filter(c => (c.stream === activeStream) || (!c.stream && activeStream === "Common Subjects"));
            }

            // Filter courses by classTypeFilter as well
            if (classTypeFilter === 'Theory') {
                coursesForGroup = coursesForGroup.filter(c => parseInt(c.courseType || group.classType || 1, 10) !== 2);
            } else if (classTypeFilter === 'Paper') {
                coursesForGroup = coursesForGroup.filter(c => parseInt(c.courseType || group.classType || 1, 10) === 2);
            }

            if (coursesForGroup.length === 0) return [];
            hasAnyCourse = true;

            // Group courses by their individual payment type
            const coursesByPaymentType = {
                1: coursesForGroup.filter(c => c.studentPaymentType === 1 || c.studentPaymentType === undefined),
                2: coursesForGroup.filter(c => c.studentPaymentType === 2),
                3: coursesForGroup.filter(c => c.studentPaymentType === 3)
            };

            const groupBlocks = [];

            Object.entries(coursesByPaymentType).forEach(([type, courses]) => {
                if (courses.length === 0) return;

                const isMonthly = parseInt(type) === 1;
                const isInstallment = parseInt(type) === 2;
                const classLabel = isPaperGroup ? "Paper Class" : "Theory Class";
                const groupTitle = isMonthly
                    ? group.name.toLowerCase().includes("monthly payment") ? `${classLabel} - ${group.name}` : `${classLabel} - Monthly Payment (${group.name})`
                    : isInstallment
                        ? `${classLabel} - Installment Payment`
                        : `${classLabel} - Full Payment`;

                groupBlocks.push(
                    <section key={`${gIdx}-${type}`} className="sr-card p-5 sm:p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-2">
                            <h4 className="m-0 flex items-center gap-2.5 text-[17px] font-extrabold text-[var(--sr-text)]">
                                <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${isPaperGroup ? 'bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)]' : 'bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)]'}`}>
                                    {isPaperGroup ? <FileText size={17} /> : <BookOpen size={17} />}
                                </span>
                                {isPaperGroup ? 'Paper class subjects' : 'Theory class subjects'}
                            </h4>
                            <Pill tone={isPaperGroup ? 'orange' : isMonthly ? 'teal' : 'navy'} className="max-w-full truncate" title={groupTitle}>{groupTitle}</Pill>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {courses.map((course, ci) => {
                                const isPaperCourse = parseInt(course.courseType || group.classType || 1, 10) === 2;
                                return (
                                    <button
                                        type="button"
                                        key={course.id}
                                        onClick={() => setOpenedCourseId(course.id)}
                                        className="text-left rounded-[22px] bg-[var(--sr-card-2)] p-4 sm:p-5 flex items-center gap-4 group cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-[var(--sr-shadow)]"
                                    >
                                        <span className={`w-14 h-14 rounded-2xl flex items-center justify-center text-[13px] font-extrabold shrink-0 ${isPaperCourse ? 'bg-[#F26B25] text-white' : ['bg-[#1DBDB3] text-[#0B1226]', 'bg-[#0B1226] text-white dark:bg-[#24324F]'][ci % 2]}`}>
                                            {(course.code || course.name || 'S').slice(0, 3).toUpperCase()}
                                        </span>
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[17px] font-extrabold text-[var(--sr-text)] truncate">{course.name}</span>
                                            <span className="block text-[12.5px] font-semibold text-[var(--sr-muted)] mt-0.5">{isPaperCourse ? 'Papers & marking' : 'Lessons, recordings & tutes'}</span>
                                        </span>
                                        <span className="w-11 h-11 rounded-2xl bg-[var(--sr-card)] text-[var(--sr-orange)] flex items-center justify-center shrink-0 group-hover:bg-[var(--sr-orange)] group-hover:text-white transition-colors">
                                            <PlayCircle size={22} />
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </section>
                );
            });

            return groupBlocks;
        });

        const chip = (active) => `h-10 px-4 rounded-xl text-[13px] font-extrabold transition-colors cursor-pointer ${active ? 'bg-[var(--sr-orange)] text-white' : 'text-[var(--sr-muted)] hover:text-[var(--sr-text)]'}`;

        return (
            <div className="space-y-5">
                {(totalTheoryCourses > 0 && totalPaperCourses > 0) && (
                    <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--sr-card)] w-fit shadow-[var(--sr-shadow)]">
                        <button type="button" onClick={() => setClassTypeFilter('All')} className={chip(classTypeFilter === 'All')}>All ({totalTheoryCourses + totalPaperCourses})</button>
                        <button type="button" onClick={() => setClassTypeFilter('Theory')} className={chip(classTypeFilter === 'Theory')}>📘 Theory ({totalTheoryCourses})</button>
                        <button type="button" onClick={() => setClassTypeFilter('Paper')} className={chip(classTypeFilter === 'Paper')}>📝 Paper class ({totalPaperCourses})</button>
                    </div>
                )}

                {!hasAnyCourse ? (
                    <div className="sr-card"><Empty icon={BookOpen} title={`No ${classTypeFilter !== 'All' ? classTypeFilter.toLowerCase() + ' ' : ''}subjects for this selection`} /></div>
                ) : content}
            </div>
        );
    };

    if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#F26B25]" size={40} /></div>;

    if (openedCourseId) {
        return <CourseView courseId={openedCourseId} onBack={handleBack} />;
    }

    const bigTile = 'text-left rounded-[28px] p-6 flex items-center gap-5 cursor-pointer transition-all hover:-translate-y-1 min-h-[150px]';

    return (
        <div className="sr-page dark-preserve w-full pb-10">
            <PageHead eyebrow="Learning" title="My classroom" subtitle="Your subjects, live classes, recordings and papers." />

            <LiveStrip />

            {selectionLevel > 0 && (
                <div className="mb-5 flex flex-wrap items-center gap-3">
                    <button type="button" onClick={handleBack} className="h-11 px-4 rounded-2xl bg-[var(--sr-card)] text-[var(--sr-text)] text-[13.5px] font-extrabold flex items-center gap-2 shadow-[var(--sr-shadow)] cursor-pointer hover:-translate-x-0.5 transition-transform">
                        <ArrowLeft size={17} /> Back
                    </button>
                    <div className="flex items-center flex-wrap gap-1.5 text-[13px] font-bold text-[var(--sr-muted)]">
                        <span className="text-[var(--sr-text)]">{selectedBusiness?.name}</span>
                        {selectionLevel >= 2 && <><ChevronRight size={14} /> <span className="text-[var(--sr-text)]">{selectedStream}</span></>}
                        {selectionLevel >= 3 && <><ChevronRight size={14} /> <span className="text-[var(--sr-orange)]">{selectedBatch?.name}</span></>}
                    </div>
                </div>
            )}

            {selectionLevel === 0 && (
                businesses.length === 0 ? (
                    <div className="sr-card"><Empty icon={BookOpen} title="You're not enrolled yet" text="Enroll in a course from Explore courses and it will appear here." /></div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {businesses.map((biz, i) => (
                            <button type="button" key={biz.id} onClick={() => handleBusinessSelect(biz)}
                                className={`${bigTile} dark-preserve text-white min-h-[190px]`}
                                style={{ background: i % 2 === 0
                                    ? 'radial-gradient(420px 220px at 100% 0%, rgba(255,170,122,.45), transparent 60%), linear-gradient(135deg,#F26B25,#C9501A)'
                                    : 'radial-gradient(420px 220px at 100% 0%, rgba(29,189,179,.40), transparent 60%), linear-gradient(135deg,#0B1226,#1A2547)' }}>
                                <span className="w-24 h-24 rounded-[24px] bg-white/15 flex items-center justify-center shrink-0">
                                    <img src={getImageUrl(biz.logo)} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/logo.png'; }} className="w-16 h-16 object-contain" alt="" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-[24px] font-extrabold leading-tight tracking-[-0.02em]">{biz.name}</span>
                                    <span className="mt-2 inline-flex items-center gap-1.5 text-[13px] font-bold text-white/80">{biz.batches?.length || 0} batch{biz.batches?.length === 1 ? '' : 'es'} · Open <ChevronRight size={15} /></span>
                                </span>
                            </button>
                        ))}
                    </div>
                )
            )}

            {selectionLevel === 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {getEnrolledStreams(selectedBusiness).map((stream, idx) => (
                        <button type="button" key={idx} onClick={() => { setSelectedStream(stream); setSelectionLevel(2); }} className={`${bigTile} sr-card`}>
                            <span className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${idx % 2 ? 'bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)]' : 'bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)]'}`}><Layers size={26} /></span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[21px] font-extrabold text-[var(--sr-text)]">{stream}</span>
                                <span className="block text-[13px] font-semibold text-[var(--sr-muted)] mt-1">Stream</span>
                            </span>
                            <ChevronRight className="text-[var(--sr-muted)]" />
                        </button>
                    ))}
                </div>
            )}

            {selectionLevel === 2 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {getFilteredBatches().map(batch => (
                        <button type="button" key={batch.id} onClick={() => { setSelectedBatch(batch); setSelectionLevel(3); setActiveStream(selectedStream); }} className={`${bigTile} sr-card`}>
                            <span className="dark-preserve w-20 h-20 rounded-[22px] bg-[#0B1226] p-3.5 flex items-center justify-center shrink-0">
                                <img src={getImageUrl(batch.logo || selectedBusiness?.logo)} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = '/logo.png'; }} className="w-full h-full object-contain" alt="" />
                            </span>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[21px] font-extrabold text-[var(--sr-text)] truncate">{batch.name}</span>
                                <span className="block text-[13px] font-semibold text-[var(--sr-muted)] mt-1">View subjects</span>
                            </span>
                            <ChevronRight className="text-[var(--sr-muted)]" />
                        </button>
                    ))}
                </div>
            )}

            {selectionLevel === 3 && (
                <div className="space-y-5">
                    {(() => {
                        const streams = Array.from(new Set(selectedBatch?.groups?.flatMap(g => g.courses?.map(c => c.stream).filter(Boolean))));
                        if (streams.length === 0) return null;
                        return (
                            <div className="flex flex-wrap gap-2">
                                {['All', ...streams].map(stream => (
                                    <button type="button" key={stream} onClick={() => setActiveStream(stream)}
                                        className={`h-10 px-4 rounded-xl text-[13px] font-extrabold transition-colors cursor-pointer ${activeStream === stream ? 'bg-[var(--sr-navy)] text-white dark:bg-white dark:text-[#0B1226]' : 'bg-[var(--sr-card)] text-[var(--sr-muted)] hover:text-[var(--sr-text)]'}`}>
                                        {stream}
                                    </button>
                                ))}
                            </div>
                        );
                    })()}
                    {renderGroupedCourses()}
                </div>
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
        <div className={`mb-5 rounded-[24px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 ${liveNow ? 'dark-preserve text-white' : 'sr-card'}`}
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
                <button type="button" onClick={() => joinLiveClass(liveNow, reload)} className="h-11 px-5 rounded-2xl bg-white text-[#C24A12] font-extrabold text-[14px] flex items-center justify-center gap-2 cursor-pointer">
                    <Video size={17} /> Join & mark attendance
                </button>
            )}
        </div>
    );
}
