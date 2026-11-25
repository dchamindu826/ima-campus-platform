import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Video,
  FileText,
  Trophy,
  Plus,
  Play,
  Download,
  ExternalLink,
  Edit2,
  Trash2,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Upload,
  BookOpen,
  Layers,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Eye,
  Copy,
  FolderOpen,
  Folder,
  FolderPlus,
  Award,
  Compass,
  Stethoscope,
  X,
  FileCheck,
  Shield,
  HelpCircle,
  LayoutGrid,
  List,
  Network,
  Tv,
  Radio,
  GitBranch,
  Check,
  Percent,
  Timer,
  Users,
  Search,
  CornerDownRight,
  MoreVertical,
  Maximize2,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import BentoContentDiagram from './BentoContentDiagram';

export default function BentoContentHub({ loggedInUser }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'diagram'
  const [displayLayout, setDisplayLayout] = useState('grid'); // 'grid' | 'compact'
  const [searchQuery, setSearchQuery] = useState('');

  const [programmes, setProgrammes] = useState([]);
  const [years, setYears] = useState([]);
  const [intakes, setIntakes] = useState([]);
  const [subjects, setSubjects] = useState([]);

  // Active Selections
  const [selectedProgrammeId, setSelectedProgrammeId] = useState(null);
  const [selectedYearId, setSelectedYearId] = useState('all'); // 'all' | yearId | 'direct'
  const [selectedIntakeId, setSelectedIntakeId] = useState(null);
  const [selectedStreamType, setSelectedStreamType] = useState('theory'); // 'theory' | 'paper'
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [activeContentTab, setActiveContentTab] = useState('recording'); // 'recording' | 'live' | 'pdf' | 'testRanking'

  // Folders State
  const [folders, setFolders] = useState([]);
  const [activeFolderId, setActiveFolderId] = useState(null); // null = Root
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [folderForm, setFolderForm] = useState({
    id: null,
    name: '',
    color: '#17B8AE',
    parentId: null,
    contentType: 'all',
    itemOrder: 1,
  });

  // Contents State
  const [contents, setContents] = useState([]);
  const [loadingContents, setLoadingContents] = useState(false);

  // Modals State
  const [contentModalOpen, setContentModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteFolderModalOpen, setDeleteFolderModalOpen] = useState(false);
  const [targetFolderToDelete, setTargetFolderToDelete] = useState(null);
  const [targetContent, setTargetContent] = useState(null);
  const [uploading, setUploading] = useState(false);

  // Cross-attach / Merge Target Picker State
  const [mergeProgId, setMergeProgId] = useState('');
  const [mergeIntakeId, setMergeIntakeId] = useState('');
  const [mergeSubjectId, setMergeSubjectId] = useState('');

  // Default Form State
  const defaultFormState = {
    contentType: 'recording',
    title: '',
    description: '',
    itemOrder: 1,
    folderId: null,
    videoUrl: '',
    youtubeUrl: '',
    vimeoUrl: '',
    zoomMeetingId: '',
    thumbnail: '',
    fileUrl: '',
    fileName: '',
    markingSchemeUrl: '',
    date: new Date().toISOString().split('T')[0],
    startTime: '08:00 PM',
    endTime: '10:00 PM',
    autoDeleteLink: false,
    isFree: false,
    durationMinutes: 120,
    replayValidityDays: 365,
    // Test Ranking specific fields
    targetFolder: 'No Folder (Uncategorized)',
    testCategory: 'monthly',
    officialCandidatesCount: 100,
    testFormat: 'structure_essay',
    executionMode: 'flexible',
    availabilityWindow: 'single_day',
    windowStartDate: new Date().toISOString().split('T')[0],
    windowEndDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    mcqDurationHours: 2,
    mcqDurationMins: 0,
    essayDurationHours: 0,
    essayDurationMins: 0,
    breakDurationMins: 15,
    uploadBufferMins: 5,
    mcqMarks: 50,
    essayMarks: 50,
    totalMarks: 100,
    gradeBoundaries: [
      { grade: 'A', minMarks: 75, maxMarks: 100 },
      { grade: 'B', minMarks: 65, maxMarks: 74 },
      { grade: 'C', minMarks: 55, maxMarks: 64 },
      { grade: 'S', minMarks: 35, maxMarks: 54 },
      { grade: 'F', minMarks: 0, maxMarks: 34 },
    ],
    instructions: '',
    questionCount: 4,
    paperTime: 120,
    mergedTargets: [],
  };

  const [formData, setFormData] = useState(defaultFormState);

  // Fetch Hub Overview Data
  const fetchOverview = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/academic/content-hub/overview');
      if (res.data && res.data.success) {
        const progs = res.data.programmes || [];
        const yrs = res.data.years || [];
        const itks = res.data.intakes || [];
        const subs = res.data.subjects || [];

        setProgrammes(progs);
        setYears(yrs);
        setIntakes(itks);
        setSubjects(subs);

        // Check URL params or default
        const paramProgId = searchParams.get('programmeId');
        const paramIntkId = searchParams.get('intakeId');
        const paramSubjId = searchParams.get('subjectId');
        const paramStream = searchParams.get('stream');

        let pId = paramProgId ? Number(paramProgId) : progs[0]?.id || 38;
        setSelectedProgrammeId(pId);

        const progYears = yrs.filter((y) => y.programmeId === pId);
        const progIntakes = itks.filter((i) => i.programmeId === pId);

        let yId = 'all';
        if (paramIntkId) {
          const matchedItk = itks.find((i) => i.id === Number(paramIntkId));
          if (matchedItk && (matchedItk.yearId || matchedItk.isCommon)) {
            yId = matchedItk.yearId || 'all';
          }
        } else if (progYears.length > 0) {
          yId = progYears[0].id;
        }
        setSelectedYearId(yId);

        let filteredIntakes = progIntakes;
        if (yId !== 'all') {
          filteredIntakes = progIntakes.filter((i) => i.yearId === yId || Boolean(i.isCommon));
        }
        if (filteredIntakes.length === 0) filteredIntakes = progIntakes;

        let iId = paramIntkId ? Number(paramIntkId) : filteredIntakes[0]?.id || progIntakes[0]?.id || null;
        setSelectedIntakeId(iId);

        const activeIntakeObj = itks.find((i) => i.id === iId);
        let sType = paramStream || (activeIntakeObj?.classType === 'paper_only' ? 'paper' : 'theory');
        setSelectedStreamType(sType);

        const intakeSubjects = subs.filter(
          (s) => s.intakeId === iId && (s.type || 'theory') === sType
        );
        let sId = paramSubjId ? Number(paramSubjId) : intakeSubjects[0]?.id || subs.find((s) => s.intakeId === iId)?.id || null;
        setSelectedSubjectId(sId);
      }
    } catch (err) {
      console.error('Failed to load Content Hub overview', err);
      toast.error('Failed to load Content Hub');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  // Fetch Folders when Subject changes
  const fetchFolders = async (subjectId) => {
    if (!subjectId) {
      setFolders([]);
      return;
    }
    try {
      const res = await api.get(`/admin/academic/content-hub/folders/${subjectId}`);
      if (res.data && res.data.success) {
        setFolders(res.data.folders || []);
      }
    } catch (err) {
      console.error('Failed to load folders', err);
    }
  };

  // Fetch Contents when Subject changes
  const fetchSubjectContents = async (subjectId) => {
    if (!subjectId) {
      setContents([]);
      return;
    }
    try {
      setLoadingContents(true);
      const res = await api.get(`/admin/academic/content-hub/contents/${subjectId}`);
      if (res.data && res.data.success) {
        setContents(res.data.contents || []);
      }
    } catch (err) {
      console.error('Failed to load subject contents', err);
    } finally {
      setLoadingContents(false);
    }
  };

  useEffect(() => {
    if (selectedSubjectId) {
      fetchSubjectContents(selectedSubjectId);
      fetchFolders(selectedSubjectId);
      setActiveFolderId(null); // Reset folder when subject changes
    }
  }, [selectedSubjectId]);

  // When Programme changes
  const handleSelectProgramme = (pId) => {
    setSelectedProgrammeId(pId);
    const progYears = years.filter((y) => y.programmeId === pId);
    const yId = progYears.length > 0 ? progYears[0].id : 'all';
    setSelectedYearId(yId);

    const progIntakes = intakes.filter((i) => i.programmeId === pId);
    let filteredIntakes = progIntakes;
    if (yId !== 'all') {
      filteredIntakes = progIntakes.filter((i) => i.yearId === yId || Boolean(i.isCommon));
    }
    if (filteredIntakes.length === 0) filteredIntakes = progIntakes;

    const firstIntake = filteredIntakes[0] || null;
    setSelectedIntakeId(firstIntake?.id || null);

    const sType = firstIntake?.classType === 'paper_only' ? 'paper' : 'theory';
    setSelectedStreamType(sType);

    const matchSubs = subjects.filter(
      (s) => s.intakeId === firstIntake?.id && (s.type || 'theory') === sType
    );
    setSelectedSubjectId(matchSubs[0]?.id || null);
  };

  // When Academic Year changes
  const handleSelectYear = (yId) => {
    setSelectedYearId(yId);
    const progIntakes = intakes.filter((i) => i.programmeId === selectedProgrammeId);
    let filteredIntakes = progIntakes;
    if (yId === 'direct') {
      filteredIntakes = progIntakes.filter((i) => !i.yearId && !i.isCommon);
    } else if (yId !== 'all') {
      filteredIntakes = progIntakes.filter((i) => i.yearId === yId || Boolean(i.isCommon));
    }
    if (filteredIntakes.length === 0) filteredIntakes = progIntakes;

    const firstIntake = filteredIntakes[0] || null;
    setSelectedIntakeId(firstIntake?.id || null);

    const sType = firstIntake?.classType === 'paper_only' ? 'paper' : 'theory';
    setSelectedStreamType(sType);

    const matchSubs = subjects.filter(
      (s) => s.intakeId === firstIntake?.id && (s.type || 'theory') === sType
    );
    setSelectedSubjectId(matchSubs[0]?.id || null);
  };

  // When Intake changes
  const handleSelectIntake = (iId) => {
    setSelectedIntakeId(iId);
    const itk = intakes.find((i) => i.id === iId);
    const sType = itk?.classType === 'paper_only' ? 'paper' : 'theory';
    setSelectedStreamType(sType);

    const matchSubs = subjects.filter(
      (s) => s.intakeId === iId && (s.type || 'theory') === sType
    );
    setSelectedSubjectId(matchSubs[0]?.id || null);
  };

  // When Stream changes (Theory vs Paper)
  const handleSelectStream = (sType) => {
    setSelectedStreamType(sType);
    const matchSubs = subjects.filter(
      (s) => s.intakeId === selectedIntakeId && (s.type || 'theory') === sType
    );
    setSelectedSubjectId(matchSubs[0]?.id || null);
  };

  // File Upload Helper
  const handleFileUpload = async (e, field) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const upData = new FormData();
    upData.append('image', file);

    try {
      setUploading(true);
      toast.loading('Uploading file…', { id: 'hub-file' });
      const res = await api.post('/admin/upload-image', upData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data && res.data.success) {
        setFormData((prev) => ({
          ...prev,
          [field]: res.data.url,
          fileName: prev.fileName || file.name,
        }));
        toast.success('File uploaded successfully!', { id: 'hub-file' });
      }
    } catch (err) {
      console.error('File upload failed', err);
      toast.error('Failed to upload file', { id: 'hub-file' });
    } finally {
      setUploading(false);
    }
  };

  // =========================================================================
  // FOLDER CRUD HANDLERS
  // =========================================================================
  const openCreateFolder = (parentId = null) => {
    setFolderForm({
      id: null,
      name: '',
      color: '#17B8AE',
      parentId: parentId,
      contentType: 'all',
      itemOrder: 1,
    });
    setFolderModalOpen(true);
  };

  const openEditFolder = (fld) => {
    setFolderForm({
      id: fld.id,
      name: fld.name,
      color: fld.color || '#17B8AE',
      parentId: fld.parentId || null,
      contentType: fld.contentType || 'all',
      itemOrder: fld.itemOrder || 1,
    });
    setFolderModalOpen(true);
  };

  const handleSaveFolder = async (e) => {
    e.preventDefault();
    if (!folderForm.name.trim()) {
      toast.error('Folder name is required');
      return;
    }
    try {
      if (folderForm.id) {
        // Update
        const res = await api.put(`/admin/academic/content-hub/folders/${folderForm.id}`, folderForm);
        if (res.data && res.data.success) {
          toast.success('Folder updated successfully');
          setFolderModalOpen(false);
          fetchFolders(selectedSubjectId);
        }
      } else {
        // Create
        const payload = {
          ...folderForm,
          subjectId: selectedSubjectId,
        };
        const res = await api.post('/admin/academic/content-hub/folders', payload);
        if (res.data && res.data.success) {
          toast.success('Folder created successfully');
          setFolderModalOpen(false);
          fetchFolders(selectedSubjectId);
        }
      }
    } catch (err) {
      console.error('Folder save error', err);
      toast.error('Failed to save folder');
    }
  };

  const handleDeleteFolder = async () => {
    if (!targetFolderToDelete) return;
    try {
      const res = await api.delete(`/admin/academic/content-hub/folders/${targetFolderToDelete.id}`);
      if (res.data && res.data.success) {
        toast.success('Folder deleted');
        setDeleteFolderModalOpen(false);
        if (activeFolderId === targetFolderToDelete.id) {
          setActiveFolderId(targetFolderToDelete.parentId || null);
        }
        fetchFolders(selectedSubjectId);
        fetchSubjectContents(selectedSubjectId);
      }
    } catch (err) {
      console.error('Delete folder error', err);
      toast.error('Failed to delete folder');
    }
  };

  // =========================================================================
  // CONTENT ITEM CRUD HANDLERS
  // =========================================================================
  const handleCreateContent = async (e) => {
    e.preventDefault();
    if (!selectedSubjectId || !selectedIntakeId || !selectedProgrammeId) {
      toast.error('Please select an intake and subject first');
      return;
    }
    if (!formData.title.trim()) {
      toast.error('Content title is required');
      return;
    }

    try {
      const payload = {
        ...formData,
        subjectId: selectedSubjectId,
        intakeId: selectedIntakeId,
        programmeId: selectedProgrammeId,
        classType: selectedStreamType,
        folderId: formData.folderId ? Number(formData.folderId) : null,
      };

      const res = await api.post('/admin/academic/content-hub/contents', payload);
      if (res.data && res.data.success) {
        toast.success('Content item added successfully!');
        setContentModalOpen(false);
        fetchSubjectContents(selectedSubjectId);
        fetchFolders(selectedSubjectId);
        fetchOverview();
      }
    } catch (err) {
      console.error('Create content error', err);
      toast.error('Failed to save content item');
    }
  };

  const openEditContent = (item) => {
    setTargetContent(item);
    setFormData({
      contentType: item.contentType || 'recording',
      title: item.title || '',
      description: item.description || '',
      itemOrder: item.itemOrder || 1,
      folderId: item.folderId || null,
      videoUrl: item.videoUrl || '',
      youtubeUrl: item.youtubeUrl || '',
      vimeoUrl: item.vimeoUrl || '',
      zoomMeetingId: item.zoomMeetingId || '',
      thumbnail: item.thumbnail || '',
      fileUrl: item.fileUrl || '',
      fileName: item.fileName || '',
      markingSchemeUrl: item.markingSchemeUrl || '',
      date: item.date ? String(item.date).split('T')[0] : new Date().toISOString().split('T')[0],
      startTime: item.startTime || '08:00 PM',
      endTime: item.endTime || '10:00 PM',
      autoDeleteLink: Boolean(item.autoDeleteLink),
      isFree: Boolean(item.isFree),
      durationMinutes: item.durationMinutes || 120,
      replayValidityDays: item.replayValidityDays || 365,
      targetFolder: item.targetFolder || 'No Folder (Uncategorized)',
      testCategory: item.testCategory || 'monthly',
      officialCandidatesCount: item.officialCandidatesCount || 100,
      testFormat: item.testFormat || 'structure_essay',
      executionMode: item.executionMode || 'flexible',
      availabilityWindow: item.availabilityWindow || 'single_day',
      windowStartDate: item.windowStartDate ? String(item.windowStartDate).split('T')[0] : new Date().toISOString().split('T')[0],
      windowEndDate: item.windowEndDate ? String(item.windowEndDate).split('T')[0] : new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      mcqDurationHours: item.mcqDurationHours ?? 2,
      mcqDurationMins: item.mcqDurationMins ?? 0,
      essayDurationHours: item.essayDurationHours ?? 0,
      essayDurationMins: item.essayDurationMins ?? 0,
      breakDurationMins: item.breakDurationMins ?? 15,
      uploadBufferMins: item.uploadBufferMins ?? 5,
      mcqMarks: item.mcqMarks ?? 50,
      essayMarks: item.essayMarks ?? 50,
      totalMarks: item.totalMarks ?? 100,
      gradeBoundaries: Array.isArray(item.gradeBoundaries)
        ? item.gradeBoundaries
        : defaultFormState.gradeBoundaries,
      instructions: item.instructions || '',
      questionCount: item.questionCount || 4,
      paperTime: item.paperTime || 120,
      mergedTargets: Array.isArray(item.mergedTargets) ? item.mergedTargets : [],
    });
    setEditModalOpen(true);
  };

  const handleUpdateContent = async (e) => {
    e.preventDefault();
    if (!targetContent) return;
    try {
      const payload = {
        ...formData,
        folderId: formData.folderId ? Number(formData.folderId) : null,
      };
      const res = await api.put(
        `/admin/academic/content-hub/contents/${targetContent.id}`,
        payload
      );
      if (res.data && res.data.success) {
        toast.success('Content item updated successfully!');
        setEditModalOpen(false);
        fetchSubjectContents(selectedSubjectId);
        fetchFolders(selectedSubjectId);
      }
    } catch (err) {
      console.error('Update content error', err);
      toast.error('Failed to update content item');
    }
  };

  const handleDeleteContent = async () => {
    if (!targetContent) return;
    try {
      const res = await api.delete(
        `/admin/academic/content-hub/contents/${targetContent.id}`
      );
      if (res.data && res.data.success) {
        toast.success('Content item deleted successfully!');
        setDeleteModalOpen(false);
        fetchSubjectContents(selectedSubjectId);
        fetchFolders(selectedSubjectId);
        fetchOverview();
      }
    } catch (err) {
      console.error('Delete content error', err);
      toast.error('Failed to delete content item');
    }
  };

  // Open Create Modal preset for active tab and folder
  const openCreateModal = () => {
    setFormData({
      ...defaultFormState,
      contentType: activeContentTab,
      folderId: activeFolderId || null,
      mergedTargets: [],
    });
    setMergeProgId(selectedProgrammeId || '');
    setMergeIntakeId('');
    setMergeSubjectId('');
    setContentModalOpen(true);
  };

  // Add Target to Merged Targets list
  const handleAddMergedTarget = () => {
    if (!mergeSubjectId) {
      toast.error('Please select a target subject to merge');
      return;
    }
    const subNum = Number(mergeSubjectId);
    if (subNum === selectedSubjectId) {
      toast.error('This is already the primary subject of this content');
      return;
    }
    const already = (formData.mergedTargets || []).some((t) => t.subjectId === subNum);
    if (already) {
      toast.error('Subject is already added to merged targets');
      return;
    }

    const tProg = programmes.find((p) => p.id === Number(mergeProgId));
    const tIntake = intakes.find((i) => i.id === Number(mergeIntakeId));
    const tSub = subjects.find((s) => s.id === subNum);

    if (!tSub) {
      toast.error('Subject not found');
      return;
    }

    const newTarget = {
      programmeId: tProg?.id,
      programmeName: tProg?.name,
      intakeId: tIntake?.id,
      intakeName: tIntake?.name,
      subjectId: tSub.id,
      subjectName: tSub.name,
    };

    setFormData((prev) => ({
      ...prev,
      mergedTargets: [...(prev.mergedTargets || []), newTarget],
    }));
    toast.success(`Attached to ${tIntake?.name || 'Batch'} · ${tSub.name}`);
    setMergeSubjectId('');
  };

  const handleRemoveMergedTarget = (subId) => {
    setFormData((prev) => ({
      ...prev,
      mergedTargets: (prev.mergedTargets || []).filter((t) => t.subjectId !== subId),
    }));
  };

  // Active Objects Helpers
  const activeProgramme = programmes.find((p) => p.id === selectedProgrammeId);
  const activeIntake = intakes.find((i) => i.id === selectedIntakeId);
  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);
  const activeFolder = folders.find((f) => f.id === activeFolderId);
  const parentFolderOfActive = activeFolder?.parentId
    ? folders.find((f) => f.id === activeFolder.parentId)
    : null;

  const progYears = years.filter((y) => y.programmeId === selectedProgrammeId);
  const progIntakes = intakes.filter((i) => i.programmeId === selectedProgrammeId);

  const displayedIntakes =
    selectedYearId === 'all'
      ? progIntakes
      : selectedYearId === 'direct'
      ? progIntakes.filter((i) => !i.yearId && !i.isCommon)
      : progIntakes.filter((i) => i.yearId === selectedYearId || Boolean(i.isCommon));

  const directBatchesCount = progIntakes.filter((i) => !i.yearId && !i.isCommon).length;

  const filteredSubjects = subjects.filter(
    (s) =>
      s.intakeId === selectedIntakeId &&
      (s.type || 'theory') ===
        (activeIntake?.classType === 'paper_only' ? 'paper' : selectedStreamType)
  );

  const theorySubjectsCount = subjects.filter(
    (s) => s.intakeId === selectedIntakeId && (s.type || 'theory') === 'theory'
  ).length;

  const paperSubjectsCount = subjects.filter(
    (s) => s.intakeId === selectedIntakeId && s.type === 'paper'
  ).length;

  // Active Level Folders & Subfolders
  const currentLevelFolders = folders.filter((f) => {
    const matchesParent = activeFolderId === null ? !f.parentId : f.parentId === activeFolderId;
    const matchesType = f.contentType === 'all' || f.contentType === activeContentTab;
    return matchesParent && matchesType;
  });

  // Filtered contents: by tab, folder, and search query
  const filteredContents = useMemo(() => {
    return contents.filter((c) => {
      // Tab filter
      if (c.contentType !== activeContentTab) return false;
      // Folder filter: when inside a folder, show its items; when at root, show unfiled items (or all if searching)
      if (searchQuery.trim()) {
        // If searching, search across all items in current tab
        const q = searchQuery.toLowerCase();
        return (
          c.title?.toLowerCase().includes(q) ||
          c.description?.toLowerCase().includes(q) ||
          c.zoomMeetingId?.toLowerCase().includes(q) ||
          c.fileName?.toLowerCase().includes(q) ||
          String(c.date || '').toLowerCase().includes(q)
        );
      }
      if (activeFolderId) {
        return c.folderId === activeFolderId;
      } else {
        return !c.folderId || c.folderId === 0;
      }
    });
  }, [contents, activeContentTab, activeFolderId, searchQuery]);

  const recordingCount = contents.filter((c) => c.contentType === 'recording').length;
  const liveCount = contents.filter((c) => c.contentType === 'live').length;
  const pdfCount = contents.filter((c) => c.contentType === 'pdf').length;
  const testCount = contents.filter((c) => c.contentType === 'testRanking').length;

  // Total durations and marks calculators
  const mcqMins = (Number(formData.mcqDurationHours) || 0) * 60 + (Number(formData.mcqDurationMins) || 0);
  const essayMins = (Number(formData.essayDurationHours) || 0) * 60 + (Number(formData.essayDurationMins) || 0);
  const totalCombinedMins = mcqMins + essayMins;
  const totalCalcMarks = (Number(formData.mcqMarks) || 0) + (Number(formData.essayMarks) || 0);

  if (loading) {
    return (
      <div className="p-16 text-center text-[var(--mu)] text-sm flex flex-col items-center justify-center gap-3">
        <div className="w-8 h-8 rounded-full border-3 border-[#17B8AE] border-t-transparent animate-spin" />
        <span className="font-semibold">Loading Academic Content Studio…</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 p-1 max-w-[1500px] mx-auto animate-fade-in">
      {/* 1. TOP HEADER & NAVIGATION */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-[#F26A21]/15 text-[#F26A21] border border-[#F26A21]/25">
                <FolderOpen size={20} />
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-[var(--tx)] tracking-tight">
                Academic Content Studio (LMS Hub)
              </h1>
            </div>
            <p className="text-xs text-[var(--mu)] mt-0.5">
              Structured curriculum management: Academic Years ➔ Intakes ➔ Streams ➔ Content Folders ➔ Recordings, Live Classes, PDFs &amp; Island Ranking Tests.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* VIEW MODE TOGGLE BUTTONS */}
            <div className="p-1 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex items-center gap-1 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[var(--tile)] text-[var(--tx)] border border-[var(--line)] shadow-xs font-black'
                    : 'text-[var(--mu)] hover:text-[var(--tx)]'
                }`}
              >
                <LayoutGrid size={14} className={viewMode === 'grid' ? 'text-[#17B8AE]' : ''} />
                <span>Studio View</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode('diagram')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  viewMode === 'diagram'
                    ? 'bg-[#F26A21] text-white shadow-xs font-black'
                    : 'text-[var(--mu)] hover:text-[var(--tx)]'
                }`}
              >
                <Network size={14} />
                <span>Diagram Flow</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => navigate('/admin/academic')}
              className="px-3.5 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-[var(--tx)] hover:border-[#17B8AE] transition flex items-center gap-1.5 cursor-pointer"
            >
              <Compass size={14} className="text-[#17B8AE]" />
              <span>Courses &amp; Intakes Hub</span>
            </button>
          </div>
        </div>
      </div>

      {/* RENDER VIEW: DIAGRAM FLOW OR STUDIO GRID VIEW */}
      {viewMode === 'diagram' ? (
        <BentoContentDiagram
          programmes={programmes}
          years={years}
          intakes={intakes}
          subjects={subjects}
          folders={folders}
          activeFolderId={activeFolderId}
          setActiveFolderId={setActiveFolderId}
          openCreateFolder={openCreateFolder}
          openEditFolder={openEditFolder}
          setTargetFolderToDelete={setTargetFolderToDelete}
          setDeleteFolderModalOpen={setDeleteFolderModalOpen}
          contents={contents}
          loadingContents={loadingContents}
          selectedProgrammeId={selectedProgrammeId}
          selectedYearId={selectedYearId}
          selectedIntakeId={selectedIntakeId}
          selectedStreamType={selectedStreamType}
          selectedSubjectId={selectedSubjectId}
          activeContentTab={activeContentTab}
          handleSelectProgramme={handleSelectProgramme}
          handleSelectYear={handleSelectYear}
          handleSelectIntake={handleSelectIntake}
          handleSelectStream={handleSelectStream}
          setSelectedSubjectId={setSelectedSubjectId}
          setActiveContentTab={setActiveContentTab}
          openCreateModal={openCreateModal}
          openEditModal={openEditContent}
          setTargetContent={setTargetContent}
          setDeleteModalOpen={setDeleteModalOpen}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          displayLayout={displayLayout}
          setDisplayLayout={setDisplayLayout}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {/* 2. PROGRAMME SELECTOR */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {programmes.map((p) => {
              const isSelected = p.id === selectedProgrammeId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleSelectProgramme(p.id)}
                  className={`p-3.5 rounded-2xl border text-left cursor-pointer transition flex items-center gap-3 ${
                    isSelected
                      ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 shadow-sm ring-1 ring-[#17B8AE]/30'
                      : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#17B8AE]/50'
                  }`}
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${
                      isSelected
                        ? 'bg-[#17B8AE] text-[#0B0F14]'
                        : 'bg-[var(--tile2)] border border-[var(--line)]'
                    }`}
                  >
                    {p.logo || '🎓'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9.5px] uppercase font-bold text-[var(--mu)]">
                        {p.stream === 'maths'
                          ? 'Physical Science'
                          : p.stream === 'bio'
                          ? 'Biological'
                          : 'Custom'}
                      </span>
                      {(p.id === 38 || p.id === 39) && (
                        <span className="text-[9px] px-1 rounded bg-amber-400/20 text-amber-300 font-bold">
                          Core
                        </span>
                      )}
                    </div>
                    <h3 className="text-xs sm:text-sm font-black text-[var(--tx)] truncate mt-0.5">
                      {p.name}
                    </h3>
                  </div>
                </button>
              );
            })}
          </div>

          {/* 3. ACADEMIC YEARS HIERARCHY SELECTOR */}
          <div className="p-3.5 rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-xs flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase font-black text-[var(--mu)] tracking-wider flex items-center gap-1.5">
                <Calendar size={13} className="text-[#17B8AE]" />
                <span>Academic Years · {activeProgramme?.name}</span>
              </span>
              <span className="text-[11px] font-bold text-[var(--mu)]">
                {progYears.length} Academic {progYears.length === 1 ? 'Year' : 'Years'} Configured
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
              <button
                type="button"
                onClick={() => handleSelectYear('all')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                  selectedYearId === 'all'
                    ? 'bg-[var(--tx)] text-[var(--bg)] font-black shadow-xs'
                    : 'bg-[var(--tile2)] text-[var(--mu)] border border-[var(--line)] hover:text-[var(--tx)]'
                }`}
              >
                <Layers size={12} />
                <span>All Batches</span>
                <span className="text-[9.5px] px-1.5 py-0.2 rounded-md bg-black/10 font-extrabold">
                  {progIntakes.length}
                </span>
              </button>

              {progYears.map((yr) => {
                const isSelected = selectedYearId === yr.id;
                const count = progIntakes.filter((i) => i.yearId === yr.id || Boolean(i.isCommon)).length;
                return (
                  <button
                    key={yr.id}
                    type="button"
                    onClick={() => handleSelectYear(yr.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                      isSelected
                        ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 text-[var(--tx)] font-black shadow-xs'
                        : 'bg-[var(--tile2)] text-[var(--tx)] border border-[var(--line)] hover:border-[#17B8AE]/50'
                    }`}
                  >
                    <Calendar size={12} className={isSelected ? 'text-[#17B8AE]' : 'text-[var(--mu)]'} />
                    <span>{yr.title}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-[var(--tile)] border border-[var(--line)] text-[var(--mu)] font-semibold">
                      {yr.duration}
                    </span>
                    <span
                      className={`text-[9.5px] px-1.5 py-0.2 rounded-md font-extrabold ${
                        isSelected ? 'bg-[#17B8AE] text-[#0B0F14]' : 'bg-[var(--tile)] text-[var(--mu)]'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}

              {directBatchesCount > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelectYear('direct')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0 ${
                    selectedYearId === 'direct'
                      ? 'border-2 border-[#F26A21] bg-[#F26A21]/10 text-[var(--tx)] font-black shadow-xs'
                      : 'bg-[var(--tile2)] text-[var(--mu)] border border-[var(--line)] hover:text-[var(--tx)]'
                  }`}
                >
                  <Sparkles size={12} className={selectedYearId === 'direct' ? 'text-[#F26A21]' : 'text-[var(--mu)]'} />
                  <span>Direct / Standalone Batches</span>
                  <span className="text-[9.5px] px-1.5 py-0.2 rounded-md bg-[var(--tile)] text-[var(--mu)] font-extrabold">
                    {directBatchesCount}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* 4. INTAKE BATCHES */}
          <div className="p-3.5 rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-xs flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] uppercase font-black text-[var(--mu)] tracking-wider flex items-center gap-1.5">
                <Layers size={13} className="text-[#17B8AE]" />
                <span>
                  Intake Batches ·{' '}
                  {selectedYearId === 'all'
                    ? 'All Years'
                    : selectedYearId === 'direct'
                    ? 'Direct Batches'
                    : progYears.find((y) => y.id === selectedYearId)?.title || 'Year'}
                </span>
              </span>
              <span className="text-xs font-bold text-[var(--tx)]">
                {displayedIntakes.length} {displayedIntakes.length === 1 ? 'Batch' : 'Batches'} Available
              </span>
            </div>

            {displayedIntakes.length === 0 ? (
              <div className="p-4 text-center text-xs text-[var(--mu)] rounded-xl bg-[var(--tile2)] border border-dashed border-[var(--line)]">
                No intakes attached to this academic year yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {displayedIntakes.map((itk) => {
                  const isSelected = itk.id === selectedIntakeId;
                  const itkSubjectsCount = subjects.filter((s) => s.intakeId === itk.id).length;
                  return (
                    <button
                      key={itk.id}
                      type="button"
                      onClick={() => handleSelectIntake(itk.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition flex items-center justify-between gap-2.5 ${
                        isSelected
                          ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/5 shadow-xs'
                          : 'border-[var(--line)] bg-[var(--tile2)]/60 hover:border-[#17B8AE]/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center text-base shrink-0 ${
                            isSelected
                              ? 'bg-[#17B8AE]/15 border-[#17B8AE]/30 text-[#17B8AE]'
                              : 'bg-[var(--tile)] border-[var(--line)]'
                          }`}
                        >
                          {itk.logo || '🎓'}
                        </span>
                        <div className="min-w-0 flex-1">
                          <h4 className="text-xs font-bold text-[var(--tx)] leading-tight truncate">
                            {itk.name}
                          </h4>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span
                              className={`text-[8.5px] font-extrabold px-1.5 py-0.2 rounded ${
                                itk.classType === 'theory_only'
                                  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                                  : itk.classType === 'paper_only'
                                  ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                  : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              }`}
                            >
                              {itk.classType === 'theory_only'
                                ? 'Theory Only'
                                : itk.classType === 'paper_only'
                                ? 'Paper Class Only'
                                : 'Theory & Paper'}
                            </span>
                            {Boolean(itk.isCommon) ? (
                              <span className="text-[8.5px] font-black px-1.5 py-0.2 rounded bg-purple-500/15 text-purple-400 border border-purple-500/25">
                                Common
                              </span>
                            ) : itk.yearTitle ? (
                              <span className="text-[9.5px] text-[var(--mu)] truncate">
                                {itk.yearTitle}
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <span className="text-[9.5px] font-extrabold px-1.5 py-0.5 rounded bg-[var(--tile)] border border-[var(--line)] text-[var(--mu)] shrink-0">
                        {itkSubjectsCount} Subs
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 5. CONTENT STUDIO WORKSPACE (STREAM + SUBJECT + FOLDERS + CONTENT CARDS) */}
          {activeIntake && (
            <div className="flex flex-col gap-4">
              {/* STREAM SELECTOR */}
              {activeIntake.classType === 'both' ? (
                <div className="p-2.5 rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-xs flex items-center justify-between gap-3 flex-wrap">
                  <div className="p-1 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center gap-1 w-full sm:w-auto">
                    <button
                      type="button"
                      onClick={() => handleSelectStream('theory')}
                      className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
                        selectedStreamType === 'theory'
                          ? 'bg-[var(--tile)] text-[var(--tx)] border border-[var(--line)] shadow-xs'
                          : 'text-[var(--mu)] hover:text-[var(--tx)]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          selectedStreamType === 'theory' ? 'bg-[#17B8AE]' : 'bg-transparent'
                        }`}
                      />
                      <BookOpen
                        size={14}
                        className={selectedStreamType === 'theory' ? 'text-[#17B8AE]' : 'text-[var(--mu)]'}
                      />
                      <span>Theory Stream</span>
                      <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--tile2)] text-[var(--mu)] font-bold">
                        {theorySubjectsCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectStream('paper')}
                      className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer ${
                        selectedStreamType === 'paper'
                          ? 'bg-[var(--tile)] text-[var(--tx)] border border-[var(--line)] shadow-xs'
                          : 'text-[var(--mu)] hover:text-[var(--tx)]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          selectedStreamType === 'paper' ? 'bg-[#F26A21]' : 'bg-transparent'
                        }`}
                      />
                      <FileText
                        size={14}
                        className={selectedStreamType === 'paper' ? 'text-[#F26A21]' : 'text-[var(--mu)]'}
                      />
                      <span>Paper Class Stream</span>
                      <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--tile2)] text-[var(--mu)] font-bold">
                        {paperSubjectsCount}
                      </span>
                    </button>
                  </div>

                  <div className="text-[11px] text-[var(--mu)] hidden lg:flex items-center gap-1.5 px-3">
                    <Sparkles size={13} className="text-[#17B8AE]" />
                    <span>Isolated Content Studio: Theory materials and paper exams separated</span>
                  </div>
                </div>
              ) : (
                <div className="px-3.5 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs font-bold text-[var(--mu)] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
                  <span>
                    Dedicated Stream Mode:{' '}
                    <strong className="text-[var(--tx)]">
                      {activeIntake.classType === 'paper_only' ? 'Paper Class Only' : 'Theory Only'}
                    </strong>
                  </span>
                </div>
              )}

              {/* SUBJECT SELECTOR TABS */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
                {filteredSubjects.length === 0 ? (
                  <div className="text-xs text-[var(--mu)] p-3 rounded-xl bg-[var(--tile2)] border border-[var(--line)]">
                    No subjects created in this category yet. Click &quot;Manage Subjects&quot; in Courses &amp; Intakes.
                  </div>
                ) : (
                  filteredSubjects.map((sub) => {
                    const isSelected = sub.id === selectedSubjectId;
                    const subTotal =
                      Number(sub.recordingCount || 0) +
                      Number(sub.liveCount || 0) +
                      Number(sub.pdfCount || 0) +
                      Number(sub.testCount || 0);

                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setSelectedSubjectId(sub.id)}
                        className={`px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer transition flex items-center gap-2 shrink-0 shadow-xs ${
                          isSelected
                            ? 'border-[#17B8AE] bg-[#17B8AE] text-[#0B0F14] font-black'
                            : 'border-[var(--line)] bg-[var(--tile)] text-[var(--tx)] hover:border-[#17B8AE]/50'
                        }`}
                      >
                        <span>{sub.name}</span>
                        <span
                          className={`text-[9.5px] px-1.5 py-0.2 rounded font-extrabold ${
                            isSelected ? 'bg-black/20 text-[#0B0F14]' : 'bg-[var(--tile2)] text-[var(--mu)]'
                          }`}
                        >
                          {subTotal}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {/* 4 CONTENT TABS + SEARCH BAR + VIEW CONTROLS */}
              <div className="rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-xs overflow-hidden">
                {/* SUBTABS BAR */}
                <div className="p-3 border-b border-[var(--line)] bg-[var(--tile2)]/50 flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex-wrap">
                    {/* 01. Recordings */}
                    <button
                      type="button"
                      onClick={() => setActiveContentTab('recording')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        activeContentTab === 'recording'
                          ? 'bg-[var(--tile)] text-[var(--tx)] border border-[var(--line)] shadow-xs font-black'
                          : 'text-[var(--mu)] hover:text-[var(--tx)]'
                      }`}
                    >
                      <Tv
                        size={13}
                        className={activeContentTab === 'recording' ? 'text-[#17B8AE]' : 'text-[var(--mu)]'}
                      />
                      <span>01. Recordings</span>
                      <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--tile2)] text-[var(--mu)] font-bold">
                        {recordingCount}
                      </span>
                    </button>

                    {/* 02. Live Class */}
                    <button
                      type="button"
                      onClick={() => setActiveContentTab('live')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        activeContentTab === 'live'
                          ? 'bg-[var(--tile)] text-[var(--tx)] border border-[var(--line)] shadow-xs font-black'
                          : 'text-[var(--mu)] hover:text-[var(--tx)]'
                      }`}
                    >
                      <Radio
                        size={13}
                        className={activeContentTab === 'live' ? 'text-[#F26A21]' : 'text-[var(--mu)]'}
                      />
                      <span>02. Live Class</span>
                      <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--tile2)] text-[var(--mu)] font-bold">
                        {liveCount}
                      </span>
                    </button>

                    {/* 03. PDF Documents */}
                    <button
                      type="button"
                      onClick={() => setActiveContentTab('pdf')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        activeContentTab === 'pdf'
                          ? 'bg-[var(--tile)] text-[var(--tx)] border border-[var(--line)] shadow-xs font-black'
                          : 'text-[var(--mu)] hover:text-[var(--tx)]'
                      }`}
                    >
                      <FileText
                        size={13}
                        className={activeContentTab === 'pdf' ? 'text-cyan-400' : 'text-[var(--mu)]'}
                      />
                      <span>03. PDF Documents</span>
                      <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--tile2)] text-[var(--mu)] font-bold">
                        {pdfCount}
                      </span>
                    </button>

                    {/* 04. Ranking Tests */}
                    <button
                      type="button"
                      onClick={() => setActiveContentTab('testRanking')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                        activeContentTab === 'testRanking'
                          ? 'bg-[var(--tile)] text-[var(--tx)] border border-[var(--line)] shadow-xs font-black'
                          : 'text-[var(--mu)] hover:text-[var(--tx)]'
                      }`}
                    >
                      <Trophy
                        size={13}
                        className={activeContentTab === 'testRanking' ? 'text-amber-400' : 'text-[var(--mu)]'}
                      />
                      <span>04. Ranking Tests</span>
                      <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-[var(--tile2)] text-[var(--mu)] font-bold">
                        {testCount}
                      </span>
                    </button>
                  </div>

                  {/* ACTION BUTTONS (ADD FOLDER & ADD CONTENT) */}
                  <div className="flex items-center gap-2">
                    {selectedSubjectId && (
                      <>
                        <button
                          type="button"
                          onClick={() => openCreateFolder(activeFolderId)}
                          className="px-3 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] text-xs font-bold hover:border-[#17B8AE] transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                          title="Create a folder or subfolder here"
                        >
                          <FolderPlus size={14} className="text-[#17B8AE]" />
                          <span>+ New Folder</span>
                        </button>

                        <button
                          type="button"
                          onClick={openCreateModal}
                          className="px-3.5 py-1.5 rounded-xl bg-[#F26A21] text-white text-xs font-black hover:brightness-110 transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                        >
                          <Plus size={14} />
                          <span>
                            + Add{' '}
                            {activeContentTab === 'recording'
                              ? 'Recording'
                              : activeContentTab === 'live'
                              ? 'Live Class'
                              : activeContentTab === 'pdf'
                              ? 'PDF Document'
                              : 'Ranking Test'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* SEARCH BAR & VIEW SWITCHER TOOLBAR */}
                <div className="p-3 border-b border-[var(--line)] bg-[var(--tile)] flex items-center justify-between gap-3 flex-wrap">
                  {/* Search input */}
                  <div className="relative flex-1 min-w-[220px] max-w-md">
                    <Search
                      size={14}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mu)]"
                    />
                    <input
                      type="text"
                      placeholder={`Search in ${activeSubject?.name || 'contents'} (title, date, topic)...`}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] placeholder:text-[var(--mu)] focus:outline-none focus:border-[#17B8AE]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--mu)] hover:text-[var(--tx)] cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {searchQuery && (
                      <span className="text-[11px] font-bold text-[#17B8AE]">
                        {filteredContents.length} results found
                      </span>
                    )}

                    {/* Layout mode switcher: Grid vs Compact List */}
                    <div className="p-0.5 rounded-lg bg-[var(--tile2)] border border-[var(--line)] flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => setDisplayLayout('grid')}
                        className={`p-1.5 rounded-md transition cursor-pointer ${
                          displayLayout === 'grid'
                            ? 'bg-[var(--tile)] text-[#17B8AE] shadow-xs'
                            : 'text-[var(--mu)] hover:text-[var(--tx)]'
                        }`}
                        title="Grid View (with visual thumbnails)"
                      >
                        <LayoutGrid size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDisplayLayout('compact')}
                        className={`p-1.5 rounded-md transition cursor-pointer ${
                          displayLayout === 'compact'
                            ? 'bg-[var(--tile)] text-[#17B8AE] shadow-xs'
                            : 'text-[var(--mu)] hover:text-[var(--tx)]'
                        }`}
                        title="Compact List View (high density space saving)"
                      >
                        <List size={14} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* FOLDERS & SUBFOLDERS BREADCRUMB / EXPLORER BAR */}
                <div className="px-4 py-2.5 bg-[var(--tile2)]/40 border-b border-[var(--line)] flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--mu)] flex-wrap">
                    <button
                      type="button"
                      onClick={() => setActiveFolderId(null)}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg transition cursor-pointer ${
                        activeFolderId === null
                          ? 'bg-[var(--tile)] text-[#17B8AE] border border-[#17B8AE]/30 font-black'
                          : 'hover:text-[var(--tx)]'
                      }`}
                    >
                      <Folder size={13} />
                      <span>Root / Main Subject</span>
                    </button>

                    {parentFolderOfActive && (
                      <>
                        <ChevronRight size={12} className="text-[var(--mu)]/60" />
                        <button
                          type="button"
                          onClick={() => setActiveFolderId(parentFolderOfActive.id)}
                          className="px-2 py-1 rounded-lg hover:text-[var(--tx)] cursor-pointer"
                        >
                          {parentFolderOfActive.name}
                        </button>
                      </>
                    )}

                    {activeFolder && (
                      <>
                        <ChevronRight size={12} className="text-[var(--mu)]/60" />
                        <span className="px-2 py-1 rounded-lg bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/30 font-black flex items-center gap-1">
                          <FolderOpen size={12} />
                          <span>{activeFolder.name}</span>
                        </span>
                      </>
                    )}
                  </div>

                  {activeFolder && (
                    <button
                      type="button"
                      onClick={() => setActiveFolderId(activeFolder.parentId || null)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-[11px] font-bold text-[var(--tx)] hover:border-[#17B8AE] transition flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft size={12} />
                      <span>Back to Parent</span>
                    </button>
                  )}
                </div>

                {/* FOLDERS & SUBFOLDERS CARDS (IF ANY EXIST AT CURRENT LEVEL) */}
                {currentLevelFolders.length > 0 && !searchQuery && (
                  <div className="p-4 border-b border-[var(--line)] bg-[var(--tile2)]/20">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="text-[10px] uppercase font-bold text-[var(--mu)] tracking-wider flex items-center gap-1.5">
                        <Folder size={12} className="text-[#17B8AE]" />
                        <span>
                          {activeFolderId === null ? 'Content Folders' : 'Subfolders'} ({currentLevelFolders.length})
                        </span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
                      {currentLevelFolders.map((fld) => (
                        <div
                          key={fld.id}
                          className="p-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] hover:border-[#17B8AE]/60 transition flex items-center justify-between gap-2.5 group shadow-xs cursor-pointer"
                          onClick={() => setActiveFolderId(fld.id)}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                              style={{
                                backgroundColor: `${fld.color || '#17B8AE'}20`,
                                color: fld.color || '#17B8AE',
                                borderColor: `${fld.color || '#17B8AE'}40`,
                                borderWidth: '1px',
                              }}
                            >
                              <Folder size={16} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h5 className="text-xs font-bold text-[var(--tx)] truncate group-hover:text-[#17B8AE] transition">
                                {fld.name}
                              </h5>
                              <div className="flex items-center gap-1.5 text-[9.5px] text-[var(--mu)] mt-0.5">
                                <span>{fld.contentCount || 0} items</span>
                                {fld.subfolderCount > 0 && (
                                  <>
                                    <span>·</span>
                                    <span>{fld.subfolderCount} subfolders</span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <div
                            className="flex items-center gap-1 opacity-80 group-hover:opacity-100 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => openCreateFolder(fld.id)}
                              className="p-1 rounded hover:bg-[var(--tile2)] text-[var(--mu)] hover:text-[#17B8AE] transition cursor-pointer"
                              title="Add Subfolder"
                            >
                              <FolderPlus size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditFolder(fld)}
                              className="p-1 rounded hover:bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)] transition cursor-pointer"
                              title="Edit Folder"
                            >
                              <Edit2 size={11} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setTargetFolderToDelete(fld);
                                setDeleteFolderModalOpen(true);
                              }}
                              className="p-1 rounded hover:bg-red-500/10 text-red-400 transition cursor-pointer"
                              title="Delete Folder"
                            >
                              <Trash2 size={11} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* CONTENTS LIST CARDS / ROWS */}
                <div className="p-4">
                  {loadingContents ? (
                    <div className="p-10 text-center text-xs text-[var(--mu)] flex items-center justify-center gap-2">
                      <div className="w-4 h-4 rounded-full border-2 border-[#17B8AE] border-t-transparent animate-spin" />
                      <span>Loading contents for {activeSubject?.name}…</span>
                    </div>
                  ) : !selectedSubjectId ? (
                    <div className="p-10 text-center text-xs text-[var(--mu)]">
                      Please select a subject above to view and create curriculum contents.
                    </div>
                  ) : filteredContents.length === 0 ? (
                    <div className="p-10 text-center text-xs text-[var(--mu)] flex flex-col items-center justify-center gap-2.5">
                      <div className="w-12 h-12 rounded-2xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-[var(--mu)]">
                        {activeContentTab === 'recording' ? (
                          <Tv size={20} />
                        ) : activeContentTab === 'live' ? (
                          <Radio size={20} />
                        ) : activeContentTab === 'pdf' ? (
                          <FileText size={20} />
                        ) : (
                          <Trophy size={20} />
                        )}
                      </div>
                      <span>
                        {searchQuery
                          ? `No items found matching "${searchQuery}".`
                          : `No ${
                              activeContentTab === 'recording'
                                ? 'class recordings'
                                : activeContentTab === 'live'
                                ? 'live classes'
                                : activeContentTab === 'pdf'
                                ? 'PDF documents'
                                : 'ranking tests'
                            } in ${activeFolder ? `folder "${activeFolder.name}"` : 'root subject'}.`}
                      </span>
                      <button
                        type="button"
                        onClick={openCreateModal}
                        className="px-3.5 py-1.5 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold cursor-pointer hover:brightness-105 shadow-sm"
                      >
                        + Add First{' '}
                        {activeContentTab === 'recording'
                          ? 'Recording'
                          : activeContentTab === 'live'
                          ? 'Live Class'
                          : activeContentTab === 'pdf'
                          ? 'PDF Document'
                          : 'Test Paper'}
                      </button>
                    </div>
                  ) : displayLayout === 'compact' ? (
                    /* COMPACT LIST VIEW: HIGH-DENSITY SPACE-SAVING TABLE-STYLE ROWS */
                    <div className="flex flex-col gap-2">
                      {filteredContents.map((item) => {
                        const hasMerged =
                          Array.isArray(item.mergedTargets) && item.mergedTargets.length > 0;
                        const itemFolder = folders.find((f) => f.id === item.folderId);

                        return (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-xl bg-[var(--tile2)]/50 border border-[var(--line)] hover:border-[#17B8AE]/60 transition flex items-center justify-between gap-3 group shadow-xs"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              {/* Small Thumbnail Badge */}
                              <div className="w-14 h-10 rounded-lg overflow-hidden bg-[var(--tile)] border border-[var(--line)] shrink-0 relative flex items-center justify-center">
                                {item.thumbnail ? (
                                  <img
                                    src={item.thumbnail}
                                    alt={item.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <div
                                    className={`w-full h-full flex items-center justify-center text-xs ${
                                      item.contentType === 'recording'
                                        ? 'bg-[#17B8AE]/15 text-[#17B8AE]'
                                        : item.contentType === 'live'
                                        ? 'bg-[#F26A21]/15 text-[#F26A21]'
                                        : item.contentType === 'pdf'
                                        ? 'bg-cyan-500/15 text-cyan-400'
                                        : 'bg-amber-500/15 text-amber-400'
                                    }`}
                                  >
                                    {item.contentType === 'recording' ? (
                                      <Tv size={14} />
                                    ) : item.contentType === 'live' ? (
                                      <Radio size={14} />
                                    ) : item.contentType === 'pdf' ? (
                                      <FileText size={14} />
                                    ) : (
                                      <Trophy size={14} />
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-[var(--tile)] border border-[var(--line)] text-[var(--mu)]">
                                    #{item.itemOrder || 1}
                                  </span>
                                  <h4 className="text-xs font-bold text-[var(--tx)] truncate group-hover:text-[#17B8AE] transition">
                                    {item.title}
                                  </h4>
                                  {item.isFree ? (
                                    <span className="text-[8px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                      Free
                                    </span>
                                  ) : null}
                                </div>

                                <div className="flex items-center gap-2 mt-1 text-[10px] text-[var(--mu)] flex-wrap">
                                  {itemFolder && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-[var(--tile)] border border-[var(--line)] text-[9px] font-semibold text-[#17B8AE]">
                                      <Folder size={10} />
                                      <span>{itemFolder.name}</span>
                                    </span>
                                  )}
                                  <span>{item.date ? String(item.date).split('T')[0] : 'No Date'}</span>
                                  {item.contentType === 'live' && item.startTime && (
                                    <span>· {item.startTime} {item.endTime ? `- ${item.endTime}` : ''}</span>
                                  )}
                                  {item.contentType === 'recording' && item.zoomMeetingId && (
                                    <span>· ID: {item.zoomMeetingId}</span>
                                  )}
                                  {item.contentType === 'testRanking' && (
                                    <span>· {item.testCategory === 'weekly' ? 'Weekly' : 'Monthly'} ({item.questionCount || 0} Qs)</span>
                                  )}
                                  {hasMerged && (
                                    <span className="text-[#17B8AE] font-bold">
                                      · 🔗 Merged with {item.mergedTargets.length} batch(es)
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              {(item.videoUrl || item.youtubeUrl || item.vimeoUrl) && (
                                <a
                                  href={item.videoUrl || item.youtubeUrl || item.vimeoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1 rounded-lg bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25 hover:bg-[#17B8AE] hover:text-[#0B0F14] transition font-bold flex items-center gap-1 text-[11px]"
                                >
                                  <Play size={11} />
                                  <span>Play</span>
                                </a>
                              )}
                              {item.fileUrl && (
                                <a
                                  href={item.fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500 hover:text-slate-950 transition font-bold flex items-center gap-1 text-[11px]"
                                >
                                  <Download size={11} />
                                  <span>PDF</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditContent(item)}
                                className="p-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition cursor-pointer"
                                title="Edit"
                              >
                                <Edit2 size={12} />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setTargetContent(item);
                                  setDeleteModalOpen(true);
                                }}
                                className="p-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* GRID VIEW: STUNNING VISUAL THUMBNAIL CARDS */
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredContents.map((item) => {
                        const hasMerged =
                          Array.isArray(item.mergedTargets) && item.mergedTargets.length > 0;
                        const itemFolder = folders.find((f) => f.id === item.folderId);

                        return (
                          <div
                            key={item.id}
                            className="rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)] hover:border-[#17B8AE]/60 transition flex flex-col justify-between overflow-hidden group shadow-sm hover:shadow-md"
                          >
                            {/* TOP THUMBNAIL BANNER */}
                            <div className="relative w-full h-36 bg-[var(--tile)] overflow-hidden flex items-center justify-center border-b border-[var(--line)]">
                              {item.thumbnail ? (
                                <img
                                  src={item.thumbnail}
                                  alt={item.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div
                                  className={`w-full h-full flex flex-col items-center justify-center relative ${
                                    item.contentType === 'recording'
                                      ? 'bg-gradient-to-br from-[#17B8AE]/20 via-[#0B0F14]/60 to-[#17B8AE]/10 text-[#17B8AE]'
                                      : item.contentType === 'live'
                                      ? 'bg-gradient-to-br from-[#F26A21]/20 via-[#0B0F14]/60 to-[#F26A21]/10 text-[#F26A21]'
                                      : item.contentType === 'pdf'
                                      ? 'bg-gradient-to-br from-cyan-500/20 via-[#0B0F14]/60 to-cyan-500/10 text-cyan-400'
                                      : 'bg-gradient-to-br from-amber-500/20 via-[#0B0F14]/60 to-amber-500/10 text-amber-400'
                                  }`}
                                >
                                  {item.contentType === 'recording' ? (
                                    <Tv size={36} className="opacity-70 group-hover:scale-110 transition-transform" />
                                  ) : item.contentType === 'live' ? (
                                    <Radio size={36} className="opacity-70 group-hover:scale-110 transition-transform" />
                                  ) : item.contentType === 'pdf' ? (
                                    <FileText size={36} className="opacity-70 group-hover:scale-110 transition-transform" />
                                  ) : (
                                    <Trophy size={36} className="opacity-70 group-hover:scale-110 transition-transform" />
                                  )}
                                  <span className="text-[10px] font-black uppercase tracking-widest mt-1 opacity-70">
                                    {item.contentType === 'recording'
                                      ? 'Recording Studio'
                                      : item.contentType === 'live'
                                      ? 'Live Stream'
                                      : item.contentType === 'pdf'
                                      ? 'Lecture Document'
                                      : 'Assessment Paper'}
                                  </span>
                                </div>
                              )}

                              {/* Top Float Badges */}
                              <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                                <span className="text-[9px] font-black px-2 py-0.5 rounded-md bg-black/75 backdrop-blur-md text-white border border-white/10 shadow-xs">
                                  #{item.itemOrder || 1}
                                </span>
                                <span
                                  className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md backdrop-blur-md shadow-xs ${
                                    item.contentType === 'recording'
                                      ? 'bg-[#17B8AE]/85 text-[#0B0F14]'
                                      : item.contentType === 'live'
                                      ? 'bg-[#F26A21]/85 text-white'
                                      : item.contentType === 'pdf'
                                      ? 'bg-cyan-500/85 text-slate-950'
                                      : 'bg-amber-500/85 text-slate-950'
                                  }`}
                                >
                                  {item.contentType === 'recording'
                                    ? '📹 Recording'
                                    : item.contentType === 'live'
                                    ? '🔴 Live Class'
                                    : item.contentType === 'pdf'
                                    ? '📄 PDF'
                                    : '🏆 Test'}
                                </span>
                              </div>

                              <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                                {item.isFree ? (
                                  <span className="text-[8.5px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/90 text-white shadow-xs">
                                    FREE
                                  </span>
                                ) : null}
                              </div>

                              {/* Bottom Gradient Fade */}
                              <div className="absolute bottom-0 inset-x-0 h-8 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
                            </div>

                            {/* CARD CONTENT BODY */}
                            <div className="p-3.5 flex flex-col justify-between flex-1 gap-2.5">
                              <div>
                                {itemFolder && (
                                  <div className="flex items-center gap-1 text-[9.5px] font-bold text-[#17B8AE] mb-1">
                                    <Folder size={11} />
                                    <span>{itemFolder.name}</span>
                                  </div>
                                )}

                                <h4 className="text-xs sm:text-sm font-bold text-[var(--tx)] group-hover:text-[#17B8AE] transition leading-snug line-clamp-2">
                                  {item.title}
                                </h4>

                                {item.description && (
                                  <p className="text-[11px] text-[var(--mu)] mt-1 line-clamp-2 leading-relaxed">
                                    {item.description}
                                  </p>
                                )}

                                {/* Meta Pills */}
                                <div className="flex items-center gap-1.5 flex-wrap mt-2 text-[10px] text-[var(--mu)]">
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--tile)] border border-[var(--line)]">
                                    <Calendar size={10} className="text-[#17B8AE]" />
                                    <span>{item.date ? String(item.date).split('T')[0] : 'No Date'}</span>
                                  </span>

                                  {item.contentType === 'live' && item.startTime && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--tile)] border border-[var(--line)] font-semibold text-[var(--tx)]">
                                      <Clock size={10} className="text-[#F26A21]" />
                                      <span>{item.startTime}</span>
                                    </span>
                                  )}

                                  {item.contentType === 'recording' && item.zoomMeetingId && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--tile)] border border-[var(--line)] font-mono">
                                      ID: {item.zoomMeetingId}
                                    </span>
                                  )}

                                  {item.contentType === 'testRanking' && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--tile)] border border-[var(--line)] font-semibold text-amber-400">
                                      <Trophy size={10} />
                                      <span>{item.testCategory === 'weekly' ? 'Weekly' : 'Monthly'}</span>
                                    </span>
                                  )}
                                </div>

                                {/* Merged Badges */}
                                {hasMerged && (
                                  <div className="mt-2 pt-2 border-t border-[var(--line)]/60 flex flex-col gap-1">
                                    <div className="flex items-center gap-1 text-[9px] font-bold text-[#17B8AE]">
                                      <GitBranch size={10} />
                                      <span>Merged into {item.mergedTargets.length} batch(es):</span>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                      {item.mergedTargets.map((tgt, idx) => (
                                        <span
                                          key={idx}
                                          className="text-[8.5px] px-1.5 py-0.2 rounded bg-[var(--tile)] border border-[#17B8AE]/30 text-[var(--tx)]"
                                        >
                                          {tgt.intakeName || 'Batch'} · {tgt.subjectName}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Card Footer Actions */}
                              <div className="flex items-center justify-between pt-2.5 border-t border-[var(--line)] text-xs mt-2">
                                <div className="flex items-center gap-1 flex-wrap">
                                  {(item.videoUrl || item.youtubeUrl || item.vimeoUrl) && (
                                    <a
                                      href={item.videoUrl || item.youtubeUrl || item.vimeoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25 hover:bg-[#17B8AE] hover:text-[#0B0F14] transition font-bold flex items-center gap-1 text-[11px]"
                                    >
                                      <Play size={10} />
                                      <span>Play</span>
                                    </a>
                                  )}

                                  {item.fileUrl && (
                                    <a
                                      href={item.fileUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2.5 py-1 rounded-lg bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500 hover:text-slate-950 transition font-bold flex items-center gap-1 text-[11px]"
                                    >
                                      <Download size={10} />
                                      <span>PDF</span>
                                    </a>
                                  )}

                                  {item.contentType === 'testRanking' && item.markingSchemeUrl && (
                                    <a
                                      href={item.markingSchemeUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition font-bold flex items-center gap-1 text-[11px]"
                                    >
                                      <ExternalLink size={10} />
                                      <span>MS</span>
                                    </a>
                                  )}
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditContent(item)}
                                    className="p-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition cursor-pointer"
                                    title="Edit Content"
                                  >
                                    <Edit2 size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setTargetContent(item);
                                      setDeleteModalOpen(true);
                                    }}
                                    className="p-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                                    title="Delete Content"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* FOLDER & SUBFOLDER CREATE / EDIT MODAL */}
      {/* ========================================================================= */}
      {folderModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-5 text-[var(--tx)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#17B8AE]/20 text-[#17B8AE]">
                  <FolderPlus size={18} />
                </span>
                <div>
                  <h3 className="text-sm font-bold">
                    {folderForm.id ? 'Edit Folder' : folderForm.parentId ? 'Create Subfolder' : 'Create New Folder'}
                  </h3>
                  <span className="text-[10px] text-[var(--mu)]">
                    {activeSubject?.name} · {folderForm.parentId ? 'Nested Subfolder' : 'Root Folder'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveFolder} className="flex flex-col gap-3.5 mt-3.5">
              <div>
                <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Folder Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Unit 01 - Differentiation or Week 01"
                  value={folderForm.name}
                  onChange={(e) => setFolderForm({ ...folderForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Parent Folder (Select to create as Subfolder)
                </label>
                <select
                  value={folderForm.parentId || ''}
                  onChange={(e) =>
                    setFolderForm({
                      ...folderForm,
                      parentId: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)]"
                >
                  <option value="">Root Level (No Parent)</option>
                  {folders
                    .filter((f) => f.id !== folderForm.id) // Can't be parent of itself
                    .map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.parentId ? '  ↳ ' : '📁 '} {f.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Folder Color Accent
                </label>
                <div className="flex items-center gap-2">
                  {['#17B8AE', '#F26A21', '#3B82F6', '#8B5CF6', '#10B981', '#F59E0B'].map((clr) => (
                    <button
                      key={clr}
                      type="button"
                      onClick={() => setFolderForm({ ...folderForm, color: clr })}
                      className={`w-7 h-7 rounded-lg transition border cursor-pointer ${
                        folderForm.color === clr
                          ? 'ring-2 ring-white scale-110'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: clr, borderColor: `${clr}80` }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-sm"
                >
                  {folderForm.id ? 'Save Changes' : 'Create Folder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* DELETE FOLDER CONFIRMATION MODAL */}
      {/* ========================================================================= */}
      {deleteFolderModalOpen && targetFolderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-5 text-[var(--tx)] text-center flex flex-col items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center">
              <Trash2 size={22} />
            </div>
            <div>
              <h3 className="text-sm font-bold">Delete Folder</h3>
              <p className="text-xs text-[var(--mu)] mt-1">
                Are you sure you want to delete &quot;{targetFolderToDelete.name}&quot;? Contents will be unfiled to the root subject.
              </p>
            </div>
            <div className="flex items-center gap-2.5 w-full mt-1">
              <button
                type="button"
                onClick={() => setDeleteFolderModalOpen(false)}
                className="flex-1 py-1.5 rounded-xl text-xs font-bold bg-[var(--tile2)] text-[var(--tx)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteFolder}
                className="flex-1 py-1.5 rounded-xl text-xs font-bold bg-red-500 text-white hover:bg-red-600 cursor-pointer shadow-md"
              >
                Delete Folder
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* CREATE / EDIT CONTENT MODAL (WITH FOLDER SELECTION, 4 TYPES & MERGE TARGETS) */}
      {/* ========================================================================= */}
      {(contentModalOpen || editModalOpen) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-5 sm:p-6 text-[var(--tx)] max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#F26A21]/20 text-[#F26A21]">
                  {formData.contentType === 'recording' ? (
                    <Tv size={18} />
                  ) : formData.contentType === 'live' ? (
                    <Radio size={18} />
                  ) : formData.contentType === 'pdf' ? (
                    <FileText size={18} />
                  ) : (
                    <Trophy size={18} />
                  )}
                </span>
                <div>
                  <h3 className="text-base font-bold">
                    {contentModalOpen
                      ? `Add New ${
                          formData.contentType === 'recording'
                            ? 'Class Recording'
                            : formData.contentType === 'live'
                            ? 'Live Class'
                            : formData.contentType === 'pdf'
                            ? 'PDF Document'
                            : 'Ranking Test'
                        }`
                      : `Edit Content #${targetContent?.id}`}
                  </h3>
                  <span className="text-[11px] text-[var(--mu)]">
                    {activeSubject?.name} · {selectedStreamType === 'paper' ? 'Paper Class' : 'Theory'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setContentModalOpen(false);
                  setEditModalOpen(false);
                }}
                className="p-1.5 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={contentModalOpen ? handleCreateContent : handleUpdateContent}
              className="flex flex-col gap-4 mt-4"
            >
              {/* 4 CONTENT TYPE SELECTOR BUTTONS */}
              <div>
                <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Content Type *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'recording', label: '01. Recordings', icon: Tv },
                    { id: 'live', label: '02. Live Class', icon: Radio },
                    { id: 'pdf', label: '03. PDF Documents', icon: FileText },
                    { id: 'testRanking', label: '04. Ranking Tests', icon: Trophy },
                  ].map((ct) => {
                    const IconComp = ct.icon;
                    const isActive = formData.contentType === ct.id;
                    return (
                      <button
                        key={ct.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, contentType: ct.id })}
                        className={`p-2.5 rounded-xl border text-center cursor-pointer transition flex flex-col items-center gap-1 ${
                          isActive
                            ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/15 text-[#17B8AE] font-black'
                            : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)]'
                        }`}
                      >
                        <IconComp size={16} />
                        <span className="text-xs">{ct.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TARGET FOLDER / SUBFOLDER SELECTION */}
              <div>
                <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Target Content Folder / Subfolder
                </label>
                <select
                  value={formData.folderId || ''}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      folderId: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)]"
                >
                  <option value="">Root Level (Unfiled / Subject Root)</option>
                  {folders.map((fld) => (
                    <option key={fld.id} value={fld.id}>
                      {fld.parentId ? '  ↳ 📁 ' : '📁 '} {fld.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* COMMON TITLE & DISPLAY ORDER */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter descriptive title…"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Display Order *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.itemOrder}
                    onChange={(e) =>
                      setFormData({ ...formData, itemOrder: Number(e.target.value) || 1 })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>
              </div>

              {/* ========================================================================= */}
              {/* SPECIFIC FORM TYPE 01: RECORDINGS */}
              {/* ========================================================================= */}
              {formData.contentType === 'recording' && (
                <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)]">
                  <div>
                    <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      URL Link *
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://zoom.us/rec/play/... or direct video link"
                      value={formData.videoUrl}
                      onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        YouTube Link (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={formData.youtubeUrl}
                        onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Vimeo Link (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://vimeo.com/..."
                        value={formData.vimeoUrl}
                        onChange={(e) => setFormData({ ...formData, vimeoUrl: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Meeting ID
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 987 3030 1907"
                        value={formData.zoomMeetingId}
                        onChange={(e) =>
                          setFormData({ ...formData, zoomMeetingId: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Date
                      </label>
                      <input
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Thumbnail Image (Optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] cursor-pointer flex items-center gap-1.5 transition">
                        <Upload size={13} className="text-[#17B8AE]" />
                        <span>Upload Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading}
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'thumbnail')}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Or Image URL"
                        value={formData.thumbnail}
                        onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isFree}
                        onChange={(e) => setFormData({ ...formData, isFree: e.target.checked })}
                        className="rounded accent-[#17B8AE]"
                      />
                      <span>Mark as Free Content (Open for all)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* SPECIFIC FORM TYPE 02: LIVE CLASS */}
              {/* ========================================================================= */}
              {formData.contentType === 'live' && (
                <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)]">
                  <div>
                    <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      URL Link * (Zoom Meeting / Live URL)
                    </label>
                    <input
                      type="url"
                      required
                      placeholder="https://zoom.us/j/2160226997?pwd=..."
                      value={formData.videoUrl}
                      onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        YouTube Link (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://www.youtube.com/watch?v=..."
                        value={formData.youtubeUrl}
                        onChange={(e) => setFormData({ ...formData, youtubeUrl: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Vimeo Link (Optional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://vimeo.com/..."
                        value={formData.vimeoUrl}
                        onChange={(e) => setFormData({ ...formData, vimeoUrl: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Date
                      </label>
                      <input
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Start Time
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 08:00 PM"
                        value={formData.startTime}
                        onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        End Time
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 10:00 PM"
                        value={formData.endTime}
                        onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Thumbnail Image (Optional)
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] hover:border-[#F26A21] text-xs font-bold text-[var(--tx)] cursor-pointer flex items-center gap-1.5 transition">
                        <Upload size={13} className="text-[#F26A21]" />
                        <span>Upload Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploading}
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'thumbnail')}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Or Image URL"
                        value={formData.thumbnail}
                        onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.autoDeleteLink}
                        onChange={(e) =>
                          setFormData({ ...formData, autoDeleteLink: e.target.checked })
                        }
                        className="rounded accent-[#F26A21]"
                      />
                      <span>Enable Auto Delete Link</span>
                    </label>

                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isFree}
                        onChange={(e) => setFormData({ ...formData, isFree: e.target.checked })}
                        className="rounded accent-[#17B8AE]"
                      />
                      <span>Mark as Free Content (Open for all)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* SPECIFIC FORM TYPE 03: PDF DOCUMENTS */}
              {/* ========================================================================= */}
              {formData.contentType === 'pdf' && (
                <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)]">
                  <div>
                    <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Document File Upload (PDF, DOC) *
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="px-3.5 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] hover:border-cyan-400 text-xs font-bold text-[var(--tx)] cursor-pointer flex items-center gap-1.5 transition">
                        <Upload size={13} className="text-cyan-400" />
                        <span>Upload Document</span>
                        <input
                          type="file"
                          accept=".pdf,.doc,.docx"
                          disabled={uploading}
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'fileUrl')}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Or PDF File URL"
                        value={formData.fileUrl}
                        onChange={(e) => setFormData({ ...formData, fileUrl: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Date / Month Tag
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. May 2026 or 2026-11-22"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Thumbnail Image (Optional)
                      </label>
                      <div className="flex items-center gap-2">
                        <label className="px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] cursor-pointer flex items-center gap-1.5 transition">
                          <Upload size={13} className="text-[#17B8AE]" />
                          <span>Image</span>
                          <input
                            type="file"
                            accept="image/*"
                            disabled={uploading}
                            className="hidden"
                            onChange={(e) => handleFileUpload(e, 'thumbnail')}
                          />
                        </label>
                        <input
                          type="text"
                          placeholder="Thumbnail URL"
                          value={formData.thumbnail}
                          onChange={(e) =>
                            setFormData({ ...formData, thumbnail: e.target.value })
                          }
                          className="flex-1 px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-2">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isFree}
                        onChange={(e) => setFormData({ ...formData, isFree: e.target.checked })}
                        className="rounded accent-[#17B8AE]"
                      />
                      <span>Mark as Free Content (Open for all)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* SPECIFIC FORM TYPE 04: RANKING TESTS */}
              {/* ========================================================================= */}
              {formData.contentType === 'testRanking' && (
                <div className="flex flex-col gap-4 p-4 rounded-2xl bg-[var(--tile2)]/60 border border-[var(--line)]">
                  {/* Badge & Folder */}
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs font-black">
                      <Trophy size={14} />
                      <span>🏆 Test Ranking</span>
                    </span>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-[var(--mu)] uppercase">Target Folder:</span>
                      <input
                        type="text"
                        value={formData.targetFolder}
                        onChange={(e) => setFormData({ ...formData, targetFolder: e.target.value })}
                        className="px-2.5 py-1 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  {/* Master Question Paper PDF */}
                  <div>
                    <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Structure / Essay Master Question Paper (PDF) *
                    </label>
                    <p className="text-[10px] text-[var(--mu)] mb-1.5">
                      Upload the question paper PDF. Students will view this in split-view to write answers and upload answer sheets.
                    </p>
                    <div className="flex items-center gap-2">
                      <label className="px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] hover:border-amber-400 text-xs font-bold text-[var(--tx)] cursor-pointer flex items-center gap-1.5 transition">
                        <Upload size={13} className="text-amber-400" />
                        <span>Upload PDF</span>
                        <input
                          type="file"
                          accept=".pdf"
                          disabled={uploading}
                          className="hidden"
                          onChange={(e) => handleFileUpload(e, 'fileUrl')}
                        />
                      </label>
                      <input
                        type="text"
                        placeholder="Question paper PDF URL"
                        value={formData.fileUrl}
                        onChange={(e) => setFormData({ ...formData, fileUrl: e.target.value })}
                        className="flex-1 px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  {/* Total Questions count & Date */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Total Questions Count *
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={formData.questionCount}
                        onChange={(e) =>
                          setFormData({ ...formData, questionCount: Number(e.target.value) || 4 })
                        }
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                      <span className="text-[9.5px] text-[var(--mu)]">
                        Paper Guiders will award marks question-by-question based on this count.
                      </span>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                    </div>
                  </div>

                  {/* 1. Test Category & Candidates */}
                  <div className="p-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex flex-col gap-2.5">
                    <span className="text-[10.5px] font-black uppercase text-[var(--tx)] tracking-wide">
                      1. Test Category (Ranking Pool) *
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, testCategory: 'weekly' })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                          formData.testCategory === 'weekly'
                            ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 shadow-xs'
                            : 'border-[var(--line)] bg-[var(--tile2)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-xs text-[var(--tx)]">
                          <span>⚡</span>
                          <span>Weekly Test</span>
                        </div>
                        <p className="text-[10px] text-[var(--mu)] mt-0.5">
                          Standard weekly syllabus assessment paper.
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, testCategory: 'monthly' })}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition ${
                          formData.testCategory === 'monthly'
                            ? 'border-2 border-amber-400 bg-amber-400/10 shadow-xs'
                            : 'border-[var(--line)] bg-[var(--tile2)]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-xs text-amber-400">
                          <span>🏆</span>
                          <span>Monthly Test</span>
                        </div>
                        <p className="text-[10px] text-[var(--mu)] mt-0.5">
                          Major monthly milestone exam. Automatically published to Monthly Leaderboard.
                        </p>
                      </button>
                    </div>

                    <div className="mt-1">
                      <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                        Total Official Candidates (Staff Count) (Optional)
                      </label>
                      <input
                        type="number"
                        placeholder="100"
                        value={formData.officialCandidatesCount}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            officialCandidatesCount: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full px-3 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)]"
                      />
                      <span className="text-[9.5px] text-[var(--mu)]">
                        Students will see: Rank #X of {formData.officialCandidatesCount || '100'} Candidates.
                      </span>
                    </div>
                  </div>

                  {/* 2. Test Format */}
                  <div className="p-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex flex-col gap-2.5">
                    <span className="text-[10.5px] font-black uppercase text-[var(--tx)] tracking-wide">
                      2. Test Format *
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {[
                        {
                          id: 'structure_essay',
                          title: 'Structure Essay Only',
                          desc: 'Download/view PDF, write on paper, upload answer sheets for lecturer evaluation.',
                        },
                        {
                          id: 'both',
                          title: 'MCQ + Structured Both',
                          desc: 'Complete exam with Part 1 (Online MCQs) and Part 2 (Structured Essay PDF upload).',
                        },
                        {
                          id: 'mcq_only',
                          title: 'MCQ Only',
                          desc: 'Interactive online questions with option choices. Automatically marked.',
                        },
                      ].map((fmt) => (
                        <button
                          key={fmt.id}
                          type="button"
                          onClick={() => setFormData({ ...formData, testFormat: fmt.id })}
                          className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                            formData.testFormat === fmt.id
                              ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 font-bold'
                              : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)]'
                          }`}
                        >
                          <div className="text-xs text-[var(--tx)] font-bold">{fmt.title}</div>
                          <div className="text-[9px] text-[var(--mu)] mt-0.5">{fmt.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 3. Schedule & Timer Mode */}
                  <div className="p-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex flex-col gap-2.5">
                    <span className="text-[10.5px] font-black uppercase text-[var(--tx)] tracking-wide">
                      3. Execution Schedule &amp; Timer Mode *
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, executionMode: 'flexible' })}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                          formData.executionMode === 'flexible'
                            ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10'
                            : 'border-[var(--line)] bg-[var(--tile2)]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[var(--tx)]">Flexible Start (Individual Countdown)</div>
                        <div className="text-[9.5px] text-[var(--mu)] mt-0.5">
                          Students start at any convenient time. Countdown starts immediately.
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, executionMode: 'scheduled' })}
                        className={`p-2.5 rounded-xl border text-left cursor-pointer transition ${
                          formData.executionMode === 'scheduled'
                            ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10'
                            : 'border-[var(--line)] bg-[var(--tile2)]'
                        }`}
                      >
                        <div className="text-xs font-bold text-[var(--tx)]">Scheduled Start (Synchronized Time)</div>
                        <div className="text-[9.5px] text-[var(--mu)] mt-0.5">
                          Synchronized countdown to exact date &amp; time. Everyone starts at the same moment.
                        </div>
                      </button>
                    </div>

                    <div className="mt-1">
                      <span className="text-[10px] font-bold text-[var(--mu)] uppercase block mb-1">
                        Flexible Test Availability Window *
                      </span>
                      <div className="grid grid-cols-2 gap-2 mb-2">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, availabilityWindow: 'single_day' })}
                          className={`p-2 rounded-lg border text-xs font-bold text-center cursor-pointer ${
                            formData.availabilityWindow === 'single_day'
                              ? 'border-[#17B8AE] bg-[#17B8AE]/15 text-[#17B8AE]'
                              : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)]'
                          }`}
                        >
                          Single Day (Standard)
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, availabilityWindow: 'date_range' })}
                          className={`p-2 rounded-lg border text-xs font-bold text-center cursor-pointer ${
                            formData.availabilityWindow === 'date_range'
                              ? 'border-[#17B8AE] bg-[#17B8AE]/15 text-[#17B8AE]'
                              : 'border-[var(--line)] bg-[var(--tile2)] text-[var(--mu)]'
                          }`}
                        >
                          Date Range (Multiple Days)
                        </button>
                      </div>

                      {formData.availabilityWindow === 'date_range' && (
                        <div className="grid grid-cols-2 gap-2 p-2 rounded-lg bg-[var(--tile2)] border border-[var(--line)]">
                          <div>
                            <span className="text-[9.5px] text-[var(--mu)] block">Start Date:</span>
                            <input
                              type="date"
                              value={formData.windowStartDate}
                              onChange={(e) =>
                                setFormData({ ...formData, windowStartDate: e.target.value })
                              }
                              className="w-full px-2 py-1 rounded bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                            />
                          </div>
                          <div>
                            <span className="text-[9.5px] text-[var(--mu)] block">End Date:</span>
                            <input
                              type="date"
                              value={formData.windowEndDate}
                              onChange={(e) =>
                                setFormData({ ...formData, windowEndDate: e.target.value })
                              }
                              className="w-full px-2 py-1 rounded bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 4. Exam Durations */}
                  <div className="p-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[10.5px] font-black uppercase text-[var(--tx)] tracking-wide">
                        4. Exam Durations (Part 1 &amp; Part 2) *
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/30">
                        Total: {totalCombinedMins} Mins ({Math.floor(totalCombinedMins / 60)}h {totalCombinedMins % 60}m)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-2.5 rounded-lg bg-[var(--tile2)] border border-[var(--line)]">
                        <span className="text-[10px] font-bold text-[var(--tx)] block mb-1">
                          Part 1 (MCQ) Duration ({mcqMins} Mins)
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[9px] text-[var(--mu)]">Hours:</span>
                            <input
                              type="number"
                              min="0"
                              value={formData.mcqDurationHours}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  mcqDurationHours: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                            />
                          </div>
                          <div>
                            <span className="text-[9px] text-[var(--mu)]">Minutes:</span>
                            <input
                              type="number"
                              min="0"
                              max="59"
                              value={formData.mcqDurationMins}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  mcqDurationMins: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-[var(--tile2)] border border-[var(--line)]">
                        <span className="text-[10px] font-bold text-[var(--tx)] block mb-1">
                          Part 2 (Structured Essay) Duration ({essayMins} Mins)
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <span className="text-[9px] text-[var(--mu)]">Hours:</span>
                            <input
                              type="number"
                              min="0"
                              value={formData.essayDurationHours}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  essayDurationHours: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                            />
                          </div>
                          <div>
                            <span className="text-[9px] text-[var(--mu)]">Minutes:</span>
                            <input
                              type="number"
                              min="0"
                              max="59"
                              value={formData.essayDurationMins}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  essayDurationMins: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                      <div>
                        <label className="text-[10px] font-bold text-[var(--mu)] block mb-0.5">
                          ☕ Break Between MCQ &amp; Essay (Mins) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.breakDurationMins}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              breakDurationMins: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-[var(--mu)] block mb-0.5">
                          📤 Dedicated Upload Window (Part 2) (Mins) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.uploadBufferMins}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              uploadBufferMins: Number(e.target.value) || 0,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 5. Marks Configuration */}
                  <div className="p-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10.5px] font-black uppercase text-[var(--tx)] tracking-wide">
                        5. Marks Configuration (Breakdown) *
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                        Total Combined Marks: {totalCalcMarks}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[10px] font-bold text-[var(--mu)] block mb-0.5">
                          Part 1 (MCQ) Marks
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.mcqMarks}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setFormData({
                              ...formData,
                              mcqMarks: val,
                              totalMarks: val + (Number(formData.essayMarks) || 0),
                            });
                          }}
                          className="w-full px-3 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)]"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-[var(--mu)] block mb-0.5">
                          Part 2 (Essay) Marks
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.essayMarks}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 0;
                            setFormData({
                              ...formData,
                              essayMarks: val,
                              totalMarks: (Number(formData.mcqMarks) || 0) + val,
                            });
                          }}
                          className="w-full px-3 py-1.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)]"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 6. Grade Boundaries & Criteria */}
                  <div className="p-3 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex flex-col gap-2">
                    <span className="text-[10.5px] font-black uppercase text-[var(--tx)] tracking-wide">
                      6. Grade Boundaries &amp; Assessment Criteria
                    </span>
                    <div className="grid grid-cols-5 gap-2">
                      {(formData.gradeBoundaries || []).map((gb) => (
                        <div
                          key={gb.grade}
                          className="p-2 rounded-lg bg-[var(--tile2)] border border-[var(--line)] text-center flex flex-col gap-1"
                        >
                          <span className="text-xs font-black text-[#17B8AE]">{gb.grade}</span>
                          <span className="text-[9.5px] text-[var(--mu)]">
                            {gb.minMarks} - {gb.maxMarks}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Instructions for Students */}
                  <div>
                    <label className="text-[10px] font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                      Instructions for Students
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Special exam rules, required tools, submission guidelines…"
                      value={formData.instructions}
                      onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                    />
                  </div>

                  <div className="pt-1">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.isFree}
                        onChange={(e) => setFormData({ ...formData, isFree: e.target.checked })}
                        className="rounded accent-[#17B8AE]"
                      />
                      <span>Mark as Free Content (Open for all)</span>
                    </label>
                  </div>
                </div>
              )}

              {/* ========================================================================= */}
              {/* CROSS-ATTACH / MULTI-BATCH MERGE SECTION */}
              {/* ========================================================================= */}
              <div className="p-3.5 rounded-2xl bg-[var(--tile2)]/80 border border-[#17B8AE]/30 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#17B8AE]">
                    <GitBranch size={15} />
                    <span>Cross-Attach &amp; Merge Targets (Multi-Batch Sharing)</span>
                  </div>
                  <span className="text-[10px] text-[var(--mu)]">
                    {(formData.mergedTargets || []).length} Attached
                  </span>
                </div>

                <p className="text-[10.5px] text-[var(--mu)] leading-relaxed">
                  Share this content across multiple Academic Years, Intakes, and Subjects so students in all attached batches can access it without duplicate uploads.
                </p>

                {(formData.mergedTargets || []).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 p-2 rounded-xl bg-[var(--tile)] border border-[var(--line)]">
                    {formData.mergedTargets.map((tgt) => (
                      <span
                        key={tgt.subjectId}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[var(--tile2)] border border-[#17B8AE]/40 text-xs text-[var(--tx)]"
                      >
                        <span className="font-semibold">{tgt.intakeName || 'Batch'}</span>
                        <span className="text-[var(--mu)]">➔</span>
                        <strong className="text-[#17B8AE]">{tgt.subjectName}</strong>
                        <button
                          type="button"
                          onClick={() => handleRemoveMergedTarget(tgt.subjectId)}
                          className="hover:text-red-400 cursor-pointer ml-1 text-[var(--mu)]"
                          title="Remove target"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {/* Add new target picker */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                  <div>
                    <label className="text-[9.5px] font-bold text-[var(--mu)] block mb-0.5">Programme:</label>
                    <select
                      value={mergeProgId}
                      onChange={(e) => {
                        setMergeProgId(e.target.value);
                        setMergeIntakeId('');
                        setMergeSubjectId('');
                      }}
                      className="w-full px-2 py-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)]"
                    >
                      <option value="">Select Programme</option>
                      {programmes.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[9.5px] font-bold text-[var(--mu)] block mb-0.5">Intake Batch:</label>
                    <select
                      value={mergeIntakeId}
                      disabled={!mergeProgId}
                      onChange={(e) => {
                        setMergeIntakeId(e.target.value);
                        setMergeSubjectId('');
                      }}
                      className="w-full px-2 py-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)] disabled:opacity-50"
                    >
                      <option value="">Select Intake</option>
                      {intakes
                        .filter((i) => i.programmeId === Number(mergeProgId))
                        .map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[9.5px] font-bold text-[var(--mu)] block mb-0.5">Target Subject:</label>
                    <select
                      value={mergeSubjectId}
                      disabled={!mergeIntakeId}
                      onChange={(e) => setMergeSubjectId(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-xs text-[var(--tx)] disabled:opacity-50"
                    >
                      <option value="">Select Subject</option>
                      {subjects
                        .filter((s) => s.intakeId === Number(mergeIntakeId))
                        .map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.type || 'theory'})
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={handleAddMergedTarget}
                      disabled={!mergeSubjectId}
                      className="w-full py-1.5 rounded-lg bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 transition cursor-pointer disabled:opacity-40"
                    >
                      + Attach Target
                    </button>
                  </div>
                </div>
              </div>

              {/* MODAL ACTION BUTTONS */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => {
                    setContentModalOpen(false);
                    setEditModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#F26A21] text-white text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  {contentModalOpen ? 'Create Content Item' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONTENT MODAL */}
      {deleteModalOpen && targetContent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] text-center flex flex-col items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center">
              <Trash2 size={24} />
            </div>
            <div>
              <h3 className="text-base font-bold">Delete Content Item</h3>
              <p className="text-xs text-[var(--mu)] mt-1">
                Are you sure you want to permanently delete &quot;{targetContent.title}&quot;?
              </p>
            </div>
            <div className="flex items-center gap-3 w-full">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 py-2 rounded-xl text-xs font-bold bg-[var(--tile2)] text-[var(--tx)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteContent}
                className="flex-1 py-2 rounded-xl text-xs font-bold bg-red-500 text-white hover:bg-red-600 cursor-pointer shadow-md"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
