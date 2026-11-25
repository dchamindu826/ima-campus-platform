import React, { useState, useMemo } from 'react';
import {
  FolderOpen,
  Folder,
  FolderPlus,
  Calendar,
  Layers,
  BookOpen,
  FileText,
  Video,
  Trophy,
  Plus,
  Play,
  Download,
  ExternalLink,
  Edit2,
  Trash2,
  Clock,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  FileCheck,
  User,
  Radio,
  Tv,
  Share2,
  Link2,
  GitBranch,
  Search,
  LayoutGrid,
  List,
  X,
} from 'lucide-react';

export default function BentoContentDiagram({
  programmes,
  years,
  intakes,
  subjects,
  folders = [],
  activeFolderId,
  setActiveFolderId,
  openCreateFolder,
  openEditFolder,
  setTargetFolderToDelete,
  setDeleteFolderModalOpen,
  contents,
  loadingContents,
  selectedProgrammeId,
  selectedYearId,
  selectedIntakeId,
  selectedStreamType,
  selectedSubjectId,
  activeContentTab,
  handleSelectProgramme,
  handleSelectYear,
  handleSelectIntake,
  handleSelectStream,
  setSelectedSubjectId,
  setActiveContentTab,
  openCreateModal,
  openEditModal,
  setTargetContent,
  setDeleteModalOpen,
  searchQuery,
  setSearchQuery,
  displayLayout,
  setDisplayLayout,
}) {
  const [expandedBranches, setExpandedBranches] = useState({});

  const toggleBranch = (id) => {
    setExpandedBranches((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Current Active Objects
  const activeProg = programmes.find((p) => p.id === selectedProgrammeId);
  const progYears = years.filter((y) => y.programmeId === selectedProgrammeId);
  const progIntakes = intakes.filter((i) => i.programmeId === selectedProgrammeId);

  const displayedIntakes =
    selectedYearId === 'all'
      ? progIntakes
      : selectedYearId === 'direct'
      ? progIntakes.filter((i) => !i.yearId && !i.isCommon)
      : progIntakes.filter((i) => i.yearId === selectedYearId || Boolean(i.isCommon));

  const directBatchesCount = progIntakes.filter((i) => !i.yearId && !i.isCommon).length;

  const activeIntake = intakes.find((i) => i.id === selectedIntakeId);

  const theorySubs = subjects.filter(
    (s) => s.intakeId === selectedIntakeId && (s.type || 'theory') === 'theory'
  );
  const paperSubs = subjects.filter(
    (s) => s.intakeId === selectedIntakeId && s.type === 'paper'
  );

  const streamSubjects =
    selectedStreamType === 'paper' ? paperSubs : theorySubs;

  const activeSubject = subjects.find((s) => s.id === selectedSubjectId);
  const activeYear = years.find((y) => y.id === selectedYearId);
  const activeFolder = folders.find((f) => f.id === activeFolderId);
  const parentFolderOfActive = activeFolder?.parentId
    ? folders.find((f) => f.id === activeFolder.parentId)
    : null;

  // Active Level Folders & Subfolders
  const currentLevelFolders = folders.filter((f) => {
    const matchesParent = activeFolderId === null ? !f.parentId : f.parentId === activeFolderId;
    const matchesType = f.contentType === 'all' || f.contentType === activeContentTab;
    return matchesParent && matchesType;
  });

  // Filtered contents: by tab, folder, and search query
  const filteredContents = useMemo(() => {
    return contents.filter((c) => {
      if (c.contentType !== activeContentTab) return false;
      if (searchQuery && searchQuery.trim()) {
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

  return (
    <div className="flex flex-col gap-3 animate-fade-in">
      {/* 1. VISUAL FLOW TRAVERSAL TRAIL (BREADCRUMB STATUS) */}
      <div className="p-2.5 sm:p-3 rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-xs flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--mu)] flex-wrap">
          <span className="text-[9.5px] uppercase font-black text-[#17B8AE] tracking-wider px-2 py-0.5 rounded-md bg-[#17B8AE]/10 border border-[#17B8AE]/20">
            Flow Path
          </span>
          <span className="text-[var(--tx)]">{activeProg?.name || 'Programme'}</span>
          <ChevronRight size={12} className="text-[var(--mu)]/60" />
          <span className="text-[var(--tx)]">
            {selectedYearId === 'all'
              ? 'All Years'
              : selectedYearId === 'direct'
              ? 'Direct Batches'
              : activeYear?.title || 'Academic Year'}
          </span>
          <ChevronRight size={12} className="text-[var(--mu)]/60" />
          <span className="text-[var(--tx)]">{activeIntake?.name || 'Intake Batch'}</span>
          <ChevronRight size={12} className="text-[var(--mu)]/60" />
          <span className="text-[var(--tx)]">
            {selectedStreamType === 'paper' ? 'Paper Class Stream' : 'Theory Stream'}
          </span>
          <ChevronRight size={12} className="text-[var(--mu)]/60" />
          <span className="text-[#17B8AE] font-black">
            {activeSubject?.name || 'No Subject Selected'}
          </span>
        </div>

        <div className="text-[11px] font-semibold text-[var(--mu)] hidden sm:flex items-center gap-1.5">
          <Sparkles size={12} className="text-[#F26A21]" />
          <span>Interactive Diagram: Click any node to navigate</span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* LEVEL 01: PROGRAMME NODES */}
      {/* ========================================================================= */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--tile2)] border border-[var(--line)] text-[9.5px] font-black uppercase text-[var(--mu)] tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
          <span>Level 01 · Select Programme</span>
        </div>

        <div className="flex items-center justify-center gap-2.5 flex-wrap max-w-full">
          {programmes.map((p) => {
            const isSelected = p.id === selectedProgrammeId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectProgramme(p.id)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2.5 min-w-[200px] max-w-[260px] ${
                  isSelected
                    ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 shadow-sm ring-1 ring-[#17B8AE]/30'
                    : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#17B8AE]/50'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg shrink-0 ${
                    isSelected
                      ? 'bg-[#17B8AE] text-[#0B0F14]'
                      : 'bg-[var(--tile2)] border border-[var(--line)]'
                  }`}
                >
                  {p.logo || '🎓'}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="text-[9px] uppercase font-bold text-[var(--mu)]">
                      {p.stream === 'maths'
                        ? 'Physical Science'
                        : p.stream === 'bio'
                        ? 'Biological'
                        : 'Custom'}
                    </span>
                    {(p.id === 38 || p.id === 39) && (
                      <span className="text-[8px] px-1 rounded bg-amber-400/20 text-amber-300 font-bold">
                        Core
                      </span>
                    )}
                  </div>
                  <h4 className="text-xs font-black text-[var(--tx)] truncate leading-tight mt-0.5">
                    {p.name}
                  </h4>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* CONNECTOR LINE LEVEL 1 -> 2 */}
      <div className="flex flex-col items-center my-0.5">
        <div className="w-0.5 h-2 bg-[var(--line)]" />
        <div className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
        <div className="w-0.5 h-2 bg-[var(--line)]" />
      </div>

      {/* ========================================================================= */}
      {/* LEVEL 02: ACADEMIC YEAR NODES */}
      {/* ========================================================================= */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--tile2)] border border-[var(--line)] text-[9.5px] font-black uppercase text-[var(--mu)] tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
          <span>Level 02 · Select Academic Year ({activeProg?.name})</span>
        </div>

        <div className="flex items-center justify-center gap-2.5 flex-wrap max-w-full">
          <button
            type="button"
            onClick={() => handleSelectYear('all')}
            className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2 min-w-[150px] ${
              selectedYearId === 'all'
                ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 shadow-sm ring-1 ring-[#17B8AE]/30'
                : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#17B8AE]/40'
            }`}
          >
            <div className="w-7 h-7 rounded-lg bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-[var(--mu)] shrink-0">
              <Layers size={13} />
            </div>
            <div>
              <h5 className="text-xs font-bold text-[var(--tx)] leading-tight">All Academic Years</h5>
              <span className="text-[9.5px] text-[var(--mu)]">
                {progIntakes.length} Total Batches
              </span>
            </div>
          </button>

          {progYears.map((yr) => {
            const isSelected = selectedYearId === yr.id;
            const count = progIntakes.filter((i) => i.yearId === yr.id || Boolean(i.isCommon)).length;
            return (
              <button
                key={yr.id}
                type="button"
                onClick={() => handleSelectYear(yr.id)}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2 min-w-[160px] ${
                  isSelected
                    ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 shadow-sm ring-1 ring-[#17B8AE]/30'
                    : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#17B8AE]/40'
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                    isSelected
                      ? 'bg-[#17B8AE] text-[#0B0F14]'
                      : 'bg-[var(--tile2)] border border-[var(--line)] text-[var(--mu)]'
                  }`}
                >
                  <Calendar size={13} />
                </div>
                <div>
                  <div className="flex items-center gap-1">
                    <h5 className="text-xs font-bold text-[var(--tx)] leading-tight">{yr.title}</h5>
                    <span className="text-[8.5px] px-1 py-0.2 rounded bg-[var(--tile2)] border border-[var(--line)] text-[var(--mu)] font-semibold">
                      {yr.duration}
                    </span>
                  </div>
                  <span className="text-[9.5px] text-[var(--mu)]">
                    {count} {count === 1 ? 'Batch' : 'Batches'}
                  </span>
                </div>
              </button>
            );
          })}

          {directBatchesCount > 0 && (
            <button
              type="button"
              onClick={() => handleSelectYear('direct')}
              className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2 min-w-[160px] ${
                selectedYearId === 'direct'
                  ? 'border-2 border-[#F26A21] bg-[#F26A21]/10 shadow-sm ring-1 ring-[#F26A21]/30'
                  : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#F26A21]/40'
              }`}
            >
              <div className="w-7 h-7 rounded-lg bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-[#F26A21] shrink-0">
                <Sparkles size={13} />
              </div>
              <div>
                <h5 className="text-xs font-bold text-[var(--tx)] leading-tight">Direct Batches</h5>
                <span className="text-[9.5px] text-[var(--mu)]">
                  {directBatchesCount} Standalone
                </span>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* CONNECTOR LINE LEVEL 2 -> 3 */}
      <div className="flex flex-col items-center my-0.5">
        <div className="w-0.5 h-2 bg-[var(--line)]" />
        <div className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
        <div className="w-0.5 h-2 bg-[var(--line)]" />
      </div>

      {/* ========================================================================= */}
      {/* LEVEL 03: INTAKE BATCH NODES */}
      {/* ========================================================================= */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--tile2)] border border-[var(--line)] text-[9.5px] font-black uppercase text-[var(--mu)] tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
          <span>Level 03 · Select Intake Batch</span>
        </div>

        {displayedIntakes.length === 0 ? (
          <div className="p-3 text-center text-xs text-[var(--mu)] rounded-xl bg-[var(--tile2)] border border-dashed border-[var(--line)]">
            No intakes found for this selection.
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2.5 flex-wrap max-w-full">
            {displayedIntakes.map((itk) => {
              const isSelected = itk.id === selectedIntakeId;
              const subCount = subjects.filter((s) => s.intakeId === itk.id).length;
              return (
                <button
                  key={itk.id}
                  type="button"
                  onClick={() => handleSelectIntake(itk.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2.5 min-w-[210px] max-w-[290px] ${
                    isSelected
                      ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 shadow-sm ring-1 ring-[#17B8AE]/30'
                      : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#17B8AE]/50'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0 ${
                      isSelected
                        ? 'bg-[#17B8AE] text-[#0B0F14]'
                        : 'bg-[var(--tile2)] border border-[var(--line)]'
                    }`}
                  >
                    {itk.logo || '🎓'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h5 className="text-xs font-bold text-[var(--tx)] truncate leading-tight">
                      {itk.name}
                    </h5>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[8.5px] font-bold px-1.5 py-0.2 rounded bg-[var(--tile2)] border border-[var(--line)] text-[var(--mu)]">
                        {itk.classType === 'paper_only'
                          ? 'Paper Only'
                          : itk.classType === 'theory_only'
                          ? 'Theory Only'
                          : 'Theory & Paper'}
                      </span>
                      <span className="text-[9px] text-[var(--mu)]">
                        {subCount} Subjects
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* CONNECTOR LINE LEVEL 3 -> 4 */}
      <div className="flex flex-col items-center my-0.5">
        <div className="w-0.5 h-2 bg-[var(--line)]" />
        <div className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
        <div className="w-0.5 h-2 bg-[var(--line)]" />
      </div>

      {/* ========================================================================= */}
      {/* LEVEL 04: STREAM CATEGORY (THEORY OR PAPER CLASS) */}
      {/* ========================================================================= */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--tile2)] border border-[var(--line)] text-[9.5px] font-black uppercase text-[var(--mu)] tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
          <span>Level 04 · Select Stream Category</span>
        </div>

        <div className="flex items-center justify-center gap-2.5 flex-wrap">
          {activeIntake?.classType === 'both' ? (
            <>
              <button
                type="button"
                onClick={() => handleSelectStream('theory')}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2.5 min-w-[180px] ${
                  selectedStreamType === 'theory'
                    ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 shadow-sm ring-1 ring-[#17B8AE]/30'
                    : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#17B8AE]/40'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                    selectedStreamType === 'theory'
                      ? 'bg-[#17B8AE] text-[#0B0F14]'
                      : 'bg-[var(--tile2)] border border-[var(--line)] text-[var(--mu)]'
                  }`}
                >
                  <BookOpen size={15} />
                </div>
                <div>
                  <h5 className="text-xs font-black text-[var(--tx)] leading-tight">Theory Stream</h5>
                  <span className="text-[9.5px] text-[var(--mu)]">
                    {theorySubs.length} Modules Attached
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleSelectStream('paper')}
                className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2.5 min-w-[180px] ${
                  selectedStreamType === 'paper'
                    ? 'border-2 border-[#F26A21] bg-[#F26A21]/10 shadow-sm ring-1 ring-[#F26A21]/30'
                    : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#F26A21]/40'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                    selectedStreamType === 'paper'
                      ? 'bg-[#F26A21] text-white'
                      : 'bg-[var(--tile2)] border border-[var(--line)] text-[var(--mu)]'
                  }`}
                >
                  <FileText size={15} />
                </div>
                <div>
                  <h5 className="text-xs font-black text-[var(--tx)] leading-tight">Paper Class Stream</h5>
                  <span className="text-[9.5px] text-[var(--mu)]">
                    {paperSubs.length} Modules Attached
                  </span>
                </div>
              </button>
            </>
          ) : (
            <div className="p-2.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] flex items-center gap-2.5 min-w-[200px]">
              <div className="w-8 h-8 rounded-lg bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/30 flex items-center justify-center text-xs shrink-0">
                {activeIntake?.classType === 'paper_only' ? (
                  <FileText size={15} />
                ) : (
                  <BookOpen size={15} />
                )}
              </div>
              <div>
                <h5 className="text-xs font-black text-[var(--tx)] leading-tight">
                  {activeIntake?.classType === 'paper_only'
                    ? 'Paper Class Only Stream'
                    : 'Theory Only Stream'}
                </h5>
                <span className="text-[9.5px] text-[var(--mu)]">
                  Single Delivery Mode
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CONNECTOR LINE LEVEL 4 -> 5 */}
      <div className="flex flex-col items-center my-0.5">
        <div className="w-0.5 h-2 bg-[var(--line)]" />
        <div className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
        <div className="w-0.5 h-2 bg-[var(--line)]" />
      </div>

      {/* ========================================================================= */}
      {/* LEVEL 05: CURRICULUM SUBJECT NODES */}
      {/* ========================================================================= */}
      <div className="flex flex-col items-center gap-1.5">
        <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--tile2)] border border-[var(--line)] text-[9.5px] font-black uppercase text-[var(--mu)] tracking-wider">
          <span className="w-1.5 h-1.5 rounded-full bg-[#17B8AE]" />
          <span>Level 05 · Select Curriculum Subject</span>
        </div>

        {streamSubjects.length === 0 ? (
          <div className="p-3 text-center text-xs text-[var(--mu)] rounded-xl bg-[var(--tile2)] border border-dashed border-[var(--line)]">
            No subjects created yet for this stream. Open Courses &amp; Intakes to add subjects.
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2.5 flex-wrap max-w-full">
            {streamSubjects.map((sub) => {
              const isSelected = sub.id === selectedSubjectId;
              const totalItems =
                Number(sub.recordingCount || 0) +
                Number(sub.liveCount || 0) +
                Number(sub.pdfCount || 0) +
                Number(sub.testCount || 0);

              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(sub.id)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition flex items-center gap-2.5 min-w-[200px] max-w-[260px] ${
                    isSelected
                      ? 'border-2 border-[#17B8AE] bg-[#17B8AE]/10 shadow-sm ring-1 ring-[#17B8AE]/30'
                      : 'border-[var(--line)] bg-[var(--tile)] hover:border-[#17B8AE]/50'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs shrink-0 ${
                      isSelected
                        ? 'bg-[#17B8AE] text-[#0B0F14]'
                        : 'bg-[var(--tile2)] border border-[var(--line)] text-[var(--mu)]'
                    }`}
                  >
                    <BookOpen size={14} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h5 className="text-xs font-bold text-[var(--tx)] truncate leading-tight">
                      {sub.name}
                    </h5>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      {sub.lecturerName && (
                        <span className="text-[9.5px] text-[var(--mu)] truncate">
                          {sub.lecturerName}
                        </span>
                      )}
                      <span className="text-[8.5px] px-1.5 py-0.2 rounded bg-[var(--tile2)] text-[var(--mu)] font-extrabold ml-auto shrink-0">
                        {totalItems} items
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* CONNECTOR LINE LEVEL 5 -> 6 */}
      <div className="flex flex-col items-center my-0.5">
        <div className="w-0.5 h-2 bg-[var(--line)]" />
        <div className="w-1.5 h-1.5 rounded-full bg-[#F26A21]" />
        <div className="w-0.5 h-2 bg-[var(--line)]" />
      </div>

      {/* ========================================================================= */}
      {/* LEVEL 06: CONTENT STUDIO (FOLDERS + SEARCH + THUMBNAILS + 4 TYPES) */}
      {/* ========================================================================= */}
      <div className="flex flex-col gap-3 max-w-5xl mx-auto w-full">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#F26A21]/15 text-[#F26A21] border border-[#F26A21]/25">
              <Sparkles size={16} />
            </span>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[var(--tx)] leading-tight">
                Level 06 · Curriculum Content ({activeSubject?.name || 'Subject'})
              </h3>
              <p className="text-[11px] text-[var(--mu)]">
                Structured content folders, subfolders, recordings, and ranking model papers.
              </p>
            </div>
          </div>

          {selectedSubjectId && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openCreateFolder(activeFolderId)}
                className="px-3 py-1.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] text-xs font-bold hover:border-[#17B8AE] transition flex items-center gap-1.5 cursor-pointer shadow-xs"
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
            </div>
          )}
        </div>

        {/* CONTENT SUBTABS (4 DISTINCT TYPES) */}
        <div className="rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-xs overflow-hidden">
          <div className="p-3 border-b border-[var(--line)] bg-[var(--tile2)]/50 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex-wrap">
              {/* 01. Recordings */}
              <button
                type="button"
                onClick={() => setActiveContentTab('recording')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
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
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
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
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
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
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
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
          </div>

          {/* SEARCH BAR & VIEW SWITCHER TOOLBAR */}
          <div className="p-3 border-b border-[var(--line)] bg-[var(--tile)] flex items-center justify-between gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--mu)]" />
              <input
                type="text"
                placeholder={`Search in ${activeSubject?.name || 'contents'}...`}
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
                  <X size={12} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="p-0.5 rounded-lg bg-[var(--tile2)] border border-[var(--line)] flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => setDisplayLayout('grid')}
                  className={`p-1.5 rounded-md transition cursor-pointer ${
                    displayLayout === 'grid'
                      ? 'bg-[var(--tile)] text-[#17B8AE] shadow-xs'
                      : 'text-[var(--mu)] hover:text-[var(--tx)]'
                  }`}
                  title="Grid View"
                >
                  <LayoutGrid size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayLayout('compact')}
                  className={`p-1.5 rounded-md transition cursor-pointer ${
                    displayLayout === 'compact'
                      ? 'bg-[var(--tile)] text-[#17B8AE] shadow-xs'
                      : 'text-[var(--mu)] hover:text-[var(--tx)]'
                  }`}
                  title="Compact List View"
                >
                  <List size={13} />
                </button>
              </div>
            </div>
          </div>

          {/* FOLDERS & SUBFOLDERS BREADCRUMB / EXPLORER BAR */}
          <div className="px-3.5 py-2 bg-[var(--tile2)]/40 border-b border-[var(--line)] flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--mu)] flex-wrap">
              <button
                type="button"
                onClick={() => setActiveFolderId(null)}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-lg transition cursor-pointer ${
                  activeFolderId === null
                    ? 'bg-[var(--tile)] text-[#17B8AE] border border-[#17B8AE]/30 font-black'
                    : 'hover:text-[var(--tx)]'
                }`}
              >
                <Folder size={12} />
                <span>Root</span>
              </button>

              {parentFolderOfActive && (
                <>
                  <ChevronRight size={11} className="text-[var(--mu)]/60" />
                  <button
                    type="button"
                    onClick={() => setActiveFolderId(parentFolderOfActive.id)}
                    className="px-2 py-0.5 rounded-lg hover:text-[var(--tx)] cursor-pointer"
                  >
                    {parentFolderOfActive.name}
                  </button>
                </>
              )}

              {activeFolder && (
                <>
                  <ChevronRight size={11} className="text-[var(--mu)]/60" />
                  <span className="px-2 py-0.5 rounded-lg bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/30 font-black flex items-center gap-1">
                    <FolderOpen size={11} />
                    <span>{activeFolder.name}</span>
                  </span>
                </>
              )}
            </div>

            {activeFolder && (
              <button
                type="button"
                onClick={() => setActiveFolderId(activeFolder.parentId || null)}
                className="px-2 py-0.5 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-[10.5px] font-bold text-[var(--tx)] hover:border-[#17B8AE] transition flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft size={11} />
                <span>Up</span>
              </button>
            )}
          </div>

          {/* FOLDERS & SUBFOLDERS CARDS */}
          {currentLevelFolders.length > 0 && !searchQuery && (
            <div className="p-3 border-b border-[var(--line)] bg-[var(--tile2)]/20">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                {currentLevelFolders.map((fld) => (
                  <div
                    key={fld.id}
                    className="p-2.5 rounded-xl bg-[var(--tile)] border border-[var(--line)] hover:border-[#17B8AE]/60 transition flex items-center justify-between gap-2 group shadow-xs cursor-pointer"
                    onClick={() => setActiveFolderId(fld.id)}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-xs"
                        style={{
                          backgroundColor: `${fld.color || '#17B8AE'}20`,
                          color: fld.color || '#17B8AE',
                          borderColor: `${fld.color || '#17B8AE'}40`,
                          borderWidth: '1px',
                        }}
                      >
                        <Folder size={14} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h5 className="text-xs font-bold text-[var(--tx)] truncate group-hover:text-[#17B8AE] transition leading-tight">
                          {fld.name}
                        </h5>
                        <div className="flex items-center gap-1 text-[9px] text-[var(--mu)] mt-0.5">
                          <span>{fld.contentCount || 0} items</span>
                          {fld.subfolderCount > 0 && (
                            <>
                              <span>·</span>
                              <span>{fld.subfolderCount} sub</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => openCreateFolder(fld.id)}
                        className="p-1 rounded hover:bg-[var(--tile2)] text-[var(--mu)] hover:text-[#17B8AE] transition cursor-pointer"
                        title="Add Subfolder"
                      >
                        <FolderPlus size={11} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditFolder(fld)}
                        className="p-1 rounded hover:bg-[var(--tile2)] text-[var(--mu)] hover:text-[var(--tx)] transition cursor-pointer"
                        title="Edit Folder"
                      >
                        <Edit2 size={10} />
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
                        <Trash2 size={10} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CONTENTS LIST */}
          <div className="p-4">
            {loadingContents ? (
              <div className="p-8 text-center text-xs text-[var(--mu)] flex items-center justify-center gap-2">
                <div className="w-4 h-4 rounded-full border-2 border-[#17B8AE] border-t-transparent animate-spin" />
                <span>Loading contents for {activeSubject?.name}…</span>
              </div>
            ) : !selectedSubjectId ? (
              <div className="p-8 text-center text-xs text-[var(--mu)]">
                Please select a curriculum subject in Level 05 to view content items.
              </div>
            ) : filteredContents.length === 0 ? (
              <div className="p-8 text-center text-xs text-[var(--mu)] flex flex-col items-center justify-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-[var(--mu)]">
                  {activeContentTab === 'recording' ? (
                    <Tv size={18} />
                  ) : activeContentTab === 'live' ? (
                    <Radio size={18} />
                  ) : activeContentTab === 'pdf' ? (
                    <FileText size={18} />
                  ) : (
                    <Trophy size={18} />
                  )}
                </div>
                <span>
                  {searchQuery
                    ? `No items found matching "${searchQuery}".`
                    : `No items in ${activeFolder ? `folder "${activeFolder.name}"` : 'root subject'}.`}
                </span>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="px-3.5 py-1.5 rounded-xl bg-[#F26A21] text-white text-xs font-bold cursor-pointer hover:brightness-105 shadow-sm"
                >
                  + Add First{' '}
                  {activeContentTab === 'recording'
                    ? 'Recording'
                    : activeContentTab === 'live'
                    ? 'Live Class'
                    : activeContentTab === 'pdf'
                    ? 'PDF Document'
                    : 'Ranking Test'}
                </button>
              </div>
            ) : displayLayout === 'compact' ? (
              /* COMPACT LIST VIEW */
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
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-12 h-9 rounded-lg overflow-hidden bg-[var(--tile)] border border-[var(--line)] shrink-0 relative flex items-center justify-center">
                          {item.thumbnail ? (
                            <img src={item.thumbnail} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[var(--mu)]">
                              {item.contentType === 'recording' ? (
                                <Tv size={13} className="text-[#17B8AE]" />
                              ) : item.contentType === 'live' ? (
                                <Radio size={13} className="text-[#F26A21]" />
                              ) : item.contentType === 'pdf' ? (
                                <FileText size={13} className="text-cyan-400" />
                              ) : (
                                <Trophy size={13} className="text-amber-400" />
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
                              <span className="text-[8px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400">
                                Free
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-2 mt-0.5 text-[9.5px] text-[var(--mu)] flex-wrap">
                            {itemFolder && (
                              <span className="text-[#17B8AE] font-semibold">📁 {itemFolder.name}</span>
                            )}
                            <span>{item.date ? String(item.date).split('T')[0] : 'No Date'}</span>
                            {item.contentType === 'recording' && item.zoomMeetingId && (
                              <span>· ID: {item.zoomMeetingId}</span>
                            )}
                            {hasMerged && (
                              <span className="text-[#17B8AE]">· 🔗 Merged ({item.mergedTargets.length})</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {(item.videoUrl || item.youtubeUrl || item.vimeoUrl) && (
                          <a
                            href={item.videoUrl || item.youtubeUrl || item.vimeoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2 py-0.5 rounded-lg bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25 hover:bg-[#17B8AE] hover:text-[#0B0F14] transition font-bold flex items-center gap-1 text-[10px]"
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
                            className="px-2 py-0.5 rounded-lg bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500 hover:text-white transition font-bold flex items-center gap-1 text-[10px]"
                          >
                            <Download size={10} />
                            <span>PDF</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="p-1 rounded bg-[var(--tile)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition cursor-pointer"
                          title="Edit"
                        >
                          <Edit2 size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTargetContent(item);
                            setDeleteModalOpen(true);
                          }}
                          className="p-1 rounded bg-[var(--tile)] text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={11} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* GRID VIEW (THUMBNAIL CARDS) */
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {filteredContents.map((item) => {
                  const hasMerged =
                    Array.isArray(item.mergedTargets) && item.mergedTargets.length > 0;
                  const isBranchOpen = Boolean(expandedBranches[item.id]);
                  const itemFolder = folders.find((f) => f.id === item.folderId);

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-[var(--tile2)]/60 border border-[var(--line)] hover:border-[#17B8AE]/50 transition flex flex-col justify-between overflow-hidden group shadow-xs hover:shadow-sm"
                    >
                      {/* Top Thumbnail Banner */}
                      <div className="relative w-full h-32 bg-[var(--tile)] overflow-hidden flex items-center justify-center border-b border-[var(--line)]">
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
                              <Tv size={30} className="opacity-70 group-hover:scale-110 transition-transform" />
                            ) : item.contentType === 'live' ? (
                              <Radio size={30} className="opacity-70 group-hover:scale-110 transition-transform" />
                            ) : item.contentType === 'pdf' ? (
                              <FileText size={30} className="opacity-70 group-hover:scale-110 transition-transform" />
                            ) : (
                              <Trophy size={30} className="opacity-70 group-hover:scale-110 transition-transform" />
                            )}
                            <span className="text-[9px] font-black uppercase tracking-widest mt-1 opacity-70">
                              {item.contentType === 'recording'
                                ? 'Recording Studio'
                                : item.contentType === 'live'
                                ? 'Live Class'
                                : item.contentType === 'pdf'
                                ? 'Lecture PDF'
                                : 'Model Paper'}
                            </span>
                          </div>
                        )}

                        {/* Top Badges */}
                        <div className="absolute top-2 left-2 flex items-center gap-1.5">
                          <span className="text-[8.5px] font-black px-1.5 py-0.2 rounded bg-black/75 backdrop-blur-md text-white border border-white/10">
                            #{item.itemOrder || 1}
                          </span>
                          <span
                            className={`text-[8.5px] font-extrabold uppercase px-1.5 py-0.2 rounded backdrop-blur-md ${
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
                              ? '🔴 Live'
                              : item.contentType === 'pdf'
                              ? '📄 PDF'
                              : '🏆 Test'}
                          </span>
                        </div>

                        <div className="absolute top-2 right-2">
                          {item.isFree ? (
                            <span className="text-[8px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-500/90 text-white">
                              FREE
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {/* Content Body */}
                      <div className="p-3 flex flex-col justify-between flex-1 gap-2">
                        <div>
                          {itemFolder && (
                            <div className="flex items-center gap-1 text-[9px] font-bold text-[#17B8AE] mb-1">
                              <Folder size={10} />
                              <span>{itemFolder.name}</span>
                            </div>
                          )}

                          <h4 className="text-xs sm:text-sm font-bold text-[var(--tx)] group-hover:text-[#17B8AE] transition leading-snug line-clamp-2">
                            {item.title}
                          </h4>

                          <div className="flex items-center gap-1.5 flex-wrap mt-2 text-[9.5px] text-[var(--mu)]">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-[var(--tile)] border border-[var(--line)]">
                              <Calendar size={9} className="text-[#17B8AE]" />
                              <span>{item.date ? String(item.date).split('T')[0] : 'No Date'}</span>
                            </span>

                            {item.contentType === 'live' && item.startTime && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-[var(--tile)] border border-[var(--line)] font-semibold text-[var(--tx)]">
                                <Clock size={9} className="text-[#F26A21]" />
                                <span>{item.startTime}</span>
                              </span>
                            )}

                            {item.contentType === 'recording' && item.zoomMeetingId && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded bg-[var(--tile)] border border-[var(--line)] font-mono">
                                ID: {item.zoomMeetingId}
                              </span>
                            )}
                          </div>

                          {/* MERGED TARGETS DIAGRAM BRANCH PREVIEW */}
                          {hasMerged && (
                            <div className="mt-2 pt-2 border-t border-[var(--line)]/60">
                              <button
                                type="button"
                                onClick={() => toggleBranch(item.id)}
                                className="w-full flex items-center justify-between text-[9.5px] font-bold text-[#17B8AE] hover:underline cursor-pointer"
                              >
                                <span className="flex items-center gap-1">
                                  <GitBranch size={10} />
                                  <span>Merged with {item.mergedTargets.length} batch(es)</span>
                                </span>
                                {isBranchOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                              </button>

                              {isBranchOpen && (
                                <div className="mt-1.5 p-2 rounded-lg bg-[var(--tile)] border border-[#17B8AE]/30 flex flex-col gap-1 text-[9px]">
                                  {item.mergedTargets.map((tgt, idx) => (
                                    <div
                                      key={idx}
                                      className="flex items-center gap-1 text-[var(--tx)] pl-1.5 border-l-2 border-[#17B8AE]"
                                    >
                                      <span className="truncate">{tgt.intakeName || 'Batch'}</span>
                                      <span className="text-[var(--mu)]">➔</span>
                                      <span className="text-[#17B8AE] font-bold truncate">
                                        {tgt.subjectName}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Actions Row */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--line)]">
                          <div className="flex items-center gap-1 flex-wrap">
                            {(item.videoUrl || item.youtubeUrl || item.vimeoUrl) && (
                              <a
                                href={item.videoUrl || item.youtubeUrl || item.vimeoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 rounded-lg bg-[#17B8AE]/15 text-[#17B8AE] border border-[#17B8AE]/25 hover:bg-[#17B8AE] hover:text-[#0B0F14] transition flex items-center gap-1 text-[10.5px] font-bold"
                              >
                                <Play size={10} />
                                <span>Play</span>
                              </a>
                            )}

                            {item.fileUrl && (
                              <a
                                href={item.fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 rounded-lg bg-cyan-500/15 text-cyan-400 border border-cyan-500/25 hover:bg-cyan-500 hover:text-white transition flex items-center gap-1 text-[10.5px] font-bold"
                              >
                                <Download size={10} />
                                <span>PDF</span>
                              </a>
                            )}

                            {item.contentType === 'testRanking' && item.markingSchemeUrl && (
                              <a
                                href={item.markingSchemeUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-1 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/25 hover:bg-amber-500 hover:text-slate-950 transition flex items-center gap-1 text-[10.5px] font-bold"
                              >
                                <ExternalLink size={10} />
                                <span>MS</span>
                              </a>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition cursor-pointer"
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
                              className="p-1 rounded-lg bg-[var(--tile)] border border-[var(--line)] text-red-400 hover:bg-red-500 hover:text-white transition cursor-pointer"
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
    </div>
  );
}
