import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  GraduationCap,
  Calendar,
  Clock,
  Layers,
  Plus,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Info,
  ChevronRight,
  User,
  CreditCard,
  Gift,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function BentoProgrammeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [programme, setProgramme] = useState(null);
  const [years, setYears] = useState([]);
  const [intakes, setIntakes] = useState([]);

  // Modals State
  const [yearModalOpen, setYearModalOpen] = useState(false);
  const [editYearModalOpen, setEditYearModalOpen] = useState(false);
  const [deleteYearModalOpen, setDeleteYearModalOpen] = useState(false);
  const [targetYear, setTargetYear] = useState(null);

  const [intakeModalOpen, setIntakeModalOpen] = useState(false);
  const [editIntakeModalOpen, setEditIntakeModalOpen] = useState(false);
  const [deleteIntakeModalOpen, setDeleteIntakeModalOpen] = useState(false);
  const [targetIntake, setTargetIntake] = useState(null);

  const [uploading, setUploading] = useState(false);

  // Year Form
  const [yearForm, setYearForm] = useState({
    title: '',
    duration: '1 Year',
    logo: '📐',
    note: '',
  });

  // Intake Form
  const [intakeForm, setIntakeForm] = useState({
    yearId: '',
    isCommon: false,
    name: '',
    logo: '🎓',
    paymentPlan: 'both',
    classType: 'both',
    bundleOffer: false,
    bundleDetails: '',
    installmentPlan: false,
    installmentDetails: '',
    status: 'active',
  });

  // Fetch Full Programme Hierarchy
  const fetchProgrammeData = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/programmes/${id}`);
      if (res.data && res.data.success) {
        setProgramme(res.data.programme);
        setYears(res.data.years || []);
        setIntakes(res.data.intakes || []);
      } else {
        toast.error('Failed to load programme');
      }
    } catch (err) {
      console.error('Error fetching programme details:', err);
      toast.error('Programme not found');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) {
      fetchProgrammeData();
    }
  }, [id]);

  // Handle Image Upload Helper
  const handleImageUpload = async (e, callback) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
      setUploading(true);
      toast.loading('Uploading logo image...', { id: 'img-up' });
      const res = await api.post('/admin/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data && res.data.success) {
        callback(res.data.url);
        toast.success('Logo uploaded successfully!', { id: 'img-up' });
      }
    } catch (err) {
      console.error('Image upload failed', err);
      toast.error('Failed to upload image', { id: 'img-up' });
    } finally {
      setUploading(false);
    }
  };

  // YEAR CRUD
  const handleCreateYear = async (e) => {
    e.preventDefault();
    if (!yearForm.title.trim()) {
      toast.error('Year title is required');
      return;
    }
    try {
      const res = await api.post(`/admin/programmes/${id}/years`, yearForm);
      if (res.data && res.data.success) {
        toast.success('Academic Year created successfully!');
        setYearModalOpen(false);
        fetchProgrammeData();
      }
    } catch (err) {
      toast.error('Failed to create academic year');
    }
  };

  const openEditYear = (yr) => {
    setTargetYear(yr);
    setYearForm({
      title: yr.title || '',
      duration: yr.duration || '1 Year',
      logo: yr.logo || '📐',
      note: yr.note || '',
    });
    setEditYearModalOpen(true);
  };

  const handleEditYear = async (e) => {
    e.preventDefault();
    if (!targetYear) return;
    try {
      const res = await api.put(`/admin/years/${targetYear.id}`, yearForm);
      if (res.data && res.data.success) {
        toast.success('Academic Year updated successfully!');
        setEditYearModalOpen(false);
        fetchProgrammeData();
      }
    } catch (err) {
      toast.error('Failed to update academic year');
    }
  };

  const handleDeleteYear = async () => {
    if (!targetYear) return;
    try {
      const res = await api.delete(`/admin/years/${targetYear.id}`);
      if (res.data && res.data.success) {
        toast.success('Academic Year deleted successfully!');
        setDeleteYearModalOpen(false);
        fetchProgrammeData();
      }
    } catch (err) {
      toast.error('Failed to delete academic year');
    }
  };

  // INTAKE CRUD
  const openCreateIntake = (preselectedYearId = '') => {
    const isCommon = preselectedYearId === 'common';
    setIntakeForm({
      yearId: preselectedYearId || '',
      isCommon: isCommon,
      name: '',
      logo: '🎓',
      paymentPlan: 'both',
      classType: 'both',
      bundleOffer: false,
      bundleDetails: '',
      installmentPlan: false,
      installmentDetails: '',
      status: 'active',
    });
    setIntakeModalOpen(true);
  };

  const handleCreateIntake = async (e) => {
    e.preventDefault();
    if (!intakeForm.name.trim()) {
      toast.error('Intake name is required');
      return;
    }
    try {
      const isCommonIntake = intakeForm.yearId === 'common' || Boolean(intakeForm.isCommon);
      const payload = {
        ...intakeForm,
        isCommon: isCommonIntake,
        yearId: isCommonIntake ? null : (intakeForm.yearId ? parseInt(intakeForm.yearId) : null),
        bundleOffer: Boolean(intakeForm.bundleOffer),
        installmentPlan: Boolean(intakeForm.installmentPlan),
        bundleDetails: intakeForm.bundleOffer
          ? (typeof intakeForm.bundleDetails === 'object'
              ? JSON.stringify(intakeForm.bundleDetails)
              : (intakeForm.bundleDetails || JSON.stringify({
                  enabled: true,
                  excludedSubjectIds: [],
                  rules: [
                    { id: 1, minSubjects: 2, pricingType: 'per_subject', price: 3200, title: '2 Subjects Rate' },
                    { id: 2, minSubjects: 3, pricingType: 'fixed_bundle', price: 8500, title: '3 Subjects Pack' }
                  ]
                })))
          : null,
        installmentDetails: intakeForm.installmentPlan
          ? (typeof intakeForm.installmentDetails === 'object'
              ? JSON.stringify(intakeForm.installmentDetails)
              : (intakeForm.installmentDetails || JSON.stringify({
                  enabled: true,
                  totalInstallments: 3,
                  schedule: [
                    { installmentNumber: 1, amount: 15000, dueDays: 0, label: '1st Installment (Upfront)' },
                    { installmentNumber: 2, amount: 10000, dueDays: 30, label: '2nd Installment (+30d)' },
                    { installmentNumber: 3, amount: 10000, dueDays: 30, label: '3rd Installment (+60d)' }
                  ]
                })))
          : null,
      };
      const res = await api.post(`/admin/programmes/${id}/intakes`, payload);
      if (res.data && res.data.success) {
        toast.success('Intake created successfully!');
        setIntakeModalOpen(false);
        fetchProgrammeData();
      }
    } catch (err) {
      toast.error('Failed to create intake');
    }
  };

  const openEditIntake = (itk) => {
    setTargetIntake(itk);
    const isCommon = Boolean(itk.isCommon);
    setIntakeForm({
      yearId: isCommon ? 'common' : (itk.yearId ? String(itk.yearId) : ''),
      isCommon: isCommon,
      name: itk.name || '',
      logo: itk.logo || '🎓',
      paymentPlan: itk.paymentPlan || 'both',
      classType: itk.classType || 'both',
      bundleOffer: Boolean(itk.bundleOffer),
      bundleDetails: itk.bundleDetails || '',
      installmentPlan: Boolean(itk.installmentPlan),
      installmentDetails: itk.installmentDetails || '',
      status: itk.status || 'active',
    });
    setEditIntakeModalOpen(true);
  };

  const handleEditIntake = async (e) => {
    e.preventDefault();
    if (!targetIntake) return;
    try {
      const isCommonIntake = intakeForm.yearId === 'common' || Boolean(intakeForm.isCommon);
      const payload = {
        ...intakeForm,
        isCommon: isCommonIntake,
        yearId: isCommonIntake ? null : (intakeForm.yearId ? parseInt(intakeForm.yearId) : null),
        bundleOffer: Boolean(intakeForm.bundleOffer),
        installmentPlan: Boolean(intakeForm.installmentPlan),
        paymentGroups: targetIntake.paymentGroups,
        bundleDetails: intakeForm.bundleOffer
          ? (targetIntake.bundleDetails || JSON.stringify({
              enabled: true,
              excludedSubjectIds: [],
              rules: [
                { id: 1, minSubjects: 2, pricingType: 'per_subject', price: 3200, title: '2 Subjects Rate' },
                { id: 2, minSubjects: 3, pricingType: 'fixed_bundle', price: 8500, title: '3 Subjects Pack' }
              ]
            }))
          : null,
        installmentDetails: intakeForm.installmentPlan
          ? (targetIntake.installmentDetails || JSON.stringify({
              enabled: true,
              totalInstallments: 3,
              schedule: [
                { installmentNumber: 1, amount: 15000, dueDays: 0, label: '1st Installment (Upfront)' },
                { installmentNumber: 2, amount: 10000, dueDays: 30, label: '2nd Installment (+30d)' },
                { installmentNumber: 3, amount: 10000, dueDays: 30, label: '3rd Installment (+60d)' }
              ]
            }))
          : null,
      };
      const res = await api.put(`/admin/intakes/${targetIntake.id}`, payload);
      if (res.data && res.data.success) {
        toast.success('Intake updated successfully!');
        setEditIntakeModalOpen(false);
        fetchProgrammeData();
      }
    } catch (err) {
      toast.error('Failed to update intake');
    }
  };

  const handleDeleteIntake = async () => {
    if (!targetIntake) return;
    try {
      const res = await api.delete(`/admin/intakes/${targetIntake.id}`);
      if (res.data && res.data.success) {
        toast.success('Intake deleted successfully!');
        setDeleteIntakeModalOpen(false);
        fetchProgrammeData();
      }
    } catch (err) {
      toast.error('Failed to delete intake');
    }
  };

  // Helper to render logo (Image URL vs Emoji)
  const renderLogo = (logoVal, fallback = '🎓') => {
    if (!logoVal) return <span>{fallback}</span>;
    if (logoVal.startsWith('/') || logoVal.startsWith('http')) {
      return (
        <img
          src={logoVal}
          alt="Logo"
          className="w-full h-full object-cover rounded-xl"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      );
    }
    return <span>{logoVal}</span>;
  };

  if (loading) {
    return (
      <div className="p-12 text-center text-[var(--mu)] text-sm flex items-center justify-center gap-3">
        <div className="w-5 h-5 rounded-full border-2 border-[#17B8AE] border-t-transparent animate-spin" />
        <span>Loading Programme hierarchy…</span>
      </div>
    );
  }

  if (!programme) {
    return (
      <div className="p-12 text-center text-[var(--mu)] text-sm flex flex-col items-center gap-4">
        <span>Programme not found or has been deleted.</span>
        <button
          onClick={() => navigate('/admin/academic')}
          className="px-4 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold cursor-pointer"
        >
          ← Return to Courses &amp; Intakes
        </button>
      </div>
    );
  }

  const isMaths = programme.stream === 'maths' || programme.name?.toLowerCase().includes('math');
  const isBio = programme.stream === 'bio' || programme.name?.toLowerCase().includes('bio');

  const directIntakes = intakes.filter((itk) => !itk.yearId && !itk.isCommon);

  return (
    <div className="flex flex-col gap-6 p-1">
      {/* 1. TOP BREADCRUMB & BACK BUTTON */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/academic')}
            className="p-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition cursor-pointer flex items-center gap-1.5 text-xs font-bold shadow-sm"
          >
            <ArrowLeft size={15} />
            <span>Courses &amp; Intakes</span>
          </button>
          <span className="text-xs text-[var(--mu)] font-bold">/</span>
          <span className="text-xs font-bold text-[var(--tx)] truncate max-w-xs sm:max-w-md">
            {programme.name}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setYearForm({
                title: '',
                duration: '1 Year',
                logo: '📐',
                note: '',
              });
              setYearModalOpen(true);
            }}
            className="px-4 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] hover:border-[#17B8AE] text-[var(--tx)] text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
          >
            <Calendar size={14} className="text-[#17B8AE]" />
            <span>+ Add Academic Year</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateIntake('')}
            className="px-4 py-2 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold hover:brightness-110 flex items-center gap-1.5 transition cursor-pointer shadow-sm"
          >
            <Plus size={15} />
            <span>+ Create Intake</span>
          </button>
        </div>
      </div>

      {/* 2. PROGRAMME HEADER BANNER (CRISP CONTRAST IN LIGHT & DARK MODES) */}
      <div className={`bento-programme-banner ${isMaths ? 'maths' : isBio ? 'bio' : 'general'}`}>
        {/* Subtle AI Artwork in background */}
        <div
          className="absolute right-0 top-0 bottom-0 w-3/5 bg-cover bg-no-repeat opacity-40 pointer-events-none"
          style={{
            backgroundImage: `url('${
              isMaths
                ? '/erp/courses/maths-engineering-bg.png'
                : isBio
                ? '/erp/courses/bio-medical-bg.png'
                : ''
            }')`,
            backgroundPosition: 'right center',
          }}
        />

        <div className="relative z-10 flex items-start justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-black/40 border border-white/20 flex items-center justify-center text-3xl shadow-inner shrink-0 overflow-hidden">
              {renderLogo(programme.logo, isMaths ? '📐' : isBio ? '🩺' : '🎓')}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                {(programme.id === 38 || programme.id === 39) && (
                  <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 tracking-wider">
                    ★ Permanent Core Programme
                  </span>
                )}
                <span
                  className={`text-[10.5px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                    isMaths
                      ? 'banner-badge-maths'
                      : isBio
                      ? 'banner-badge-bio'
                      : 'bg-white/10 border border-white/20 text-purple-200'
                  } tracking-wider`}
                >
                  {isMaths
                    ? 'Physical Science · Engineering'
                    : isBio
                    ? 'Biological Science · Medical'
                    : 'General'}
                </span>
                {programme.code && (
                  <span className="text-xs font-mono banner-meta">[{programme.code}]</span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-black banner-title tracking-tight">
                {programme.name}
              </h1>
              <div className="flex items-center gap-2 text-xs banner-meta mt-1">
                <User size={13} />
                <span>{programme.lecturerName || 'Assigned Department Head'}</span>
                <span>•</span>
                <span className="text-emerald-300 font-extrabold">
                  Rs. {programme.price ? Number(programme.price).toLocaleString() : '0.00'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1.5 rounded-xl banner-pill text-xs font-bold">
              {years.length} {years.length === 1 ? 'Year' : 'Years'}
            </span>
            <span className="px-3 py-1.5 rounded-xl banner-pill text-xs font-bold">
              {intakes.length} {intakes.length === 1 ? 'Intake' : 'Intakes'}
            </span>
          </div>
        </div>

        {programme.description && (
          <p className="relative z-10 text-xs banner-desc max-w-3xl leading-relaxed">
            {programme.description}
          </p>
        )}
      </div>

      {/* 3. ARCHITECTURE TIMETABLE & RECORDING NOTE */}
      <div className="p-4 rounded-2xl bg-cyan-500/10 dark:bg-cyan-950/40 border border-cyan-500/30 text-xs flex items-start gap-3 shadow-sm">
        <Info size={18} className="text-cyan-600 dark:text-cyan-400 shrink-0 mt-0.5" />
        <div className="flex flex-col gap-1 leading-relaxed">
          <strong className="text-cyan-700 dark:text-cyan-300 font-extrabold uppercase tracking-wider text-[11px]">
            Architecture &amp; Video Replay Scheduling Note
          </strong>
          <span className="text-[var(--tx)] font-medium">
            Academic Year duration (1 Year vs 2 Years) establishes the batch progression timetable
            matrix and dynamically governs student video recording access validity and timetable
            schedules.
          </span>
        </div>
      </div>

      {/* 4. ACADEMIC YEARS & INTAKES TREE */}
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[var(--tx)] flex items-center gap-2">
            <Calendar size={18} className="text-[#17B8AE]" />
            <span>Academic Years &amp; Batches ({years.length})</span>
          </h2>
          <button
            type="button"
            onClick={() => {
              setYearForm({
                title: '',
                duration: '1 Year',
                logo: '📐',
                note: '',
              });
              setYearModalOpen(true);
            }}
            className="text-xs font-bold text-[#17B8AE] hover:underline flex items-center gap-1 cursor-pointer"
          >
            + Add Another Year
          </button>
        </div>

        {years.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[var(--tile)] border border-[var(--line)] text-center text-xs text-[var(--mu)] flex flex-col items-center gap-3">
            <span>No Academic Years defined yet for this programme.</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setYearModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] font-bold cursor-pointer"
              >
                + Define Academic Year (1 / 2 Years)
              </button>
              <button
                type="button"
                onClick={() => openCreateIntake('')}
                className="px-4 py-2 rounded-xl bg-[var(--tile2)] text-[var(--tx)] border border-[var(--line)] font-bold cursor-pointer"
              >
                + Or Create Direct Intake
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-6">
            {years.map((yr) => {
              const yearIntakes = intakes.filter((itk) => itk.yearId === yr.id || Boolean(itk.isCommon));
              return (
                <div
                  key={yr.id}
                  className="rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm overflow-hidden"
                >
                  {/* Year Header */}
                  <div className="p-5 border-b border-[var(--line)] bg-[var(--tile2)]/50 flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex items-center justify-center text-xl shrink-0 overflow-hidden">
                        {renderLogo(yr.logo, '📅')}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-extrabold text-[var(--tx)]">{yr.title}</h3>
                          <span className="px-2.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/30">
                            {yr.duration || '1 Year'}
                          </span>
                        </div>
                        {yr.note && (
                          <p className="text-xs text-[var(--mu)] mt-0.5 max-w-xl">{yr.note}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openCreateIntake(yr.id)}
                        className="px-3 py-1.5 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 flex items-center gap-1 cursor-pointer transition shadow-sm"
                      >
                        <Plus size={14} />
                        <span>Add Intake</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditYear(yr)}
                        className="p-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-[var(--mu)] hover:text-[var(--tx)] transition cursor-pointer"
                        title="Edit Year"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTargetYear(yr);
                          setDeleteYearModalOpen(true);
                        }}
                        className="p-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                        title="Delete Year"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Year's Intakes Grid */}
                  <div className="p-5">
                    {yearIntakes.length === 0 ? (
                      <div className="p-6 text-center text-xs text-[var(--mu)] flex flex-col items-center gap-2">
                        <span>No intakes in this year yet.</span>
                        <button
                          type="button"
                          onClick={() => openCreateIntake(yr.id)}
                          className="text-xs font-bold text-[#17B8AE] hover:underline cursor-pointer"
                        >
                          + Create First Intake for {yr.title}
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {yearIntakes.map((itk) => (
                          <IntakeCard
                            key={itk.id}
                            intake={itk}
                            onNavigate={() =>
                              navigate(
                                `/admin/academic/programme/${id}/intake/${itk.id}`
                              )
                            }
                            onEdit={() => openEditIntake(itk)}
                            onDelete={() => {
                              setTargetIntake(itk);
                              setDeleteIntakeModalOpen(true);
                            }}
                            renderLogo={renderLogo}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. DIRECT INTAKES (WITHOUT YEARS) */}
        {directIntakes.length > 0 && (
          <div className="rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm overflow-hidden mt-2">
            <div className="p-5 border-b border-[var(--line)] bg-[var(--tile2)]/50 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h3 className="text-base font-extrabold text-[var(--tx)]">Direct Intakes (No Year Attached)</h3>
                <p className="text-xs text-[var(--mu)] mt-0.5">
                  Standalone batches operating independently of academic year progression.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateIntake('')}
                className="px-3 py-1.5 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold hover:brightness-110 flex items-center gap-1 cursor-pointer transition shadow-sm"
              >
                <Plus size={14} />
                <span>+ Create Direct Intake</span>
              </button>
            </div>

            <div className="p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {directIntakes.map((itk) => (
                  <IntakeCard
                    key={itk.id}
                    intake={itk}
                    onNavigate={() =>
                      navigate(
                        `/admin/academic/programme/${id}/intake/${itk.id}`
                      )
                    }
                    onEdit={() => openEditIntake(itk)}
                    onDelete={() => {
                      setTargetIntake(itk);
                      setDeleteIntakeModalOpen(true);
                    }}
                    renderLogo={renderLogo}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CREATE YEAR MODAL */}
      {yearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#17B8AE]/20 text-[#17B8AE]">
                  <Calendar size={18} />
                </span>
                <h3 className="text-base font-bold">Add Academic Year</h3>
              </div>
              <button
                type="button"
                onClick={() => setYearModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateYear} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Year Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2026 A/L 1st Year (Theory & Mechanics)"
                  value={yearForm.title}
                  onChange={(e) => setYearForm({ ...yearForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Duration Matrix *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {['1 Year', '2 Years'].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setYearForm({ ...yearForm, duration: dur })}
                      className={`p-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition ${
                        yearForm.duration === dur
                          ? 'border-[#17B8AE] bg-[#17B8AE]/15 text-[#17B8AE]'
                          : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)]'
                      }`}
                    >
                      <Clock size={14} />
                      <span>{dur}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Logo / Upload */}
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Year Icon / Logo (Optional)
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-xl shrink-0 overflow-hidden">
                    {renderLogo(yearForm.logo, '📅')}
                  </div>
                  <label className="px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] flex items-center gap-1.5 cursor-pointer">
                    <Upload size={13} />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e, (url) => setYearForm({ ...yearForm, logo: url }))
                      }
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Or emoji (e.g. 📐)"
                    value={yearForm.logo}
                    onChange={(e) => setYearForm({ ...yearForm, logo: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Scheduling &amp; Video Replay Note
                </label>
                <textarea
                  rows={2}
                  placeholder="Notes for timetable coordinators & recording replay validity..."
                  value={yearForm.note}
                  onChange={(e) => setYearForm({ ...yearForm, note: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setYearModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  Create Academic Year
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT YEAR MODAL */}
      {editYearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#17B8AE]/20 text-[#17B8AE]">
                  <Edit2 size={18} />
                </span>
                <h3 className="text-base font-bold">Edit Academic Year</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditYearModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditYear} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Year Title *
                </label>
                <input
                  type="text"
                  required
                  value={yearForm.title}
                  onChange={(e) => setYearForm({ ...yearForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Duration Matrix *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {['1 Year', '2 Years'].map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setYearForm({ ...yearForm, duration: dur })}
                      className={`p-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition ${
                        yearForm.duration === dur
                          ? 'border-[#17B8AE] bg-[#17B8AE]/15 text-[#17B8AE]'
                          : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)]'
                      }`}
                    >
                      <Clock size={14} />
                      <span>{dur}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Year Icon / Logo
                </label>
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-10 h-10 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-xl shrink-0 overflow-hidden">
                    {renderLogo(yearForm.logo, '📅')}
                  </div>
                  <label className="px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] flex items-center gap-1.5 cursor-pointer">
                    <Upload size={13} />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        handleImageUpload(e, (url) => setYearForm({ ...yearForm, logo: url }))
                      }
                    />
                  </label>
                  <input
                    type="text"
                    value={yearForm.logo}
                    onChange={(e) => setYearForm({ ...yearForm, logo: e.target.value })}
                    className="flex-1 px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Scheduling &amp; Video Replay Note
                </label>
                <textarea
                  rows={2}
                  value={yearForm.note}
                  onChange={(e) => setYearForm({ ...yearForm, note: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setEditYearModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE YEAR MODAL */}
      {deleteYearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-bold">Delete Academic Year?</h3>
            <p className="text-xs text-[var(--mu)] mt-1 mb-5">
              Are you sure you want to delete &quot;{targetYear?.title}&quot;? Intakes inside will be
              detached into direct intakes.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteYearModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--tile2)] text-[var(--tx)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteYear}
                className="px-5 py-2 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-600 cursor-pointer shadow-md"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE INTAKE MODAL */}
      {intakeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-3xl rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#F26A21]/20 text-[#F26A21]">
                  <Layers size={18} />
                </span>
                <div>
                  <h3 className="text-base font-bold">Create New Intake</h3>
                  <p className="text-[11px] text-[var(--mu)]">Configure intake parameters, academic years, and fee structures</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIntakeModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)] transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateIntake} className="flex flex-col gap-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5">
                {/* LEFT COLUMN: Basic Info & Years */}
                <div className="flex flex-col gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Intake Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 2026 February Theory Batch A"
                      value={intakeForm.name}
                      onChange={(e) => setIntakeForm({ ...intakeForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Academic Year
                      </label>
                      <select
                        value={intakeForm.isCommon ? 'common' : intakeForm.yearId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setIntakeForm({
                            ...intakeForm,
                            yearId: val,
                            isCommon: val === 'common',
                          });
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                      >
                        <option value="common">🌟 Common to Both Years</option>
                        <option value="">Direct Intake (No Year)</option>
                        {years.map((y) => (
                          <option key={y.id} value={y.id}>
                            {y.title} ({y.duration})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Status
                      </label>
                      <select
                        value={intakeForm.status}
                        onChange={(e) => setIntakeForm({ ...intakeForm, status: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                      >
                        <option value="active">Active Intake</option>
                        <option value="upcoming">Upcoming</option>
                        <option value="closed">Closed / Archived</option>
                      </select>
                    </div>
                  </div>

                  {(intakeForm.yearId === 'common' || intakeForm.isCommon) && (
                    <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-400 text-[11px] leading-snug flex items-start gap-1.5 animate-fade-in">
                      <Sparkles size={13} className="shrink-0 mt-0.5 text-purple-400" />
                      <span>
                        <strong>Common to Both Academic Years:</strong> This intake will automatically appear under 2027 A/L, 2028 A/L and all academic years. Students from any year can join and receive classes.
                      </span>
                    </div>
                  )}

                  {/* Logo / Image Upload */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Intake Logo / Badge
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-xl shrink-0 overflow-hidden">
                        {renderLogo(intakeForm.logo, '🎓')}
                      </div>
                      <label className="px-3 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] flex items-center gap-1.5 cursor-pointer transition">
                        <Upload size={13} />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(e, (url) => setIntakeForm({ ...intakeForm, logo: url }))
                          }
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Emoji e.g. 🎓"
                        value={intakeForm.logo}
                        onChange={(e) => setIntakeForm({ ...intakeForm, logo: e.target.value })}
                        className="flex-1 px-3 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                      />
                    </div>
                  </div>

                  {/* Payment Plan Matrix */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1.5">
                      Payment Plan Allowed *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'both', label: 'Both Plans', desc: 'Monthly & Full' },
                        { id: 'monthly', label: 'Monthly Only', desc: 'Per month fee' },
                        { id: 'full', label: 'Full Payment Only', desc: 'One-time fee' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setIntakeForm({ ...intakeForm, paymentPlan: p.id })}
                          className={`p-2 rounded-xl border text-center cursor-pointer transition ${
                            intakeForm.paymentPlan === p.id
                              ? 'border-[#17B8AE] bg-[#17B8AE]/15 text-[#17B8AE]'
                              : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)]'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold">{p.label}</div>
                          <div className="text-[9.5px] opacity-75 mt-0.5">{p.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Delivery & Special Offers */}
                <div className="flex flex-col gap-3.5">
                  {/* Class Delivery Type */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1.5">
                      Class Delivery Type *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'both', label: 'Theory & Paper', desc: 'Both streams' },
                        { id: 'theory_only', label: 'Theory Only', desc: 'Theory only' },
                        { id: 'paper_only', label: 'Paper Only', desc: 'Paper exams' },
                      ].map((ct) => (
                        <button
                          key={ct.id}
                          type="button"
                          onClick={() => setIntakeForm({ ...intakeForm, classType: ct.id })}
                          className={`p-2 rounded-xl border text-center cursor-pointer transition ${
                            intakeForm.classType === ct.id
                              ? 'border-[#F26A21] bg-[#F26A21]/15 text-[#F26A21]'
                              : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)]'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold">{ct.label}</div>
                          <div className="text-[9.5px] opacity-75 mt-0.5">{ct.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bundle Offer Option */}
                  <div className="p-3.5 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Gift size={16} className="text-[#F26A21]" />
                        <div>
                          <span className="text-xs font-bold text-[var(--tx)] block">Bundle Offer Configuration</span>
                          <span className="text-[11px] text-[var(--mu)]">Enable multi-subject checkout bundle discounts</span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={intakeForm.bundleOffer}
                          onChange={(e) =>
                            setIntakeForm({ ...intakeForm, bundleOffer: e.target.checked })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#F26A21]" />
                      </label>
                    </div>

                    {intakeForm.bundleOffer && (
                      <div className="flex items-center gap-2 mt-1 pt-2 border-t border-[var(--line)] text-amber-500 dark:text-amber-400 text-[11px] font-semibold">
                        <Sparkles size={13} className="shrink-0" />
                        <span>Bundle offer enabled. Detailed discount tiers &amp; subject exclusions will appear inside the intake.</span>
                      </div>
                    )}
                  </div>

                  {/* Installment Plan Option */}
                  <div className="p-3.5 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CreditCard size={16} className="text-cyan-400" />
                        <div>
                          <span className="text-xs font-bold text-[var(--tx)] block">Installment Plan Configuration</span>
                          <span className="text-[11px] text-[var(--mu)]">Allow paying the full course fee in structured installments</span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={intakeForm.installmentPlan}
                          onChange={(e) =>
                            setIntakeForm({ ...intakeForm, installmentPlan: e.target.checked })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500" />
                      </label>
                    </div>

                    {intakeForm.installmentPlan && (
                      <div className="flex items-center gap-2 mt-1 pt-2 border-t border-[var(--line)] text-cyan-600 dark:text-cyan-400 text-[11px] font-semibold">
                        <Sparkles size={13} className="shrink-0" />
                        <span>Installment plan enabled. Number of splits, amounts, and due intervals will appear inside the intake.</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ACTIONS FOOTER */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setIntakeModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md transition"
                >
                  Create Intake
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT INTAKE MODAL */}
      {editIntakeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-3xl rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#17B8AE]/20 text-[#17B8AE]">
                  <Edit2 size={18} />
                </span>
                <div>
                  <h3 className="text-base font-bold">Edit Intake</h3>
                  <p className="text-[11px] text-[var(--mu)]">Modify intake parameters, academic years, and fee structures</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditIntakeModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)] transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditIntake} className="flex flex-col gap-4 mt-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4.5">
                {/* LEFT COLUMN: Basic Info & Years */}
                <div className="flex flex-col gap-3.5">
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Intake Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={intakeForm.name}
                      onChange={(e) => setIntakeForm({ ...intakeForm, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Academic Year
                      </label>
                      <select
                        value={intakeForm.isCommon ? 'common' : intakeForm.yearId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setIntakeForm({
                            ...intakeForm,
                            yearId: val,
                            isCommon: val === 'common',
                          });
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                      >
                        <option value="common">🌟 Common to Both Years</option>
                        <option value="">Direct Intake (No Year)</option>
                        {years.map((y) => (
                          <option key={y.id} value={y.id}>
                            {y.title} ({y.duration})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Status
                      </label>
                      <select
                        value={intakeForm.status}
                        onChange={(e) => setIntakeForm({ ...intakeForm, status: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                      >
                        <option value="active">Active Intake</option>
                        <option value="upcoming">Upcoming</option>
                        <option value="closed">Closed / Archived</option>
                      </select>
                    </div>
                  </div>

                  {(intakeForm.yearId === 'common' || intakeForm.isCommon) && (
                    <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-400 text-[11px] leading-snug flex items-start gap-1.5 animate-fade-in">
                      <Sparkles size={13} className="shrink-0 mt-0.5 text-purple-400" />
                      <span>
                        <strong>Common to Both Academic Years:</strong> This intake will automatically appear under 2027 A/L, 2028 A/L and all academic years. Students from any year can join and receive classes.
                      </span>
                    </div>
                  )}

                  {/* Logo / Image Upload */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Intake Logo / Badge
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-xl shrink-0 overflow-hidden">
                        {renderLogo(intakeForm.logo, '🎓')}
                      </div>
                      <label className="px-3 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] flex items-center gap-1.5 cursor-pointer transition">
                        <Upload size={13} />
                        <span>Upload</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            handleImageUpload(e, (url) => setIntakeForm({ ...intakeForm, logo: url }))
                          }
                        />
                      </label>
                      <input
                        type="text"
                        value={intakeForm.logo}
                        onChange={(e) => setIntakeForm({ ...intakeForm, logo: e.target.value })}
                        className="flex-1 px-3 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                      />
                    </div>
                  </div>

                  {/* Payment Plan Matrix */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1.5">
                      Payment Plan Allowed *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'both', label: 'Both Plans', desc: 'Monthly & Full' },
                        { id: 'monthly', label: 'Monthly Only', desc: 'Per month fee' },
                        { id: 'full', label: 'Full Payment Only', desc: 'One-time fee' },
                      ].map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setIntakeForm({ ...intakeForm, paymentPlan: p.id })}
                          className={`p-2 rounded-xl border text-center cursor-pointer transition ${
                            intakeForm.paymentPlan === p.id
                              ? 'border-[#17B8AE] bg-[#17B8AE]/15 text-[#17B8AE]'
                              : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)]'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold">{p.label}</div>
                          <div className="text-[9.5px] opacity-75 mt-0.5">{p.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* RIGHT COLUMN: Delivery & Special Offers */}
                <div className="flex flex-col gap-3.5">
                  {/* Class Delivery Type */}
                  <div>
                    <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1.5">
                      Class Delivery Type *
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: 'both', label: 'Theory & Paper', desc: 'Both streams' },
                        { id: 'theory_only', label: 'Theory Only', desc: 'Theory only' },
                        { id: 'paper_only', label: 'Paper Only', desc: 'Paper exams' },
                      ].map((ct) => (
                        <button
                          key={ct.id}
                          type="button"
                          onClick={() => setIntakeForm({ ...intakeForm, classType: ct.id })}
                          className={`p-2 rounded-xl border text-center cursor-pointer transition ${
                            intakeForm.classType === ct.id
                              ? 'border-[#F26A21] bg-[#F26A21]/15 text-[#F26A21]'
                              : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)]'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold">{ct.label}</div>
                          <div className="text-[9.5px] opacity-75 mt-0.5">{ct.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bundle Offer Option */}
                  <div className="p-3.5 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Gift size={16} className="text-[#F26A21]" />
                        <div>
                          <span className="text-xs font-bold text-[var(--tx)] block">Bundle Offer Configuration</span>
                          <span className="text-[11px] text-[var(--mu)]">Enable multi-subject checkout bundle discounts</span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={intakeForm.bundleOffer}
                          onChange={(e) =>
                            setIntakeForm({ ...intakeForm, bundleOffer: e.target.checked })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#F26A21]" />
                      </label>
                    </div>

                    {intakeForm.bundleOffer && (
                      <div className="flex items-center gap-2 mt-1 pt-2 border-t border-[var(--line)] text-amber-500 dark:text-amber-400 text-[11px] font-semibold">
                        <Sparkles size={13} className="shrink-0" />
                        <span>Bundle offer enabled. Detailed discount tiers &amp; subject exclusions will appear inside the intake.</span>
                      </div>
                    )}
                  </div>

                  {/* Installment Plan Option */}
                  <div className="p-3.5 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <CreditCard size={16} className="text-cyan-400" />
                        <div>
                          <span className="text-xs font-bold text-[var(--tx)] block">Installment Plan Configuration</span>
                          <span className="text-[11px] text-[var(--mu)]">Allow paying the full course fee in structured installments</span>
                        </div>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={intakeForm.installmentPlan}
                          onChange={(e) =>
                            setIntakeForm({ ...intakeForm, installmentPlan: e.target.checked })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500" />
                      </label>
                    </div>

                    {intakeForm.installmentPlan && (
                      <div className="flex items-center gap-2 mt-1 pt-2 border-t border-[var(--line)] text-cyan-600 dark:text-cyan-400 text-[11px] font-semibold">
                        <Sparkles size={13} className="shrink-0" />
                        <span>Installment plan enabled. Number of splits, amounts, and due intervals will appear inside the intake.</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* ACTIONS FOOTER */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setEditIntakeModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md transition"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE INTAKE MODAL */}
      {deleteIntakeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-bold">Delete Intake?</h3>
            <p className="text-xs text-[var(--mu)] mt-1 mb-5">
              Are you sure you want to delete &quot;{targetIntake?.name}&quot;? All associated subjects will also be deleted.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteIntakeModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--tile2)] text-[var(--tx)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteIntake}
                className="px-5 py-2 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-600 cursor-pointer shadow-md"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Subcomponent: Intake Card
function IntakeCard({ intake, onNavigate, onEdit, onDelete, renderLogo }) {
  const planLabel =
    intake.paymentPlan === 'monthly'
      ? 'Monthly Only'
      : intake.paymentPlan === 'full'
      ? 'Full Payment Only'
      : 'Both Monthly & Full';

  return (
    <div
      onClick={onNavigate}
      className="p-5 rounded-2xl bg-[var(--tile)] border border-[var(--line)] hover:border-[#17B8AE]/60 transition flex flex-col justify-between gap-4 cursor-pointer group shadow-sm"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-lg shrink-0 overflow-hidden">
              {renderLogo(intake.logo, '🎓')}
            </div>
            <span
              className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${
                intake.status === 'active'
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}
            >
              {intake.status}
            </span>
          </div>

          <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-lg bg-[var(--tile2)] text-[var(--mu)] border border-[var(--line)]">
            {planLabel}
          </span>
        </div>

        <h4 className="text-sm font-bold text-[var(--tx)] group-hover:text-[#17B8AE] transition leading-snug">
          {intake.name}
        </h4>

        {/* Badges for classType, bundle, installments, common */}
        <div className="flex items-center gap-1.5 flex-wrap mt-2">
          {Boolean(intake.isCommon) && (
            <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center gap-1">
              <Sparkles size={11} className="text-purple-400" />
              <span>Common (Both Years)</span>
            </span>
          )}
          <span
            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border ${
              intake.classType === 'theory_only'
                ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
                : intake.classType === 'paper_only'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-purple-500/15 text-purple-400 border-purple-500/30'
            }`}
          >
            {intake.classType === 'theory_only'
              ? '📖 Theory Only'
              : intake.classType === 'paper_only'
              ? '📝 Paper Class Only'
              : '⚡ Theory & Paper'}
          </span>
          {intake.bundleOffer ? (
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-[#F26A21]/15 text-[#F26A21] border border-[#F26A21]/30 flex items-center gap-1">
              <Gift size={11} />
              <span>Bundle Offer Active</span>
            </span>
          ) : null}
          {intake.installmentPlan ? (
            <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-400 border border-cyan-500/30 flex items-center gap-1">
              <CreditCard size={11} />
              <span>Installments Enabled</span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t border-[var(--line)] text-xs">
        <span className="font-extrabold text-[#17B8AE] group-hover:underline flex items-center gap-1">
          <span>Manage Subjects</span>
          <ChevronRight size={13} />
        </span>

        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={onEdit}
            className="p-1.5 rounded-lg bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)] hover:bg-[var(--line)] transition cursor-pointer"
            title="Edit Intake"
          >
            <Edit2 size={12} />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-1.5 rounded-lg bg-[var(--tile2)] text-red-400 hover:bg-red-500/15 transition cursor-pointer"
            title="Delete Intake"
          >
            <Trash2 size={12} />
          </button>
        </div>
      </div>
    </div>
  );
}
