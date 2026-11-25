import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  GraduationCap,
  Calendar,
  Layers,
  Plus,
  Edit2,
  Trash2,
  X,
  CheckCircle2,
  AlertTriangle,
  Upload,
  User,
  CreditCard,
  Gift,
  BookOpen,
  Users,
  Award,
  Sparkles,
  ChevronRight,
  HelpCircle,
  Clock,
  Briefcase,
  FileText,
  Settings,
  Sliders,
  DollarSign,
  Percent,
  CheckSquare,
  Square,
  ArrowRight,
  CalendarDays,
  ShieldCheck,
  FolderOpen,
  Package,
  Coins,
  Check,
  Filter,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function BentoIntakeDetail() {
  const { id: programmeId, intakeId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [intake, setIntake] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [lecturers, setLecturers] = useState([]);
  const [activeStreamTab, setActiveStreamTab] = useState('theory'); // 'theory' | 'paper'

  // Modals for Subject
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editSubjectModalOpen, setEditSubjectModalOpen] = useState(false);
  const [deleteSubjectModalOpen, setDeleteSubjectModalOpen] = useState(false);
  const [targetSubject, setTargetSubject] = useState(null);

  // Modals for Lecturer
  const [lecturerModalOpen, setLecturerModalOpen] = useState(false);
  const [editLecturerModalOpen, setEditLecturerModalOpen] = useState(false);
  const [deleteLecturerModalOpen, setDeleteLecturerModalOpen] = useState(false);
  const [targetLecturer, setTargetLecturer] = useState(null);

  // Modals for Bundle Offer & Installments
  const [bundleModalOpen, setBundleModalOpen] = useState(false);
  const [installmentModalOpen, setInstallmentModalOpen] = useState(false);

  // Modals & State for Payment Groups
  const [paymentGroups, setPaymentGroups] = useState([]);
  const [paymentGroupModalOpen, setPaymentGroupModalOpen] = useState(false);
  const [editingPaymentGroup, setEditingPaymentGroup] = useState(null);
  const [paymentGroupForm, setPaymentGroupForm] = useState({ title: '', type: 'monthly' });
  const [deletePaymentGroupModalOpen, setDeletePaymentGroupModalOpen] = useState(false);
  const [targetPaymentGroup, setTargetPaymentGroup] = useState(null);
  const [paymentGroupFilter, setPaymentGroupFilter] = useState('all'); // 'all' | 'monthly' | 'full'

  const [uploading, setUploading] = useState(false);

  // Subject Form
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    code: '',
    description: '',
    lecturerId: '',
    type: 'theory',
    paymentGroupConfig: {},
  });

  // Lecturer Form
  const [lecturerForm, setLecturerForm] = useState({
    name: '',
    title: '',
    photo: '',
    bio: '',
  });

  // Bundle Offer Config State
  const [bundleConfig, setBundleConfig] = useState({
    enabled: false,
    excludedSubjectIds: [],
    rules: [
      { id: 1, minSubjects: 2, pricingType: 'per_subject', price: 3500, title: '2 Subjects Combo' },
      { id: 2, minSubjects: 3, pricingType: 'fixed_bundle', price: 9000, title: '3 Subjects Pack' },
    ],
  });

  // Installment Schedule Config State
  const [installmentConfig, setInstallmentConfig] = useState({
    enabled: false,
    totalInstallments: 3,
    schedule: [
      { installmentNumber: 1, amount: 15000, dueDays: 0, label: '1st Installment (Upfront / Down Payment)' },
      { installmentNumber: 2, amount: 10000, dueDays: 30, label: '2nd Installment' },
      { installmentNumber: 3, amount: 10000, dueDays: 30, label: '3rd Installment' },
    ],
  });

  // Fetch Intake Details
  const fetchIntakeDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/admin/intakes/${intakeId}`);
      if (res.data && res.data.success) {
        const itk = res.data.intake;
        setIntake(itk);
        setSubjects(res.data.subjects || []);
        setLecturers(res.data.lecturers || []);
        setPaymentGroups(Array.isArray(itk.paymentGroups) ? itk.paymentGroups : []);
        if (itk.classType === 'paper_only') {
          setActiveStreamTab('paper');
        } else {
          setActiveStreamTab('theory');
        }

        // Initialize Bundle Config
        if (itk.bundleConfig && typeof itk.bundleConfig === 'object' && Array.isArray(itk.bundleConfig.rules)) {
          setBundleConfig({
            enabled: Boolean(itk.bundleOffer),
            excludedSubjectIds: Array.isArray(itk.bundleConfig.excludedSubjectIds) ? itk.bundleConfig.excludedSubjectIds : [],
            rules: itk.bundleConfig.rules,
          });
        } else {
          setBundleConfig({
            enabled: Boolean(itk.bundleOffer),
            excludedSubjectIds: [],
            rules: [
              { id: 1, minSubjects: 2, pricingType: 'per_subject', price: 3500, title: '2 Subjects Pack' },
              { id: 2, minSubjects: 3, pricingType: 'fixed_bundle', price: 9000, title: '3 Subjects Full Bundle' },
            ],
          });
        }

        // Initialize Installment Config
        if (itk.installmentConfig && typeof itk.installmentConfig === 'object' && Array.isArray(itk.installmentConfig.schedule)) {
          setInstallmentConfig({
            enabled: Boolean(itk.installmentPlan),
            totalInstallments: itk.installmentConfig.totalInstallments || itk.installmentConfig.schedule.length,
            schedule: itk.installmentConfig.schedule,
          });
        } else {
          setInstallmentConfig({
            enabled: Boolean(itk.installmentPlan),
            totalInstallments: 3,
            schedule: [
              { installmentNumber: 1, amount: 15000, dueDays: 0, label: '1st Installment (Upfront Registration)' },
              { installmentNumber: 2, amount: 10000, dueDays: 30, label: '2nd Installment' },
              { installmentNumber: 3, amount: 10000, dueDays: 30, label: '3rd Installment' },
            ],
          });
        }
      }
    } catch (err) {
      console.error('Failed to fetch intake details', err);
      toast.error('Failed to load intake details');
    } finally {
      setLoading(false);
    }
  };

  const fetchLecturers = async () => {
    try {
      const res = await api.get('/admin/academic/lecturers');
      if (res.data && res.data.success) {
        setLecturers(res.data.lecturers || []);
      }
    } catch (err) {
      console.error('Failed to load lecturers', err);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await api.get(`/admin/intakes/${intakeId}/subjects`);
      if (res.data && res.data.success) {
        setSubjects(res.data.subjects || []);
      }
    } catch (err) {
      console.error('Failed to load subjects', err);
    }
  };

  useEffect(() => {
    fetchIntakeDetails();
  }, [intakeId]);

  // Image Upload Handler
  const handleFileUpload = async (e, callback) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    try {
      setUploading(true);
      toast.loading('Uploading lecturer photo...', { id: 'lecturer-photo' });
      const res = await api.post('/admin/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data && res.data.success) {
        callback(res.data.url);
        toast.success('Photo uploaded successfully!', { id: 'lecturer-photo' });
      }
    } catch (err) {
      console.error('Image upload failed', err);
      toast.error('Failed to upload photo', { id: 'lecturer-photo' });
    } finally {
      setUploading(false);
    }
  };

  // --- PAYMENT GROUPS ACTIONS ---
  const handleSavePaymentGroups = async (updatedGroups) => {
    try {
      const res = await api.put(`/admin/intakes/${intakeId}`, {
        ...intake,
        paymentGroups: updatedGroups,
      });
      if (res.data && res.data.success) {
        setPaymentGroups(updatedGroups);
        setIntake((prev) => ({ ...prev, paymentGroups: updatedGroups }));
        return true;
      }
    } catch (err) {
      console.error('Failed to update payment groups', err);
      toast.error('Failed to update payment groups');
      return false;
    }
  };

  const openCreatePaymentGroup = () => {
    const defaultType = intake?.paymentPlan === 'full' ? 'full' : 'monthly';
    setPaymentGroupForm({ title: '', type: defaultType });
    setEditingPaymentGroup(null);
    setPaymentGroupModalOpen(true);
  };

  const openEditPaymentGroup = (pg) => {
    setEditingPaymentGroup(pg);
    setPaymentGroupForm({ title: pg.title || '', type: pg.type || 'monthly' });
    setPaymentGroupModalOpen(true);
  };

  const handleSavePaymentGroupSubmit = async (e) => {
    e.preventDefault();
    if (!paymentGroupForm.title.trim()) {
      toast.error('Payment group title is required');
      return;
    }

    let updatedGroups;
    if (editingPaymentGroup) {
      updatedGroups = paymentGroups.map((pg) =>
        pg.id === editingPaymentGroup.id
          ? { ...pg, title: paymentGroupForm.title.trim(), type: paymentGroupForm.type }
          : pg
      );
    } else {
      const newGroup = {
        id: `pg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        title: paymentGroupForm.title.trim(),
        type: paymentGroupForm.type,
      };
      updatedGroups = [...paymentGroups, newGroup];
    }

    const success = await handleSavePaymentGroups(updatedGroups);
    if (success) {
      toast.success(editingPaymentGroup ? 'Payment group updated successfully!' : 'Payment group added successfully!');
      setPaymentGroupModalOpen(false);
      setEditingPaymentGroup(null);
    }
  };

  const handleDeletePaymentGroup = async () => {
    if (!targetPaymentGroup) return;
    const updatedGroups = paymentGroups.filter((pg) => pg.id !== targetPaymentGroup.id);
    const success = await handleSavePaymentGroups(updatedGroups);
    if (success) {
      toast.success('Payment group removed successfully!');
      setDeletePaymentGroupModalOpen(false);
      setTargetPaymentGroup(null);
    }
  };

  const handleAutoGenerate12Months = async () => {
    const currentYear = intake?.name?.match(/\b(202\d)\b/)?.[1] || new Date().getFullYear();
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    const generated = months.map((m, idx) => ({
      id: `pg_month_${idx + 1}_${Date.now()}`,
      title: `${m} ${currentYear} Monthly`,
      type: 'monthly',
    }));
    const updated = [...paymentGroups, ...generated];
    const success = await handleSavePaymentGroups(updated);
    if (success) {
      toast.success('Generated 12 Monthly Batches successfully!');
    }
  };

  // --- SUBJECT ACTIONS ---
  const openCreateSubject = () => {
    const initialPgConfig = {};
    paymentGroups.forEach((pg) => {
      initialPgConfig[pg.id] = { amount: '', sendTute: false };
    });
    setSubjectForm({
      name: '',
      code: '',
      description: '',
      lecturerId: lecturers.length > 0 ? String(lecturers[0].id) : '',
      type: intake?.classType === 'paper_only' ? 'paper' : (activeStreamTab || 'theory'),
      paymentGroupConfig: initialPgConfig,
    });
    setSubjectModalOpen(true);
  };

  const openEditSubject = (subj) => {
    setTargetSubject(subj);
    const currentPg = subj.paymentGroupConfig || {};
    const mergedPgConfig = {};
    paymentGroups.forEach((pg) => {
      mergedPgConfig[pg.id] = {
        amount: currentPg[pg.id]?.amount ?? '',
        sendTute: Boolean(currentPg[pg.id]?.sendTute),
      };
    });
    Object.keys(currentPg).forEach((k) => {
      if (!mergedPgConfig[k]) {
        mergedPgConfig[k] = currentPg[k];
      }
    });

    setSubjectForm({
      name: subj.name || '',
      code: subj.code || '',
      description: subj.description || '',
      lecturerId: subj.lecturerId ? String(subj.lecturerId) : '',
      type: subj.type || 'theory',
      paymentGroupConfig: mergedPgConfig,
    });
    setEditSubjectModalOpen(true);
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!subjectForm.name.trim()) {
      toast.error('Subject name is required');
      return;
    }
    try {
      const res = await api.post(`/admin/intakes/${intakeId}/subjects`, subjectForm);
      if (res.data && res.data.success) {
        toast.success('Subject created and allocated successfully!');
        setSubjectModalOpen(false);
        fetchSubjects();
      }
    } catch (err) {
      console.error('Create subject error', err);
      toast.error('Failed to create subject');
    }
  };

  const handleEditSubject = async (e) => {
    e.preventDefault();
    if (!targetSubject) return;
    try {
      const res = await api.put(`/admin/subjects/${targetSubject.id}`, subjectForm);
      if (res.data && res.data.success) {
        toast.success('Subject updated successfully!');
        setEditSubjectModalOpen(false);
        fetchSubjects();
      }
    } catch (err) {
      console.error('Update subject error', err);
      toast.error('Failed to update subject');
    }
  };

  const handleDeleteSubject = async () => {
    if (!targetSubject) return;
    try {
      const res = await api.delete(`/admin/subjects/${targetSubject.id}`);
      if (res.data && res.data.success) {
        toast.success('Subject deleted successfully');
        setDeleteSubjectModalOpen(false);
        setTargetSubject(null);
        fetchSubjects();
      }
    } catch (err) {
      console.error('Delete subject error', err);
      toast.error('Failed to delete subject');
    }
  };

  // --- LECTURER ACTIONS ---
  const openCreateLecturer = () => {
    setLecturerForm({
      name: '',
      title: '',
      photo: '',
      bio: '',
    });
    setLecturerModalOpen(true);
  };

  const openEditLecturer = (lect) => {
    setTargetLecturer(lect);
    setLecturerForm({
      name: lect.name || '',
      title: lect.title || '',
      photo: lect.photo || '',
      bio: lect.bio || '',
    });
    setEditLecturerModalOpen(true);
  };

  const handleCreateLecturer = async (e) => {
    e.preventDefault();
    if (!lecturerForm.name.trim()) {
      toast.error('Lecturer name is required');
      return;
    }
    try {
      const res = await api.post('/admin/academic/lecturers', lecturerForm);
      if (res.data && res.data.success) {
        toast.success('Lecturer added to faculty successfully!');
        setLecturerModalOpen(false);
        fetchLecturers();
      }
    } catch (err) {
      console.error('Create lecturer error', err);
      toast.error('Failed to add lecturer');
    }
  };

  const handleEditLecturer = async (e) => {
    e.preventDefault();
    if (!targetLecturer) return;
    try {
      const res = await api.put(`/admin/academic/lecturers/${targetLecturer.id}`, lecturerForm);
      if (res.data && res.data.success) {
        toast.success('Lecturer details updated!');
        setEditLecturerModalOpen(false);
        fetchLecturers();
        fetchSubjects();
      }
    } catch (err) {
      console.error('Update lecturer error', err);
      toast.error('Failed to update lecturer');
    }
  };

  const handleDeleteLecturer = async () => {
    if (!targetLecturer) return;
    try {
      const res = await api.delete(`/admin/academic/lecturers/${targetLecturer.id}`);
      if (res.data && res.data.success) {
        toast.success('Lecturer removed from faculty');
        setDeleteLecturerModalOpen(false);
        setTargetLecturer(null);
        fetchLecturers();
        fetchSubjects();
      }
    } catch (err) {
      console.error('Delete lecturer error', err);
      toast.error('Failed to delete lecturer');
    }
  };

  // --- SAVE BUNDLE OFFER CONFIGURATION ---
  const handleSaveBundleOffer = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/admin/intakes/${intakeId}`, {
        ...intake,
        bundleOffer: bundleConfig.enabled ? 1 : 0,
        bundleDetails: bundleConfig,
      });
      if (res.data && res.data.success) {
        toast.success('Bundle Offer rules saved successfully!');
        setBundleModalOpen(false);
        fetchIntakeDetails();
      }
    } catch (err) {
      console.error('Failed to save bundle offer', err);
      toast.error('Failed to save bundle offer');
    }
  };

  // --- SAVE INSTALLMENT PLAN CONFIGURATION ---
  const handleSaveInstallmentPlan = async (e) => {
    e.preventDefault();
    try {
      const res = await api.put(`/admin/intakes/${intakeId}`, {
        ...intake,
        installmentPlan: installmentConfig.enabled ? 1 : 0,
        installmentDetails: installmentConfig,
      });
      if (res.data && res.data.success) {
        toast.success('Installment plan schedule saved successfully!');
        setInstallmentModalOpen(false);
        fetchIntakeDetails();
      }
    } catch (err) {
      console.error('Failed to save installment schedule', err);
      toast.error('Failed to save installment schedule');
    }
  };

  // Dynamic Rule Handlers for Bundle
  const addBundleRule = () => {
    const nextCount = (bundleConfig.rules.length > 0 ? bundleConfig.rules[bundleConfig.rules.length - 1].minSubjects : 1) + 1;
    setBundleConfig((prev) => ({
      ...prev,
      rules: [
        ...prev.rules,
        {
          id: Date.now(),
          minSubjects: nextCount,
          pricingType: 'per_subject',
          price: 3000,
          title: `${nextCount} Subjects Special Rate`,
        },
      ],
    }));
  };

  const removeBundleRule = (index) => {
    setBundleConfig((prev) => ({
      ...prev,
      rules: prev.rules.filter((_, idx) => idx !== index),
    }));
  };

  const toggleSubjectExclusion = (subjectId) => {
    setBundleConfig((prev) => {
      const exists = prev.excludedSubjectIds.includes(subjectId);
      return {
        ...prev,
        excludedSubjectIds: exists
          ? prev.excludedSubjectIds.filter((id) => id !== subjectId)
          : [...prev.excludedSubjectIds, subjectId],
      };
    });
  };

  // Dynamic Schedule Handlers for Installments
  const handleInstallmentCountChange = (count) => {
    const num = Math.max(2, Math.min(6, parseInt(count) || 2));
    const currentSchedule = [...installmentConfig.schedule];
    const newSchedule = [];

    for (let i = 1; i <= num; i++) {
      const existing = currentSchedule[i - 1];
      newSchedule.push({
        installmentNumber: i,
        amount: existing ? existing.amount : (i === 1 ? 15000 : 10000),
        dueDays: i === 1 ? 0 : (existing && existing.dueDays ? existing.dueDays : 30),
        label: i === 1 ? '1st Installment (Upfront Registration)' : `${i}${i === 2 ? 'nd' : i === 3 ? 'rd' : 'th'} Installment`,
      });
    }

    setInstallmentConfig((prev) => ({
      ...prev,
      totalInstallments: num,
      schedule: newSchedule,
    }));
  };

  const updateScheduleRow = (idx, field, value) => {
    setInstallmentConfig((prev) => {
      const schedule = [...prev.schedule];
      schedule[idx] = {
        ...schedule[idx],
        [field]: field === 'amount' || field === 'dueDays' ? Number(value) : value,
      };
      return { ...prev, schedule };
    });
  };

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
      <div className="flex flex-col items-center justify-center p-20 text-[var(--mu)] gap-3">
        <div className="w-10 h-10 border-4 border-[#17B8AE] border-t-transparent rounded-full animate-spin"></div>
        <span className="text-sm font-semibold tracking-wide">Loading intake academic structure...</span>
      </div>
    );
  }

  if (!intake) {
    return (
      <div className="p-8 text-center flex flex-col items-center justify-center gap-4">
        <AlertTriangle size={36} className="text-amber-500" />
        <h2 className="text-lg font-bold text-[var(--tx)]">Intake Not Found</h2>
        <button
          type="button"
          onClick={() => navigate(`/admin/academic/programme/${programmeId}`)}
          className="px-4 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold cursor-pointer"
        >
          Return to Programme
        </button>
      </div>
    );
  }

  const isMaths =
    intake.programmeStream === 'maths' || intake.programmeName?.toLowerCase().includes('math');
  const isBio =
    intake.programmeStream === 'bio' || intake.programmeName?.toLowerCase().includes('bio');

  const theorySubjects = subjects.filter((s) => (s.type || 'theory') === 'theory');
  const paperSubjects = subjects.filter((s) => s.type === 'paper');

  const currentStream = intake.classType === 'paper_only'
    ? 'paper'
    : intake.classType === 'theory_only'
    ? 'theory'
    : activeStreamTab;

  const currentSubjects = currentStream === 'paper' ? paperSubjects : theorySubjects;

  const eligibleSubjects = currentSubjects.filter(
    (s) => !bundleConfig.excludedSubjectIds.includes(s.id)
  );
  const excludedSubjects = currentSubjects.filter((s) =>
    bundleConfig.excludedSubjectIds.includes(s.id)
  );

  const totalInstallmentSum = installmentConfig.schedule.reduce(
    (sum, row) => sum + (Number(row.amount) || 0),
    0
  );

  return (
    <div className="flex flex-col gap-6 p-1 max-w-[1400px] mx-auto animate-fade-in">
      {/* 1. BREADCRUMBS & TOP NAV */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-1 border-b border-[var(--line)]">
        <div className="flex items-center gap-2 text-xs text-[var(--mu)] flex-wrap">
          <Link
            to="/admin/academic"
            className="hover:text-[#17B8AE] transition flex items-center gap-1 font-semibold"
          >
            <GraduationCap size={14} />
            <span>Courses &amp; Intakes</span>
          </Link>
          <ChevronRight size={13} className="text-[var(--mu)]/50" />
          <Link
            to={`/admin/academic/programme/${programmeId}`}
            className="hover:text-[#17B8AE] transition font-semibold"
          >
            {intake.programmeName || `Programme #${programmeId}`}
          </Link>
          <ChevronRight size={13} className="text-[var(--mu)]/50" />
          <span className="text-[var(--tx)] font-bold">{intake.name}</span>
        </div>

        <button
          type="button"
          onClick={() => navigate(`/admin/academic/programme/${programmeId}`)}
          className="px-3.5 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] hover:border-[#17B8AE] transition flex items-center gap-1.5 cursor-pointer shadow-sm"
        >
          <ArrowLeft size={14} />
          <span>Back to Programme</span>
        </button>
      </div>

      {/* 2. INTAKE BENTO BANNER CARD (HIGH CONTRAST) */}
      <div
        className={`bento-programme-banner ${isMaths ? 'maths' : isBio ? 'bio' : 'general'}`}
      >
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

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-start md:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-black/40 border border-white/20 flex items-center justify-center text-3xl shadow-inner shrink-0 overflow-hidden">
              {renderLogo(intake.logo, '🚀')}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <span
                  className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                    isMaths
                      ? 'banner-badge-maths'
                      : isBio
                      ? 'banner-badge-bio'
                      : 'bg-white/10 border border-white/20 text-purple-200'
                  } tracking-wider`}
                >
                  {isMaths ? 'Physical Science · Engineering' : isBio ? 'Biological Science · Medical' : 'General'}
                </span>

                {intake.yearTitle ? (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 flex items-center gap-1">
                    <Calendar size={11} />
                    <span>{intake.yearTitle} ({intake.yearDuration})</span>
                  </span>
                ) : (
                  <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-500/20 text-slate-300 border border-slate-500/30">
                    Direct Intake (Standalone Batch)
                  </span>
                )}

                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    intake.status === 'active'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  }`}
                >
                  ● {intake.status ? intake.status.toUpperCase() : 'ACTIVE'}
                </span>

                <span
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                    intake.classType === 'theory_only'
                      ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                      : intake.classType === 'paper_only'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                  }`}
                >
                  {intake.classType === 'theory_only'
                    ? '📖 Theory Only'
                    : intake.classType === 'paper_only'
                    ? '📝 Paper Class Only'
                    : '⚡ Theory & Paper'}
                </span>
              </div>

              <h1 className="text-2xl font-black banner-title tracking-tight">{intake.name}</h1>
              <p className="text-xs banner-desc mt-0.5">
                Part of {intake.programmeName} · Configured Payment &amp; Lecturer Allocation Matrix
              </p>
            </div>
          </div>

          {/* Quick Action Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="px-3 py-2 rounded-2xl banner-pill text-center min-w-[110px]">
              <span className="text-[9px] uppercase font-bold text-slate-300 block">Class Category</span>
              <span className="text-xs font-black text-amber-300">
                {intake.classType === 'theory_only'
                  ? 'Theory Only'
                  : intake.classType === 'paper_only'
                  ? 'Paper Class'
                  : 'Theory & Paper'}
              </span>
            </div>

            <div className="px-3 py-2 rounded-2xl banner-pill text-center min-w-[110px]">
              <span className="text-[9px] uppercase font-bold text-slate-300 block">Payment Model</span>
              <span className="text-xs font-black text-[#17B8AE]">
                {intake.paymentPlan === 'both'
                  ? 'Monthly & Full'
                  : intake.paymentPlan === 'monthly'
                  ? 'Monthly Only'
                  : 'Full Payment'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setBundleModalOpen(true)}
              className="px-3 py-2 rounded-2xl banner-pill text-center min-w-[100px] hover:border-amber-400 cursor-pointer transition"
            >
              <span className="text-[9px] uppercase font-bold text-slate-300 block">Bundle Offer</span>
              <span
                className={`text-xs font-black ${
                  bundleConfig.enabled ? 'text-amber-400' : 'text-slate-400'
                }`}
              >
                {bundleConfig.enabled ? 'Active (Configure)' : 'Disabled'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setInstallmentModalOpen(true)}
              className="px-3 py-2 rounded-2xl banner-pill text-center min-w-[100px] hover:border-emerald-400 cursor-pointer transition"
            >
              <span className="text-[9px] uppercase font-bold text-slate-300 block">Installments</span>
              <span
                className={`text-xs font-black ${
                  installmentConfig.enabled ? 'text-emerald-400' : 'text-slate-400'
                }`}
              >
                {installmentConfig.enabled ? `${installmentConfig.totalInstallments} Splits (Configure)` : 'Disabled'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. BENTO HIGHLIGHT CARDS FOR BUNDLE OFFER & INSTALLMENT ENGINE (CONDITIONALLY APPEAR WHEN TICKED) */}
      {(bundleConfig.enabled || installmentConfig.enabled) && (
        <div
          className={`grid grid-cols-1 ${
            bundleConfig.enabled && installmentConfig.enabled
              ? 'md:grid-cols-2'
              : 'md:grid-cols-1'
          } gap-4 animate-fade-in`}
        >
          {/* CARD A: BUNDLE OFFER RULES ENGINE (ONLY APPEARS IF BUNDLE OFFER IS TICKED) */}
          {bundleConfig.enabled && (
            <div className="p-5 rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-amber-500/15 text-amber-500 border border-amber-500/25">
                      <Gift size={18} />
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold text-[var(--tx)]">
                        Bundle Offer &amp; Rule Matrix
                      </h3>
                      <span className="text-[11px] text-[var(--mu)]">
                        Subject combo discounts at checkout
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    OFFER ACTIVE
                  </span>
                </div>

                <p className="text-xs text-[var(--mu)] leading-relaxed mt-1">
                  Active for {eligibleSubjects.length} eligible subjects (
                  {excludedSubjects.length} excluded). Discounts apply automatically when
                  students pick 2+ subjects at checkout.
                </p>

                {/* Configured Rules Preview */}
                {bundleConfig.rules.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap mt-3">
                    {bundleConfig.rules.map((rule, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-[var(--tx)] flex items-center gap-1.5"
                      >
                        <Percent size={11} className="text-amber-500" />
                        <span>
                          {rule.minSubjects} Subjects ➔{' '}
                          {rule.pricingType === 'per_subject'
                            ? `Rs. ${Number(rule.price).toLocaleString()} / subject`
                            : `Rs. ${Number(rule.price).toLocaleString()} total`}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setBundleModalOpen(true)}
                className="w-full py-2 px-3 rounded-xl bg-[var(--tile2)] hover:bg-[#F26A21] hover:text-[#0B0F14] border border-[var(--line)] text-xs font-bold text-[var(--tx)] transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Settings size={13} />
                <span>Configure Bundle Rules &amp; Exclusions</span>
              </button>
            </div>
          )}

          {/* CARD B: INSTALLMENT SCHEDULE ENGINE (ONLY APPEARS IF INSTALLMENT PLAN IS TICKED) */}
          {installmentConfig.enabled && (
            <div className="p-5 rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">
                      <CreditCard size={18} />
                    </span>
                    <div>
                      <h3 className="text-sm font-extrabold text-[var(--tx)]">
                        Installment Plan
                      </h3>
                      <span className="text-[11px] text-[var(--mu)]">
                        Structured installment schedule &amp; due dates
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {installmentConfig.totalInstallments} INSTALLMENTS ACTIVE
                  </span>
                </div>

                <p className="text-xs text-[var(--mu)] leading-relaxed mt-1">
                  Split course fee into {installmentConfig.totalInstallments} installments with
                  custom due days after each successful payment.
                </p>

                {/* Installment Breakdown Preview */}
                {installmentConfig.schedule.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap mt-3">
                    {installmentConfig.schedule.map((row, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-[var(--tx)] flex items-center gap-1"
                      >
                        <CalendarDays size={11} className="text-emerald-500" />
                        <span>
                          P{row.installmentNumber}: Rs.{' '}
                          {Number(row.amount).toLocaleString()}
                          {row.dueDays > 0 ? ` (+${row.dueDays}d)` : ' (Immediate)'}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setInstallmentModalOpen(true)}
                className="w-full py-2 px-3 rounded-xl bg-[var(--tile2)] hover:bg-[#17B8AE] hover:text-[#0B0F14] border border-[var(--line)] text-xs font-bold text-[var(--tx)] transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Clock size={13} />
                <span>Configure Installment Schedule &amp; Days</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* 3.1 PAYMENT GROUPS CONFIGURATION (MONTHLY & FULL ENROLLMENT BATCHES) */}
      <div className="p-6 rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm flex flex-col gap-4">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[var(--line)]">
          <div className="flex items-start sm:items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25 shrink-0">
              <Layers size={22} />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-extrabold text-[var(--tx)]">
                  Payment Groups &amp; Batches
                </h3>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-[var(--tile2)] border border-[var(--line)] text-[var(--mu)]">
                  {paymentGroups.length} Groups Configured
                </span>
                <span
                  className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-md border ${
                    intake.paymentPlan === 'both'
                      ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                      : intake.paymentPlan === 'monthly'
                      ? 'bg-[#17B8AE]/15 text-[#17B8AE] border-[#17B8AE]/30'
                      : 'bg-[#F26A21]/15 text-[#F26A21] border-[#F26A21]/30'
                  }`}
                >
                  Intake Plan:{' '}
                  {intake.paymentPlan === 'both'
                    ? 'Both (Monthly & Full)'
                    : intake.paymentPlan === 'monthly'
                    ? 'Monthly Only'
                    : 'Full Payment Only'}
                </span>
              </div>
              <p className="text-xs text-[var(--mu)] mt-0.5">
                Configure recurring monthly batches or full payment cohorts for this intake. Set specific subject fees and printed tute delivery flags per group.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {intake.paymentPlan !== 'full' && paymentGroups.length === 0 && (
              <button
                type="button"
                onClick={handleAutoGenerate12Months}
                className="px-3 py-1.5 rounded-xl bg-[var(--tile2)] hover:bg-[#17B8AE]/20 border border-[var(--line)] text-xs font-bold text-[var(--tx)] transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Quickly generate 12 monthly batches for the intake year"
              >
                <Sparkles size={13} className="text-[#17B8AE]" />
                <span>⚡ Generate 12 Months</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreatePaymentGroup}
              className="px-3.5 py-1.5 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 flex items-center gap-1.5 transition shadow-sm cursor-pointer"
            >
              <Plus size={14} />
              <span>+ Add Payment Group</span>
            </button>
          </div>
        </div>

        {/* Filter Tabs (when both types exist and paymentGroups has items) */}
        {paymentGroups.length > 0 && intake.paymentPlan === 'both' && (
          <div className="flex items-center gap-1.5 pb-1 flex-wrap">
            <button
              type="button"
              onClick={() => setPaymentGroupFilter('all')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition cursor-pointer ${
                paymentGroupFilter === 'all'
                  ? 'bg-[#17B8AE] text-[#0B0F14]'
                  : 'bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)] border border-[var(--line)]'
              }`}
            >
              All Groups ({paymentGroups.length})
            </button>
            <button
              type="button"
              onClick={() => setPaymentGroupFilter('monthly')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                paymentGroupFilter === 'monthly'
                  ? 'bg-[#17B8AE] text-[#0B0F14]'
                  : 'bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)] border border-[var(--line)]'
              }`}
            >
              <Calendar size={11} />
              <span>Monthly ({paymentGroups.filter((g) => g.type === 'monthly').length})</span>
            </button>
            <button
              type="button"
              onClick={() => setPaymentGroupFilter('full')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer ${
                paymentGroupFilter === 'full'
                  ? 'bg-[#F26A21] text-white'
                  : 'bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)] border border-[var(--line)]'
              }`}
            >
              <CreditCard size={11} />
              <span>Full Course ({paymentGroups.filter((g) => g.type === 'full').length})</span>
            </button>
          </div>
        )}

        {/* Cards Grid or Empty State */}
        {paymentGroups.length === 0 ? (
          <div className="p-8 text-center text-xs text-[var(--mu)] bg-[var(--tile2)]/50 rounded-2xl border border-dashed border-[var(--line)] flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[var(--tile)] border border-[var(--line)] flex items-center justify-center text-[var(--mu)]">
              <Layers size={22} className="text-[#17B8AE]" />
            </div>
            <div>
              <p className="font-bold text-[var(--tx)] text-sm mb-1">
                No Payment Groups Configured
              </p>
              <p className="text-[var(--mu)] max-w-md">
                Create payment groups (e.g. 12 Monthly Batches or Full Course options) to enable custom subject fees and student tute pack deliveries.
              </p>
            </div>
            <div className="flex items-center gap-2 mt-1 flex-wrap justify-center">
              {intake.paymentPlan !== 'full' && (
                <button
                  type="button"
                  onClick={handleAutoGenerate12Months}
                  className="px-3.5 py-1.5 rounded-xl bg-[var(--tile)] hover:bg-[#17B8AE]/15 border border-[var(--line)] text-xs font-bold text-[var(--tx)] cursor-pointer transition flex items-center gap-1.5"
                >
                  <Sparkles size={13} className="text-[#17B8AE]" />
                  <span>⚡ Auto-Generate 12 Monthly Batches</span>
                </button>
              )}
              <button
                type="button"
                onClick={openCreatePaymentGroup}
                className="px-4 py-1.5 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold cursor-pointer hover:brightness-110"
              >
                + Add Payment Group
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
            {paymentGroups
              .filter(
                (pg) =>
                  paymentGroupFilter === 'all' || pg.type === paymentGroupFilter
              )
              .map((pg) => {
                const pricedCount = subjects.filter(
                  (s) =>
                    s.paymentGroupConfig?.[pg.id]?.amount !== '' &&
                    s.paymentGroupConfig?.[pg.id]?.amount !== undefined &&
                    s.paymentGroupConfig?.[pg.id]?.amount !== null
                ).length;
                const tuteCount = subjects.filter(
                  (s) => Boolean(s.paymentGroupConfig?.[pg.id]?.sendTute)
                ).length;

                return (
                  <div
                    key={pg.id}
                    className="p-3.5 rounded-2xl bg-[var(--tile2)]/70 border border-[var(--line)] hover:border-[#17B8AE]/40 transition flex flex-col justify-between gap-2.5 group relative shadow-xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-extrabold flex items-center gap-1 ${
                            pg.type === 'full'
                              ? 'bg-[#F26A21]/15 text-[#F26A21] border border-[#F26A21]/30'
                              : 'bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/30'
                          }`}
                        >
                          {pg.type === 'full' ? (
                            <CreditCard size={10} />
                          ) : (
                            <Calendar size={10} />
                          )}
                          <span>{pg.type === 'full' ? 'Full Payment' : 'Monthly'}</span>
                        </span>

                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                          <button
                            type="button"
                            onClick={() => openEditPaymentGroup(pg)}
                            className="p-1 rounded-lg hover:bg-[var(--tile)] text-[var(--mu)] hover:text-[#17B8AE] cursor-pointer transition"
                            title="Edit Payment Group"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTargetPaymentGroup(pg);
                              setDeletePaymentGroupModalOpen(true);
                            }}
                            className="p-1 rounded-lg hover:bg-[var(--tile)] text-[var(--mu)] hover:text-red-400 cursor-pointer transition"
                            title="Delete Payment Group"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      <h4
                        className="text-xs font-bold text-[var(--tx)] truncate"
                        title={pg.title}
                      >
                        {pg.title}
                      </h4>
                    </div>

                    <div className="pt-2 border-t border-[var(--line)]/50 flex items-center justify-between text-[10.5px] text-[var(--mu)]">
                      <span>
                        {pricedCount} / {subjects.length} Priced
                      </span>
                      {tuteCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-500 font-extrabold text-[9px] border border-amber-500/20 flex items-center gap-0.5">
                          📦 {tuteCount} Tute {tuteCount === 1 ? 'Pack' : 'Packs'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* 4. TWO COLUMNS BENTO SECTION: LECTURERS & ALLOCATED SUBJECTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: SUBJECTS LIST & ALLOCATION (8 COLS) */}
        <div className="lg:col-span-8 flex flex-col gap-4">
          {/* STREAM ISOLATION TABS (WHEN INTAKE HAS BOTH THEORY & PAPER) */}
          {intake.classType === 'both' && (
            <div className="p-1.5 rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-xs flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveStreamTab('theory')}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
                  activeStreamTab === 'theory'
                    ? 'bg-[#17B8AE] text-[#0B0F14] shadow-md'
                    : 'text-[var(--mu)] hover:text-[var(--tx)] hover:bg-[var(--tile2)]'
                }`}
              >
                <BookOpen size={15} />
                <span>📖 Theory Modules ({theorySubjects.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveStreamTab('paper')}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
                  activeStreamTab === 'paper'
                    ? 'bg-[#F26A21] text-white shadow-md'
                    : 'text-[var(--mu)] hover:text-[var(--tx)] hover:bg-[var(--tile2)]'
                }`}
              >
                <FileText size={15} />
                <span>📝 Paper Class Modules ({paperSubjects.length})</span>
              </button>
            </div>
          )}

          <div className="rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm overflow-hidden">
            <div className="p-5 border-b border-[var(--line)] bg-[var(--tile2)]/40 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span className={`p-2 rounded-xl ${currentStream === 'paper' ? 'bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/20' : 'bg-[#17B8AE]/10 text-[#17B8AE] border border-[#17B8AE]/20'}`}>
                  {currentStream === 'paper' ? <FileText size={18} /> : <BookOpen size={18} />}
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[var(--tx)]">
                    {currentStream === 'paper' ? 'Paper Class Modules' : 'Theory Curriculum Modules'} ({currentSubjects.length})
                  </h2>
                  <p className="text-xs text-[var(--mu)]">
                    {currentStream === 'paper'
                      ? 'Paper discussions, model tests, and marking schemes (Isolated stream).'
                      : 'Theory syllabus concepts, lecture series, and course material (Isolated stream).'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openCreateSubject}
                className={`px-3.5 py-1.5 rounded-xl ${currentStream === 'paper' ? 'bg-[#F26A21] text-white' : 'bg-[#17B8AE] text-[#0B0F14]'} text-xs font-bold hover:brightness-110 flex items-center gap-1.5 cursor-pointer transition shadow-sm`}
              >
                <Plus size={14} />
                <span>+ Create {currentStream === 'paper' ? 'Paper Subject' : 'Theory Subject'}</span>
              </button>
            </div>

            <div className="p-5">
              {currentSubjects.length === 0 ? (
                <div className="p-8 text-center text-[var(--mu)] text-xs flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-[var(--mu)]">
                    {currentStream === 'paper' ? <FileText size={20} /> : <BookOpen size={20} />}
                  </div>
                  <span>No {currentStream === 'paper' ? 'paper class' : 'theory'} subjects created yet for this stream.</span>
                  <button
                    type="button"
                    onClick={openCreateSubject}
                    className={`px-4 py-1.5 rounded-xl ${currentStream === 'paper' ? 'bg-[#F26A21] text-white' : 'bg-[#17B8AE] text-[#0B0F14]'} text-xs font-bold cursor-pointer`}
                  >
                    + Create First {currentStream === 'paper' ? 'Paper Subject' : 'Theory Subject'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {currentSubjects.map((subj) => {
                    const isExcluded = bundleConfig.excludedSubjectIds.includes(subj.id);
                    return (
                      <div
                        key={subj.id}
                        className="p-4 rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)] hover:border-[#17B8AE]/40 transition flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 group"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-1">
                            <span className="text-sm font-black text-[var(--tx)]">{subj.name}</span>
                            {subj.code && (
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--tile)] border border-[var(--line)] text-[var(--mu)]">
                                {subj.code}
                              </span>
                            )}
                            <span
                              className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-full ${
                                subj.type === 'paper'
                                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/25'
                                  : 'bg-cyan-500/15 text-cyan-400 border border-cyan-500/25'
                              }`}
                            >
                              {subj.type === 'paper' ? '📝 Paper Class' : '📖 Theory'}
                            </span>
                            {bundleConfig.enabled && (
                              <span
                                className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${
                                  isExcluded
                                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                }`}
                              >
                                {isExcluded ? 'Bundle Excluded' : 'Bundle Eligible'}
                              </span>
                            )}
                          </div>

                          {subj.description && (
                            <p className="text-xs text-[var(--mu)] line-clamp-1 mb-2">
                              {subj.description}
                            </p>
                          )}

                          {/* Allocated Lecturer Chip */}
                          <div className="flex items-center gap-2 mt-2">
                            <span className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-wider">
                              Allocated Lecturer:
                            </span>
                            {subj.lecturerName ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--tile)] border border-[var(--line)] shadow-xs">
                                {subj.lecturerPhoto ? (
                                  <img
                                    src={subj.lecturerPhoto}
                                    alt={subj.lecturerName}
                                    className="w-5 h-5 rounded-full object-cover border border-[#17B8AE]/40"
                                  />
                                ) : (
                                  <div className="w-5 h-5 rounded-full bg-[#17B8AE]/20 text-[#17B8AE] flex items-center justify-center text-[10px] font-bold">
                                    {subj.lecturerName.charAt(0)}
                                  </div>
                                )}
                                <span className="text-xs font-bold text-[var(--tx)]">
                                  {subj.lecturerName}
                                </span>
                                {subj.lecturerTitle && (
                                  <span className="text-[10px] text-[var(--mu)] hidden md:inline">
                                    · {subj.lecturerTitle}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[11px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-lg border border-amber-500/20">
                                Unallocated (Click Edit to assign)
                              </span>
                            )}
                          </div>

                          {/* Payment Group Pricing & Tute Dispatch Chips */}
                          {paymentGroups.length > 0 && (
                            <div className="mt-3 pt-2.5 border-t border-[var(--line)]">
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <Coins size={11} className="text-[#17B8AE]" />
                                <span className="text-[10px] uppercase font-extrabold text-[var(--mu)] tracking-wider">
                                  Payment Group Rates &amp; Tute Dispatch:
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {paymentGroups.map((pg) => {
                                  const cfg = subj.paymentGroupConfig?.[pg.id];
                                  if (
                                    !cfg ||
                                    cfg.amount === '' ||
                                    cfg.amount === undefined ||
                                    cfg.amount === null
                                  ) {
                                    return null;
                                  }
                                  const isTute = Boolean(cfg.sendTute);
                                  return (
                                    <span
                                      key={pg.id}
                                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-[10.5px] font-bold text-[var(--tx)]"
                                    >
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          pg.type === 'full' ? 'bg-[#F26A21]' : 'bg-[#17B8AE]'
                                        }`}
                                      />
                                      <span className="text-[var(--mu)]">{pg.title}:</span>
                                      <span className="text-[#17B8AE]">
                                        Rs. {Number(cfg.amount).toLocaleString()}
                                      </span>
                                      {isTute ? (
                                        <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-500 text-[9px] font-extrabold border border-amber-500/25 flex items-center gap-0.5">
                                          📦 Tute
                                        </span>
                                      ) : (
                                        <span className="text-[9px] text-[var(--mu)]">
                                          No Tute
                                        </span>
                                      )}
                                    </span>
                                  );
                                })}
                                {paymentGroups.every(
                                  (pg) =>
                                    !subj.paymentGroupConfig?.[pg.id] ||
                                    subj.paymentGroupConfig?.[pg.id]?.amount === '' ||
                                    subj.paymentGroupConfig?.[pg.id]?.amount === undefined ||
                                    subj.paymentGroupConfig?.[pg.id]?.amount === null
                                ) && (
                                  <span className="text-[11px] text-[var(--mu)] italic">
                                    No group rates configured yet. Click Edit to set fees &amp; tute shipping.
                                  </span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Subject Actions & Content Studio Link */}
                        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center flex-wrap">
                          <Link
                            to={`/admin/content-hub?programmeId=${programmeId}&intakeId=${intakeId}&subjectId=${subj.id}&stream=${subj.type || currentStream}`}
                            className="px-2.5 py-1.5 rounded-xl bg-[#17B8AE]/10 border border-[#17B8AE]/30 text-[#17B8AE] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                            title="Open in Content Hub Studio"
                          >
                            <FolderOpen size={12} />
                            <span>Content Studio</span>
                            <ChevronRight size={11} />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditSubject(subj)}
                            className="px-2.5 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] hover:border-[#17B8AE] transition flex items-center gap-1 text-xs font-bold cursor-pointer"
                          >
                            <Edit2 size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setTargetSubject(subj);
                              setDeleteSubjectModalOpen(true);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-red-400 hover:bg-red-500 hover:text-white transition flex items-center gap-1 text-xs font-bold cursor-pointer"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ACADEMIC FACULTY & LECTURERS (4 COLS) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-sm overflow-hidden">
            <div className="p-5 border-b border-[var(--line)] bg-[var(--tile2)]/40 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/20">
                  <Users size={18} />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[var(--tx)]">
                    Faculty Lecturers ({lecturers.length})
                  </h2>
                  <p className="text-xs text-[var(--mu)]">
                    Registered faculty lecturers available for subjects.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openCreateLecturer}
                className="px-3.5 py-1.5 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold hover:brightness-110 flex items-center gap-1.5 cursor-pointer transition shadow-sm"
              >
                <Plus size={14} />
                <span>+ Add Lecturer</span>
              </button>
            </div>

            <div className="p-5">
              {lecturers.length === 0 ? (
                <div className="p-8 text-center text-[var(--mu)] text-xs flex flex-col items-center justify-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-[var(--mu)]">
                    <User size={20} />
                  </div>
                  <span>No lecturers added yet.</span>
                  <button
                    type="button"
                    onClick={openCreateLecturer}
                    className="px-4 py-1.5 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold cursor-pointer"
                  >
                    + Add Lecturer
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {lecturers.map((lect) => (
                    <div
                      key={lect.id}
                      className="p-3.5 rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)] hover:border-[#F26A21]/40 transition flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {lect.photo ? (
                          <img
                            src={lect.photo}
                            alt={lect.name}
                            className="w-11 h-11 rounded-2xl object-cover border border-[var(--line)] shrink-0 shadow-sm"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-2xl bg-[#F26A21]/15 text-[#F26A21] border border-[#F26A21]/25 flex items-center justify-center text-sm font-black shrink-0 shadow-sm">
                            {lect.name ? lect.name.charAt(0) : 'L'}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-[var(--tx)] truncate">{lect.name}</h4>
                          <p className="text-[11px] text-[var(--mu)] truncate">
                            {lect.title || 'Faculty Lecturer'}
                          </p>
                          {lect.bio && (
                            <p className="text-[10px] text-[var(--mu)]/80 line-clamp-1 italic mt-0.5">
                              {lect.bio}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditLecturer(lect)}
                          className="p-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition cursor-pointer"
                          title="Edit Lecturer"
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTargetLecturer(lect);
                            setDeleteLecturerModalOpen(true);
                          }}
                          className="p-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                          title="Delete Lecturer"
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
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. ADVANCED BUNDLE OFFER MODAL & RULES BUILDER */}
      {/* ========================================================================= */}
      {bundleModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-amber-500/20 text-amber-500">
                  <Gift size={20} />
                </span>
                <div>
                  <h3 className="text-lg font-bold">Bundle Offer &amp; Multi-Subject Rules</h3>
                  <p className="text-xs text-[var(--mu)]">
                    Setup tiered discounts based on the number of subjects selected at checkout.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBundleModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveBundleOffer} className="flex flex-col gap-5 mt-4">
              {/* Toggle Enable */}
              <div className="p-4 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-[var(--tx)] block">
                    Enable Bundle Offer for this Intake Batch
                  </span>
                  <span className="text-xs text-[var(--mu)]">
                    When active, students selecting multiple qualifying subjects get automated bundle discounts.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bundleConfig.enabled}
                    onChange={(e) =>
                      setBundleConfig({ ...bundleConfig, enabled: e.target.checked })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#F26A21]" />
                </label>
              </div>

              {/* Section 1: Excluded Subjects Selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block">
                    1. Excluded Subjects (Non-Bundle Standalone)
                  </label>
                  <span className="text-xs text-amber-400 font-semibold">
                    {eligibleSubjects.length} Eligible · {excludedSubjects.length} Excluded
                  </span>
                </div>
                <p className="text-xs text-[var(--mu)] mb-3">
                  Check any subjects that should <strong>NOT</strong> receive the bundle discount (e.g. specialized labs, paper classes). Any subject left unchecked will automatically qualify for bundle rates!
                </p>

                {subjects.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[var(--tile2)]/60 text-xs text-[var(--mu)] italic border border-[var(--line)]">
                    No subjects created yet. Create subjects in this intake to configure specific exclusions.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {subjects.map((subj) => {
                      const isExcluded = bundleConfig.excludedSubjectIds.includes(subj.id);
                      return (
                        <div
                          key={subj.id}
                          onClick={() => toggleSubjectExclusion(subj.id)}
                          className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
                            isExcluded
                              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                              : 'bg-[var(--tile2)] border-[var(--line)] text-[var(--tx)] hover:border-amber-500/50'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            {isExcluded ? (
                              <CheckSquare size={16} className="text-rose-400 shrink-0" />
                            ) : (
                              <Square size={16} className="text-[var(--mu)] shrink-0" />
                            )}
                            <div className="min-w-0">
                              <span className="text-xs font-bold block truncate">{subj.name}</span>
                              <span className="text-[10px] text-[var(--mu)]">
                                {isExcluded ? 'Excluded from bundle' : 'Eligible for bundle'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section 2: Tiered Discount Rules */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block">
                    2. Discount Rules Builder (By Number of Subjects)
                  </label>
                  <button
                    type="button"
                    onClick={addBundleRule}
                    className="text-xs font-bold text-[#17B8AE] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus size={14} />
                    <span>Add Rule Tier</span>
                  </button>
                </div>

                <div className="flex flex-col gap-3">
                  {bundleConfig.rules.map((rule, idx) => (
                    <div
                      key={rule.id || idx}
                      className="p-3.5 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-xs font-bold text-amber-400">
                          Tier #{idx + 1}: When student selects {rule.minSubjects}+ qualifying subjects
                        </span>
                        {bundleConfig.rules.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeBundleRule(idx)}
                            className="text-xs text-red-400 hover:text-red-500 cursor-pointer"
                          >
                            Remove Tier
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="text-[10px] uppercase font-bold text-[var(--mu)] block mb-1">
                            Min Subjects *
                          </label>
                          <input
                            type="number"
                            min="2"
                            max="10"
                            value={rule.minSubjects}
                            onChange={(e) => {
                              const val = Math.max(2, parseInt(e.target.value) || 2);
                              const rules = [...bundleConfig.rules];
                              rules[idx].minSubjects = val;
                              setBundleConfig({ ...bundleConfig, rules });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-[var(--tx)]"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] uppercase font-bold text-[var(--mu)] block mb-1">
                            Pricing Calculation Type
                          </label>
                          <select
                            value={rule.pricingType}
                            onChange={(e) => {
                              const rules = [...bundleConfig.rules];
                              rules[idx].pricingType = e.target.value;
                              setBundleConfig({ ...bundleConfig, rules });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-[var(--tx)]"
                          >
                            <option value="per_subject">Per Subject Discounted Fee (Rs.)</option>
                            <option value="fixed_bundle">Total Fixed Bundle Price (Rs.)</option>
                          </select>
                        </div>

                        <div>
                          <label className="text-[10px] uppercase font-bold text-[var(--mu)] block mb-1">
                            {rule.pricingType === 'per_subject'
                              ? 'Per-Subject Rate (Rs.)'
                              : 'Total Bundle Price (Rs.)'}
                          </label>
                          <input
                            type="number"
                            step="50"
                            value={rule.price}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0;
                              const rules = [...bundleConfig.rules];
                              rules[idx].price = val;
                              setBundleConfig({ ...bundleConfig, rules });
                            }}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-[var(--tx)]"
                          />
                        </div>
                      </div>

                      {/* Calculation Preview */}
                      <div className="px-3 py-1.5 rounded-lg bg-[var(--tile)] text-[11px] text-[var(--mu)] flex items-center justify-between">
                        <span>Checkout Result Preview:</span>
                        <strong className="text-emerald-400 font-bold">
                          {rule.pricingType === 'per_subject'
                            ? `${rule.minSubjects} Subjects × Rs. ${Number(rule.price).toLocaleString()} = Total Rs. ${(rule.minSubjects * rule.price).toLocaleString()}`
                            : `Total Bundle Price = Rs. ${Number(rule.price).toLocaleString()} (${(rule.price / rule.minSubjects).toFixed(0)} per subject)`}
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setBundleModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  Save Bundle Configuration
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. ADVANCED INSTALLMENT SCHEDULE MODAL */}
      {/* ========================================================================= */}
      {installmentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400">
                  <CreditCard size={20} />
                </span>
                <div>
                  <h3 className="text-lg font-bold">Installment Schedule Builder</h3>
                  <p className="text-xs text-[var(--mu)]">
                    Divide course fee into custom split milestones with interval due days.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInstallmentModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveInstallmentPlan} className="flex flex-col gap-5 mt-4">
              {/* Toggle Enable */}
              <div className="p-4 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-[var(--tx)] block">
                    Enable Structured Installment Schedule
                  </span>
                  <span className="text-xs text-[var(--mu)]">
                    Students can pay the course fee across planned split milestones instead of a single payment.
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={installmentConfig.enabled}
                    onChange={(e) =>
                      setInstallmentConfig({ ...installmentConfig, enabled: e.target.checked })
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#17B8AE]" />
                </label>
              </div>

              {/* Installment Count Selection */}
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1.5">
                  Select Total Number of Installments
                </label>
                <div className="grid grid-cols-4 gap-2.5">
                  {[2, 3, 4, 5].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => handleInstallmentCountChange(cnt)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        installmentConfig.totalInstallments === cnt
                          ? 'bg-[#17B8AE] text-[#0B0F14] border-[#17B8AE]'
                          : 'bg-[var(--tile2)] text-[var(--tx)] border-[var(--line)] hover:border-[#17B8AE]'
                      }`}
                    >
                      <CalendarDays size={13} />
                      <span>{cnt} Installments</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Schedule Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block">
                    Installment Amounts &amp; Due Interval Days
                  </label>
                  <span className="text-xs font-extrabold text-emerald-400">
                    Total: Rs. {totalInstallmentSum.toLocaleString()}
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {installmentConfig.schedule.map((row, idx) => (
                    <div
                      key={idx}
                      className="p-3.5 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-xs font-black shrink-0">
                          #{row.installmentNumber}
                        </div>
                        <div>
                          <span className="text-xs font-bold text-[var(--tx)] block">
                            Installment #{row.installmentNumber}
                          </span>
                          <span className="text-[10px] text-[var(--mu)]">
                            {idx === 0
                              ? 'Due immediately upon registration'
                              : `Due ${row.dueDays} days after Installment #${idx} is paid`}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="flex-1 sm:w-36">
                          <label className="text-[9.5px] uppercase font-bold text-[var(--mu)] block mb-0.5">
                            Amount (Rs.) *
                          </label>
                          <input
                            type="number"
                            step="100"
                            value={row.amount}
                            onChange={(e) => updateScheduleRow(idx, 'amount', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-[var(--tx)]"
                          />
                        </div>

                        {idx > 0 && (
                          <div className="flex-1 sm:w-32">
                            <label className="text-[9.5px] uppercase font-bold text-[var(--mu)] block mb-0.5">
                              Due Days *
                            </label>
                            <input
                              type="number"
                              min="1"
                              max="365"
                              value={row.dueDays}
                              onChange={(e) => updateScheduleRow(idx, 'dueDays', e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-[var(--tx)]"
                              placeholder="e.g. 30"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Visual Timeline Preview */}
              <div className="p-3.5 rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)]">
                <span className="text-[10px] uppercase font-bold text-[var(--mu)] block mb-2 tracking-wider">
                  Payment Timeline Flow
                </span>
                <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--tx)] font-semibold">
                  {installmentConfig.schedule.map((row, idx) => (
                    <React.Fragment key={idx}>
                      <span className="px-2.5 py-1 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-emerald-400">
                        P{row.installmentNumber}: Rs. {Number(row.amount).toLocaleString()}
                        {row.dueDays === 0 ? ' (Day 0)' : ` (+${row.dueDays}d)`}
                      </span>
                      {idx < installmentConfig.schedule.length - 1 && (
                        <ArrowRight size={12} className="text-[var(--mu)]" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setInstallmentModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  Save Installment Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 7. SUBJECT & LECTURER MODALS */}
      {/* ========================================================================= */}

      {/* CREATE / EDIT SUBJECT MODAL */}
      {(subjectModalOpen || editSubjectModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-3xl rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#17B8AE]/20 text-[#17B8AE]">
                  <BookOpen size={20} />
                </span>
                <h3 className="text-lg font-bold">
                  {subjectModalOpen ? 'Create Subject' : `Edit Subject #${targetSubject?.id}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubjectModalOpen(false);
                  setEditSubjectModalOpen(false);
                }}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={subjectModalOpen ? handleCreateSubject : handleEditSubject}
              className="flex flex-col gap-4 mt-4"
            >
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Subject Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Pure Mathematics &amp; Calculus"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Subject Code
                </label>
                <input
                  type="text"
                  placeholder="e.g. SM-MATH-01"
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              {/* CURRICULUM STREAM SELECTION (THEORY VS PAPER CLASS) */}
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Curriculum Stream Category *
                </label>
                {intake.classType === 'both' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSubjectForm({ ...subjectForm, type: 'theory' })}
                      className={`py-2 px-3 rounded-xl border text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
                        subjectForm.type === 'theory'
                          ? 'bg-[#17B8AE] text-[#0B0F14] border-[#17B8AE] shadow-sm'
                          : 'bg-[var(--tile2)] text-[var(--tx)] border-[var(--line)] hover:border-[#17B8AE]'
                      }`}
                    >
                      <BookOpen size={14} />
                      <span>📖 Theory Module</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSubjectForm({ ...subjectForm, type: 'paper' })}
                      className={`py-2 px-3 rounded-xl border text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
                        subjectForm.type === 'paper'
                          ? 'bg-[#F26A21] text-white border-[#F26A21] shadow-sm'
                          : 'bg-[var(--tile2)] text-[var(--tx)] border-[var(--line)] hover:border-[#F26A21]'
                      }`}
                    >
                      <FileText size={14} />
                      <span>📝 Paper Class Module</span>
                    </button>
                  </div>
                ) : intake.classType === 'paper_only' ? (
                  <div className="px-3.5 py-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-bold flex items-center gap-2">
                    <FileText size={14} />
                    <span>📝 Locked to Paper Class Stream (Intake is Paper Class Only)</span>
                  </div>
                ) : (
                  <div className="px-3.5 py-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 text-xs font-bold flex items-center gap-2">
                    <BookOpen size={14} />
                    <span>📖 Locked to Theory Curriculum Stream (Intake is Theory Only)</span>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Allocate Faculty Lecturer *
                </label>
                <select
                  value={subjectForm.lecturerId}
                  onChange={(e) => setSubjectForm({ ...subjectForm, lecturerId: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                >
                  <option value="">-- No Lecturer Allocated (TBD) --</option>
                  {lecturers.map((lect) => (
                    <option key={lect.id} value={lect.id}>
                      {lect.name} {lect.title ? `(${lect.title})` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[var(--mu)] mt-1">
                  Assign the primary lecturer responsible for lecturing this syllabus topic.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Description / Syllabus Outline
                </label>
                <textarea
                  rows={2}
                  placeholder="Key concepts, paper weightage, or delivery details…"
                  value={subjectForm.description}
                  onChange={(e) =>
                    setSubjectForm({ ...subjectForm, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              {/* PAYMENT GROUPS FEE & TUTE DISPATCH CONFIGURATION */}
              <div className="p-4 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex flex-col gap-3">
                <div className="flex items-start sm:items-center justify-between gap-2 pb-2 border-b border-[var(--line)]">
                  <div>
                    <label className="text-xs font-bold text-[var(--tx)] uppercase tracking-wider flex items-center gap-1.5">
                      <Coins size={14} className="text-[#17B8AE]" />
                      <span>Payment Groups Pricing &amp; Tute Delivery</span>
                    </label>
                    <p className="text-[11px] text-[var(--mu)] mt-0.5">
                      Specify the subject fee and whether printed tute / study packs are dispatched to students for each payment group.
                    </p>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25 shrink-0">
                    {paymentGroups.length} Groups
                  </span>
                </div>

                {paymentGroups.length === 0 ? (
                  <div className="p-4 text-center text-xs text-[var(--mu)] bg-[var(--tile)] rounded-xl border border-dashed border-[var(--line)]">
                    No payment groups defined for this intake yet. Add payment groups in the Payment Groups section above to configure per-group fees and tute dispatch.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                    {paymentGroups.map((pg) => {
                      const grpConfig = subjectForm.paymentGroupConfig?.[pg.id] || { amount: '', sendTute: false };
                      return (
                        <div
                          key={pg.id}
                          className="p-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-2 sm:w-1/3 min-w-0">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold shrink-0 ${
                                pg.type === 'full'
                                  ? 'bg-[#F26A21]/15 text-[#F26A21] border border-[#F26A21]/30'
                                  : 'bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/30'
                              }`}
                            >
                              {pg.type === 'full' ? 'Full' : 'Monthly'}
                            </span>
                            <span className="text-xs font-bold text-[var(--tx)] truncate" title={pg.title}>
                              {pg.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5 w-full sm:w-auto">
                            <div className="relative flex-1 sm:w-36">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--mu)]">
                                Rs.
                              </span>
                              <input
                                type="number"
                                min="0"
                                placeholder="Fee"
                                value={grpConfig.amount ?? ''}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSubjectForm((prev) => ({
                                    ...prev,
                                    paymentGroupConfig: {
                                      ...prev.paymentGroupConfig,
                                      [pg.id]: {
                                        ...grpConfig,
                                        amount: val === '' ? '' : Number(val),
                                      },
                                    },
                                  }));
                                }}
                                className="w-full pl-9 pr-2.5 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                              />
                            </div>

                            <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] cursor-pointer hover:border-[#17B8AE]/40 transition shrink-0 select-none">
                              <input
                                type="checkbox"
                                checked={Boolean(grpConfig.sendTute)}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setSubjectForm((prev) => ({
                                    ...prev,
                                    paymentGroupConfig: {
                                      ...prev.paymentGroupConfig,
                                      [pg.id]: {
                                        ...grpConfig,
                                        sendTute: checked,
                                      },
                                    },
                                  }));
                                }}
                                className="rounded border-[var(--line)] text-[#17B8AE] focus:ring-0 cursor-pointer w-3.5 h-3.5"
                              />
                              <span className="text-xs font-bold text-[var(--tx)] flex items-center gap-1">
                                <Package
                                  size={12}
                                  className={grpConfig.sendTute ? 'text-amber-500' : 'text-[var(--mu)]'}
                                />
                                <span>Send Tute</span>
                              </span>
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => {
                    setSubjectModalOpen(false);
                    setEditSubjectModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  {subjectModalOpen ? 'Create Subject' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT LECTURER MODAL */}
      {(lecturerModalOpen || editLecturerModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#F26A21]/20 text-[#F26A21]">
                  <User size={20} />
                </span>
                <h3 className="text-lg font-bold">
                  {lecturerModalOpen ? 'Add Faculty Lecturer' : `Edit Lecturer #${targetLecturer?.id}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setLecturerModalOpen(false);
                  setEditLecturerModalOpen(false);
                }}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={lecturerModalOpen ? handleCreateLecturer : handleEditLecturer}
              className="flex flex-col gap-4 mt-4"
            >
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Lecturer Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Eng. S. Senanayake"
                  value={lecturerForm.name}
                  onChange={(e) => setLecturerForm({ ...lecturerForm, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Designation / Academic Title
                </label>
                <input
                  type="text"
                  placeholder="e.g. Senior Combined Maths Specialist (B.Sc. Eng)"
                  value={lecturerForm.title}
                  onChange={(e) => setLecturerForm({ ...lecturerForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              {/* PHOTO UPLOAD SECTION */}
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Lecturer Photo (Image Upload)
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center shrink-0 overflow-hidden shadow-inner">
                    {lecturerForm.photo ? (
                      <img
                        src={lecturerForm.photo}
                        alt="Preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={24} className="text-[var(--mu)]" />
                    )}
                  </div>

                  <div className="flex-1 flex flex-col gap-1.5">
                    <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] transition shadow-xs">
                      <Upload size={14} className="text-[#17B8AE]" />
                      <span>{uploading ? 'Uploading...' : 'Choose Photo to Upload'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) =>
                          handleFileUpload(e, (url) =>
                            setLecturerForm((prev) => ({ ...prev, photo: url }))
                          )
                        }
                      />
                    </label>

                    {lecturerForm.photo && (
                      <button
                        type="button"
                        onClick={() => setLecturerForm((prev) => ({ ...prev, photo: '' }))}
                        className="text-[10px] text-red-400 hover:underline text-left cursor-pointer"
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Bio / Qualifications
                </label>
                <textarea
                  rows={2}
                  placeholder="Academic credentials, research background, or teaching experience…"
                  value={lecturerForm.bio}
                  onChange={(e) => setLecturerForm({ ...lecturerForm, bio: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => {
                    setLecturerModalOpen(false);
                    setEditLecturerModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  {lecturerModalOpen ? 'Add Lecturer' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE SUBJECT CONFIRMATION */}
      {deleteSubjectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-bold">Delete Subject?</h3>
            <p className="text-xs text-[var(--mu)] mt-1 mb-5">
              Are you sure you want to delete &quot;{targetSubject?.name}&quot;?
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteSubjectModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--tile2)] text-[var(--tx)] hover:bg-[var(--line)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubject}
                className="px-5 py-2 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-600 cursor-pointer shadow-md"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE LECTURER CONFIRMATION */}
      {deleteLecturerModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-bold">Remove Lecturer?</h3>
            <p className="text-xs text-[var(--mu)] mt-1 mb-5">
              Are you sure you want to remove &quot;{targetLecturer?.name}&quot; from the faculty roster?
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteLecturerModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--tile2)] text-[var(--tx)] hover:bg-[var(--line)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteLecturer}
                className="px-5 py-2 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-600 cursor-pointer shadow-md"
              >
                Yes, Remove
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 8. PAYMENT GROUP MODALS (CREATE / EDIT & DELETE) */}
      {/* ========================================================================= */}
      {paymentGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#17B8AE]/20 text-[#17B8AE]">
                  <Layers size={20} />
                </span>
                <h3 className="text-lg font-bold">
                  {editingPaymentGroup ? 'Edit Payment Group' : 'Add Payment Group'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPaymentGroupModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSavePaymentGroupSubmit} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Payment Group Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. February 2026 Monthly or Term 1 Full Payment"
                  value={paymentGroupForm.title}
                  onChange={(e) => setPaymentGroupForm({ ...paymentGroupForm, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Payment Type *
                </label>
                {intake.paymentPlan === 'both' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentGroupForm({ ...paymentGroupForm, type: 'monthly' })}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        paymentGroupForm.type === 'monthly'
                          ? 'bg-[#17B8AE] text-[#0B0F14] border-[#17B8AE] shadow-sm'
                          : 'bg-[var(--tile2)] text-[var(--tx)] border-[var(--line)] hover:border-[#17B8AE]'
                      }`}
                    >
                      <Calendar size={13} />
                      <span>Monthly Batch</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentGroupForm({ ...paymentGroupForm, type: 'full' })}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                        paymentGroupForm.type === 'full'
                          ? 'bg-[#F26A21] text-white border-[#F26A21] shadow-sm'
                          : 'bg-[var(--tile2)] text-[var(--tx)] border-[var(--line)] hover:border-[#F26A21]'
                      }`}
                    >
                      <CreditCard size={13} />
                      <span>Full Course</span>
                    </button>
                  </div>
                ) : intake.paymentPlan === 'monthly' ? (
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#17B8AE]/10 text-[#17B8AE] border border-[#17B8AE]/25 text-xs font-bold flex items-center gap-2">
                    <Calendar size={14} />
                    <span>Locked to Monthly (Intake is set to Monthly Only)</span>
                  </div>
                ) : (
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F26A21]/10 text-[#F26A21] border border-[#F26A21]/25 text-xs font-bold flex items-center gap-2">
                    <CreditCard size={14} />
                    <span>Locked to Full Payment (Intake is set to Full Payment Only)</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setPaymentGroupModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  {editingPaymentGroup ? 'Save Changes' : 'Add Payment Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE PAYMENT GROUP MODAL */}
      {deletePaymentGroupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-base font-bold text-[var(--tx)]">Delete Payment Group?</h3>
            <p className="text-xs text-[var(--mu)] mt-1 mb-5">
              Are you sure you want to delete payment group <strong className="text-[var(--tx)]">&quot;{targetPaymentGroup?.title}&quot;</strong>?
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setDeletePaymentGroupModalOpen(false);
                  setTargetPaymentGroup(null);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--tile2)] text-[var(--tx)] hover:bg-[var(--line)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeletePaymentGroup}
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
