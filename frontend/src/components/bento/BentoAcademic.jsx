import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  Calculator,
  Stethoscope,
  Dna,
  ArrowRight,
  CheckCircle2,
  Layers,
  GraduationCap,
  Activity,
  Cpu,
  Plus,
  Search,
  User,
  Edit2,
  Trash2,
  X,
  Sparkles,
  Save,
  AlertTriangle,
  Upload,
  ChevronRight,
} from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function BentoAcademic() {
  const navigate = useNavigate();
  const [selectedStream, setSelectedStream] = useState('all'); // 'all' | 'maths' | 'bio'
  const [searchQuery, setSearchQuery] = useState('');
  const [programmes, setProgrammes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Hero Tiles configurable state
  const [heroConfig, setHeroConfig] = useState({
    maths: {
      title: 'Combined Mathematics',
      sinhalaSubtitle: 'Physical Science & Engineering Foundation',
      badge: 'Physical Science · Engineering',
      description: 'Advanced Pure Mathematics, Applied Mechanics, Calculus & Coordinate Geometry. Specially structured for Engineering faculty aspirants.',
      pills: ['Mora & Pera Past Papers', 'Real-Time Speed Testing'],
      logo: '📐',
      bgImage: '/erp/courses/maths-engineering-bg.png',
    },
    bio: {
      title: 'Biology & Medical Science',
      sinhalaSubtitle: 'Biological Science & Medical Pathway',
      badge: 'Biological Science · Medical',
      description: 'Cell Biology, Genetics, Plant & Animal Physiology, Ecology & Biochemistry. Structured with clinical medical orientation for MBBS aspirations.',
      pills: ['Doctor Mentorship & MCQ Labs', 'MBBS & Healthcare Pathways'],
      logo: '🩺',
      bgImage: '/erp/courses/bio-medical-bg.png',
    },
  });

  // Modal States
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editHeroModalOpen, setEditHeroModalOpen] = useState(null); // 'maths' | 'bio' | null
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [targetProgramme, setTargetProgramme] = useState(null);

  // Form State for Programme
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    stream: 'maths',
    lecturerName: '',
    price: '',
    description: '',
    logo: '📐',
  });

  // Form State for Hero Tile Edit
  const [heroFormData, setHeroFormData] = useState({
    title: '',
    sinhalaSubtitle: '',
    badge: '',
    description: '',
    logo: '',
    bgImage: '',
  });

  // Load Real Programmes from Database
  const fetchProgrammes = async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/programmes');
      if (res && res.data && res.data.success && Array.isArray(res.data.programmes)) {
        setProgrammes(res.data.programmes);
      }
    } catch (e) {
      console.error('Failed to load programmes', e);
    } finally {
      setLoading(false);
    }
  };

  // Load Hero Tiles Config
  const fetchHeroConfig = async () => {
    try {
      const res = await api.get('/admin/hero-tiles');
      if (res && res.data && res.data.success && res.data.tiles && res.data.tiles.maths) {
        setHeroConfig(res.data.tiles);
      }
    } catch (e) {
      console.error('Failed to load hero tiles config', e);
    }
  };

  useEffect(() => {
    fetchProgrammes();
    fetchHeroConfig();

    // Listen to "+ Create Programme" button click from BentoHeader
    const handleOpenCreate = () => {
      setFormData({
        name: '',
        code: '',
        stream: 'maths',
        lecturerName: '',
        price: '',
        description: '',
        logo: '📐',
      });
      setCreateModalOpen(true);
    };

    window.addEventListener('open-create-programme-modal', handleOpenCreate);
    return () => window.removeEventListener('open-create-programme-modal', handleOpenCreate);
  }, []);

  // Image Upload Handler
  const handleFileUpload = async (e, callback) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formDataUpload = new FormData();
    formDataUpload.append('image', file);

    try {
      setUploading(true);
      toast.loading('Uploading image...', { id: 'img-up' });
      const res = await api.post('/admin/upload-image', formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data && res.data.success) {
        callback(res.data.url);
        toast.success('Image uploaded successfully!', { id: 'img-up' });
      }
    } catch (err) {
      console.error('Image upload failed', err);
      toast.error('Failed to upload image', { id: 'img-up' });
    } finally {
      setUploading(false);
    }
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

  // Handle Create Programme
  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Programme name is required');
      return;
    }
    try {
      const res = await api.post('/admin/programmes', formData);
      if (res.data && res.data.success) {
        toast.success('Programme created successfully!');
        setCreateModalOpen(false);
        fetchProgrammes();
      }
    } catch (err) {
      toast.error('Failed to create programme');
    }
  };

  // Handle Edit Programme
  const openEditProgramme = (p) => {
    setTargetProgramme(p);
    setFormData({
      name: p.name || '',
      code: p.code || '',
      stream: p.stream || 'maths',
      lecturerName: p.lecturerName || '',
      price: p.price || '',
      description: p.description || '',
      logo: p.logo || '🎓',
    });
    setEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!targetProgramme) return;
    try {
      const res = await api.put(`/admin/programmes/${targetProgramme.id}`, formData);
      if (res.data && res.data.success) {
        toast.success('Programme updated successfully!');
        setEditModalOpen(false);
        fetchProgrammes();
      }
    } catch (err) {
      toast.error('Failed to update programme');
    }
  };

  // Handle Delete Programme
  const openDeleteProgramme = (p) => {
    setTargetProgramme(p);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!targetProgramme) return;
    try {
      const res = await api.delete(`/admin/programmes/${targetProgramme.id}`);
      if (res.data && res.data.success) {
        toast.success('Programme deleted successfully!');
        setDeleteModalOpen(false);
        fetchProgrammes();
      }
    } catch (err) {
      toast.error('Failed to delete programme');
    }
  };

  // Handle Edit Hero Tile
  const openEditHeroModal = (key) => {
    setEditHeroModalOpen(key);
    const tile = heroConfig[key] || {};
    setHeroFormData({
      title: tile.title || '',
      sinhalaSubtitle: tile.sinhalaSubtitle || '',
      badge: tile.badge || '',
      description: tile.description || '',
      logo: tile.logo || (key === 'maths' ? '📐' : '🩺'),
      bgImage:
        tile.bgImage ||
        (key === 'maths'
          ? '/erp/courses/maths-engineering-bg.png'
          : '/erp/courses/bio-medical-bg.png'),
    });
  };

  const handleHeroSubmit = async (e) => {
    e.preventDefault();
    if (!editHeroModalOpen) return;
    const updated = {
      ...heroConfig,
      [editHeroModalOpen]: {
        ...heroConfig[editHeroModalOpen],
        title: heroFormData.title,
        sinhalaSubtitle: heroFormData.sinhalaSubtitle,
        badge: heroFormData.badge,
        description: heroFormData.description,
        logo: heroFormData.logo,
        bgImage: heroFormData.bgImage,
      },
    };
    try {
      await api.put('/admin/hero-tiles', { tiles: updated });
      setHeroConfig(updated);
      toast.success('Hero tile updated successfully!');
      setEditHeroModalOpen(null);
    } catch (err) {
      toast.error('Failed to update hero tile');
    }
  };

  // Stream Counts & Target IDs
  const mathsProg = programmes.find(
    (p) => p.stream === 'maths' || p.name?.toLowerCase().includes('math')
  );
  const bioProg = programmes.find(
    (p) => p.stream === 'bio' || p.name?.toLowerCase().includes('bio')
  );
  const mathsId = mathsProg ? mathsProg.id : 38;
  const bioId = bioProg ? bioProg.id : 39;

  const mathsCount = programmes.filter(
    (p) => p.stream === 'maths' || p.name?.toLowerCase().includes('math')
  ).length;

  const bioCount = programmes.filter(
    (p) => p.stream === 'bio' || p.name?.toLowerCase().includes('bio')
  ).length;

  // Filter out the 2 default permanent core programmes (38: Maths, 39: Bio) from additional list
  const additionalProgrammes = programmes.filter((p) => p.id !== 38 && p.id !== 39);

  const filteredProgrammes = additionalProgrammes.filter((p) => {
    const isStreamMatch =
      selectedStream === 'all'
        ? true
        : selectedStream === 'maths'
        ? p.stream === 'maths' || p.name?.toLowerCase().includes('math') || p.name?.toLowerCase().includes('phys')
        : selectedStream === 'bio'
        ? p.stream === 'bio' || p.name?.toLowerCase().includes('bio') || p.name?.toLowerCase().includes('chem')
        : true;

    const isSearchMatch =
      !searchQuery.trim() ||
      p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.lecturerName?.toLowerCase().includes(searchQuery.toLowerCase());

    return isStreamMatch && isSearchMatch;
  });

  const emojiList = ['📐', '🩺', '⚡', '🧪', '🎓', '🔬', '💻', '📊', '🚀', '⭐'];

  return (
    <div className="flex flex-col gap-6 p-1">
      {/* 2 LARGE HERO BENTO TILES (PRISTINE HIGH CONTRAST IN BOTH LIGHT & DARK MODES) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* TILE 1: Combined Mathematics (Engineering Theme) */}
        <div
          onClick={() => navigate(`/admin/academic/programme/${mathsId}`)}
          className="bento-hero-tile maths cursor-pointer"
        >
          {/* Engineering AI Artwork on right side */}
          <div
            className="absolute right-0 top-0 bottom-0 w-full sm:w-3/5 bg-cover bg-no-repeat transition-transform duration-700 group-hover:scale-105 opacity-70 pointer-events-none"
            style={{
              backgroundImage: `url('${heroConfig.maths.bgImage || '/erp/courses/maths-engineering-bg.png'}')`,
              backgroundPosition: 'right center',
            }}
          />

          {/* Deep dark gradient mask for text contrast in both light and dark modes */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, #07172B 0%, #07172B 46%, rgba(7,23,43,0.85) 65%, rgba(7,23,43,0.2) 100%)',
            }}
          />

          {/* Blueprint Grid Lines Accent */}
          <div
            className="absolute inset-0 pointer-events-none opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(to right, #06b6d4 1px, transparent 1px), linear-gradient(to bottom, #06b6d4 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* Top Row: Stream Badge, Active Status & Edit Button */}
          <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap">
            <div className="hero-top-badge">
              <Compass size={14} />
              <span>{heroConfig.maths.badge}</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="hero-status-pill">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
                </span>
                <span>Engineer Stream</span>
              </div>

              {/* Edit Tile Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openEditHeroModal('maths');
                }}
                className="hero-edit-btn"
                title="Edit Hero Tile"
              >
                <Edit2 size={13} />
              </button>
            </div>
          </div>

          {/* Center Content: Title, Sinhala Subtitle & Details */}
          <div className="relative z-10 my-4 flex flex-col gap-2.5">
            <div className="flex items-center gap-3.5">
              <div className="w-13 h-13 rounded-2xl bg-cyan-500/20 border border-cyan-400/50 flex items-center justify-center text-2xl shadow-inner shrink-0 backdrop-blur-md">
                {heroConfig.maths.logo || '📐'}
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                  {heroConfig.maths.title}
                </h2>
                <p className="hero-sinhala-sub">
                  {heroConfig.maths.sinhalaSubtitle}
                </p>
              </div>
            </div>

            <p className="hero-desc">
              {heroConfig.maths.description}
            </p>

            {/* Feature Pills */}
            <div className="flex items-center gap-2 flex-wrap mt-2">
              <span className="hero-feature-pill">
                <Cpu size={13} className="text-cyan-300" />
                <span>Mora &amp; Pera Past Papers</span>
              </span>
              <span className="hero-feature-pill">
                <Activity size={13} className="text-cyan-300" />
                <span>Real-Time Speed Testing</span>
              </span>
            </div>
          </div>

          {/* Bottom Bar: Stats & CTA */}
          <div className="relative z-10 pt-4 border-t border-cyan-500/30 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-extrabold text-cyan-300 tracking-wider">
                  Active Programmes
                </span>
                <span className="text-lg font-black text-white">
                  {mathsCount} <span className="text-xs font-semibold text-cyan-200">Programmes</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/admin/academic/programme/${mathsId}`);
              }}
              className="hero-cta-btn"
            >
              <span>Manage Years &amp; Intakes</span>
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* TILE 2: Biology & Medical Science (Doctor Look) */}
        <div
          onClick={() => navigate(`/admin/academic/programme/${bioId}`)}
          className="bento-hero-tile bio cursor-pointer"
        >
          {/* Medical Doctor AI Artwork on right side */}
          <div
            className="absolute right-0 top-0 bottom-0 w-full sm:w-3/5 bg-cover bg-no-repeat transition-transform duration-700 group-hover:scale-105 opacity-70 pointer-events-none"
            style={{
              backgroundImage: `url('${heroConfig.bio.bgImage || '/erp/courses/bio-medical-bg.png'}')`,
              backgroundPosition: 'right center',
            }}
          />

          {/* Deep dark gradient mask for text contrast in both light and dark modes */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, #041B14 0%, #041B14 46%, rgba(4,27,20,0.85) 65%, rgba(4,27,20,0.2) 100%)',
            }}
          />

          {/* DNA Double-Helix Pattern */}
          <div
            className="absolute inset-0 pointer-events-none opacity-25"
            style={{
              backgroundImage:
                'radial-gradient(#10b981 1px, transparent 1px), radial-gradient(#10b981 1px, transparent 1px)',
              backgroundSize: '36px 36px',
            }}
          />

          {/* Top Row: Stream Badge, Active Status & Edit Button */}
          <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap">
            <div className="hero-top-badge">
              <Stethoscope size={14} />
              <span>{heroConfig.bio.badge}</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="hero-status-pill">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span>Doctor Stream</span>
              </div>

              {/* Edit Tile Button */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openEditHeroModal('bio');
                }}
                className="hero-edit-btn"
                title="Edit Hero Tile"
              >
                <Edit2 size={13} />
              </button>
            </div>
          </div>

          {/* Center Content: Title, Sinhala Subtitle & Details */}
          <div className="relative z-10 my-4 flex flex-col gap-2.5">
            <div className="flex items-center gap-3.5">
              <div className="w-13 h-13 rounded-2xl bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center text-2xl shadow-inner shrink-0 backdrop-blur-md">
                {heroConfig.bio.logo || '🩺'}
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-tight">
                  {heroConfig.bio.title}
                </h2>
                <p className="hero-sinhala-sub">
                  {heroConfig.bio.sinhalaSubtitle}
                </p>
              </div>
            </div>

            <p className="hero-desc">
              {heroConfig.bio.description}
            </p>

            {/* Feature Pills */}
            <div className="flex items-center gap-2 flex-wrap mt-2">
              <span className="hero-feature-pill">
                <GraduationCap size={13} className="text-emerald-300" />
                <span>Doctor Mentorship &amp; MCQ Labs</span>
              </span>
              <span className="hero-feature-pill">
                <Activity size={13} className="text-emerald-300" />
                <span>MBBS &amp; Healthcare Pathways</span>
              </span>
            </div>
          </div>

          {/* Bottom Bar: Stats & CTA */}
          <div className="relative z-10 pt-4 border-t border-emerald-500/30 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="flex flex-col">
                <span className="text-[10px] uppercase font-extrabold text-emerald-300 tracking-wider">
                  Active Programmes
                </span>
                <span className="text-lg font-black text-white">
                  {bioCount} <span className="text-xs font-semibold text-emerald-200">Programmes</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/admin/academic/programme/${bioId}`);
              }}
              className="hero-cta-btn"
            >
              <span>Manage Years &amp; Intakes</span>
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>

      {/* SECTION DIVIDER & HEADER: ADDITIONAL PROGRAMMES */}
      <div className="flex items-center justify-between gap-4 flex-wrap pt-6 mt-2 border-t border-[var(--line)]">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-[#F26A21]/15 text-[#F26A21] border border-[#F26A21]/30">
              <Layers size={18} />
            </span>
            <h2 className="text-lg font-black text-[var(--tx)] tracking-tight">
              Additional Academic Programmes
            </h2>
          </div>
          <p className="text-xs text-[var(--mu)] mt-1">
            Custom academic streams and additional programmes (e.g. Advanced Physics, Chemistry, ICT). Click any programme to configure its Years, Intakes, and Subjects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormData({
              name: '',
              code: '',
              stream: 'maths',
              lecturerName: '',
              price: '',
              description: '',
              logo: '🎓',
            });
            setCreateModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#F26A21] text-[#0B0F14] text-xs font-black hover:brightness-110 transition shadow-md cursor-pointer"
        >
          <Plus size={16} />
          <span>+ Create Additional Programme</span>
        </button>
      </div>

      {/* STREAM FILTER PILLS & LIVE SEARCH BAR */}
      <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--tile)] border border-[var(--line)] shadow-sm flex-wrap">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setSelectedStream('all')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
              selectedStream === 'all'
                ? 'bg-[#17B8AE] text-[#0B0F14] shadow-sm'
                : 'text-[var(--mu)] hover:text-[var(--tx)] hover:bg-[var(--tile2)]'
            }`}
          >
            <Layers size={14} />
            <span>All Additional</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-black/10 dark:bg-white/10 font-bold">
              {additionalProgrammes.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedStream('maths')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
              selectedStream === 'maths'
                ? 'bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-500/20'
                : 'text-cyan-400 hover:bg-cyan-500/10'
            }`}
          >
            <Compass size={14} />
            <span>Maths / Physical Stream</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedStream('bio')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
              selectedStream === 'bio'
                ? 'bg-emerald-500 text-slate-950 shadow-sm shadow-emerald-500/20'
                : 'text-emerald-400 hover:bg-emerald-500/10'
            }`}
          >
            <Stethoscope size={14} />
            <span>Bio / Medical Stream</span>
          </button>
        </div>

        {/* Live Filter Search Input */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-3 text-[var(--mu)] pointer-events-none" />
            <input
              type="text"
              placeholder="Search additional programmes…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-3 py-1.5 rounded-xl text-xs bg-[var(--tile2)] border border-[var(--line)] text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
            />
          </div>
        </div>
      </div>

      {/* ADDITIONAL PROGRAMMES GRID */}
      {loading ? (
        <div className="p-12 text-center text-[var(--mu)] text-sm">
          Loading programmes from database…
        </div>
      ) : filteredProgrammes.length === 0 ? (
        <div className="p-12 text-center text-[var(--mu)] text-sm flex flex-col items-center justify-center gap-3 rounded-2xl bg-[var(--tile)] border border-dashed border-[var(--line)]">
          <Layers size={32} className="text-[var(--mu)]/40" />
          <span className="font-medium">No additional programmes found. Click &quot;+ Create Additional Programme&quot; to add new streams!</span>
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold cursor-pointer hover:brightness-110 shadow-sm"
          >
            + Create Additional Programme
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          {filteredProgrammes.map((p) => {
            const isMaths = p.stream === 'maths' || p.name?.toLowerCase().includes('math');
            const isBio = p.stream === 'bio' || p.name?.toLowerCase().includes('bio');
            return (
              <div
                key={p.id}
                onClick={() => navigate(`/admin/academic/programme/${p.id}`)}
                className="p-5 rounded-2xl bg-[var(--tile)] border border-[var(--line)] flex flex-col justify-between gap-4 transition hover:border-[#17B8AE]/60 hover:shadow-lg group cursor-pointer relative"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-lg shrink-0 overflow-hidden shadow-xs">
                        {renderLogo(p.logo, '🎓')}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${
                          isMaths
                            ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                            : isBio
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                            : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                        }`}
                      >
                        {isMaths ? 'Physical Science' : isBio ? 'Biological Science' : 'General'}
                      </span>
                      {p.code && (
                        <span className="text-[11px] font-mono text-[var(--mu)]">{p.code}</span>
                      )}
                    </div>

                    <span className="text-xs font-extrabold text-[#17B8AE] px-2.5 py-1 rounded-lg bg-[#17B8AE]/10 border border-[#17B8AE]/20">
                      Rs. {p.price ? Number(p.price).toLocaleString() : '0.00'}
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-[var(--tx)] group-hover:text-[#17B8AE] transition-colors">{p.name}</h3>

                  <div className="flex items-center gap-1.5 text-xs text-[var(--mu)] mt-1">
                    <User size={13} />
                    <span>{p.lecturerName || 'Assigned Department Lecturer'}</span>
                  </div>

                  {p.description && (
                    <p className="text-xs text-[var(--mu)] mt-2 line-clamp-2 leading-relaxed">
                      {p.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-xs text-[var(--mu)] pt-3 border-t border-[var(--line)]">
                  <div className="flex items-center gap-1 text-[#17B8AE] font-bold group-hover:translate-x-1 transition-transform">
                    <span>Manage Years & Intakes</span>
                    <ChevronRight size={13} />
                  </div>
                  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEditProgramme(p);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[var(--tile2)] text-[var(--tx)] hover:bg-[#17B8AE] hover:text-[#0B0F14] transition flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <Edit2 size={12} />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDeleteProgramme(p);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[var(--tile2)] text-red-400 hover:bg-red-500 hover:text-white transition flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <Trash2 size={12} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE PROGRAMME MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#F26A21]/20 text-[#F26A21]">
                  <GraduationCap size={20} />
                </span>
                <h3 className="text-lg font-bold">Create Additional Academic Programme</h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Programme Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Advanced Physics / Chemistry / ICT"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Stream *
                  </label>
                  <select
                    value={formData.stream}
                    onChange={(e) => setFormData({ ...formData, stream: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  >
                    <option value="maths">Physical Science (Maths)</option>
                    <option value="bio">Biological Science (Bio)</option>
                    <option value="general">General / Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Programme Code
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SM-MATH-2026"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Lecturer Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Eng. S. Senanayake"
                    value={formData.lecturerName}
                    onChange={(e) => setFormData({ ...formData, lecturerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Fee / Price (Rs.)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 4500"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Programme Logo (Upload Image or Select Emoji)
                </label>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-xl shrink-0 overflow-hidden shadow-inner">
                    {renderLogo(formData.logo, '🎓')}
                  </div>
                  <div className="flex-1 flex flex-col gap-1">
                    <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] transition shadow-xs w-fit">
                      <Upload size={13} className="text-[#17B8AE]" />
                      <span>{uploading ? 'Uploading...' : 'Upload Logo Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) =>
                          handleFileUpload(e, (url) => setFormData((prev) => ({ ...prev, logo: url })))
                        }
                      />
                    </label>
                    {formData.logo && (formData.logo.startsWith('/') || formData.logo.startsWith('http')) && (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, logo: '🎓' }))}
                        className="text-[10px] text-red-400 hover:underline text-left cursor-pointer"
                      >
                        Reset to default emoji
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {emojiList.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setFormData({ ...formData, logo: em })}
                      className={`w-9 h-9 rounded-xl border text-lg flex items-center justify-center cursor-pointer ${
                        formData.logo === em
                          ? 'border-[#17B8AE] bg-[#17B8AE]/20'
                          : 'border-[var(--line)] bg-[var(--tile2)]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Short curriculum summary or schedule details…"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#F26A21] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md"
                >
                  Create Programme
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROGRAMME MODAL */}
      {editModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#17B8AE]/20 text-[#17B8AE]">
                  <Edit2 size={20} />
                </span>
                <h3 className="text-lg font-bold">Edit Programme #{targetProgramme?.id}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Programme Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Stream *
                  </label>
                  <select
                    value={formData.stream}
                    onChange={(e) => setFormData({ ...formData, stream: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  >
                    <option value="maths">Physical Science (Maths)</option>
                    <option value="bio">Biological Science (Bio)</option>
                    <option value="general">General / Other</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Programme Code
                  </label>
                  <input
                    type="text"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Lecturer Name
                  </label>
                  <input
                    type="text"
                    value={formData.lecturerName}
                    onChange={(e) => setFormData({ ...formData, lecturerName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                    Fee / Price (Rs.)
                  </label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Programme Logo (Upload Image or Select Emoji)
                </label>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-xl shrink-0 overflow-hidden shadow-inner">
                    {renderLogo(formData.logo, '🎓')}
                  </div>
                  <div className="flex-1 flex flex-col gap-1">
                    <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] transition shadow-xs w-fit">
                      <Upload size={13} className="text-[#17B8AE]" />
                      <span>{uploading ? 'Uploading...' : 'Upload Logo Image'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) =>
                          handleFileUpload(e, (url) => setFormData((prev) => ({ ...prev, logo: url })))
                        }
                      />
                    </label>
                    {formData.logo && (formData.logo.startsWith('/') || formData.logo.startsWith('http')) && (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, logo: '🎓' }))}
                        className="text-[10px] text-red-400 hover:underline text-left cursor-pointer"
                      >
                        Reset to default emoji
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {emojiList.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setFormData({ ...formData, logo: em })}
                      className={`w-9 h-9 rounded-xl border text-lg flex items-center justify-center cursor-pointer ${
                        formData.logo === em
                          ? 'border-[#17B8AE] bg-[#17B8AE]/20'
                          : 'border-[var(--line)] bg-[var(--tile2)]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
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

      {/* DELETE CONFIRMATION MODAL */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)] text-center">
            <div className="w-12 h-12 rounded-full bg-red-500/20 text-red-500 flex items-center justify-center mx-auto mb-3">
              <AlertTriangle size={24} />
            </div>
            <h3 className="text-lg font-bold">Delete Programme?</h3>
            <p className="text-xs text-[var(--mu)] mt-1 mb-5">
              Are you sure you want to delete &quot;{targetProgramme?.name}&quot;? This action cannot be undone.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--tile2)] text-[var(--tx)] hover:bg-[var(--line)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-5 py-2 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-600 cursor-pointer shadow-md"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EDIT HERO TILE MODAL */}
      {editHeroModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-[var(--tile)] border border-[var(--line)] shadow-2xl p-6 text-[var(--tx)]">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
                  <Sparkles size={20} />
                </span>
                <h3 className="text-lg font-bold">
                  Edit {editHeroModalOpen === 'maths' ? 'Combined Mathematics' : 'Biology'} Hero Tile
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditHeroModalOpen(null)}
                className="p-1 rounded-lg hover:bg-[var(--tile2)] text-[var(--mu)] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleHeroSubmit} className="flex flex-col gap-4 mt-4">
              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Hero Title *
                </label>
                <input
                  type="text"
                  required
                  value={heroFormData.title}
                  onChange={(e) => setHeroFormData({ ...heroFormData, title: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Programme Subtitle
                </label>
                <input
                  type="text"
                  value={heroFormData.sinhalaSubtitle}
                  onChange={(e) =>
                    setHeroFormData({ ...heroFormData, sinhalaSubtitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Badge Text
                </label>
                <input
                  type="text"
                  value={heroFormData.badge}
                  onChange={(e) => setHeroFormData({ ...heroFormData, badge: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Logo / Icon (Emoji or Image Upload)
                </label>
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-xl bg-[var(--tile2)] border border-[var(--line)] flex items-center justify-center text-xl shrink-0 overflow-hidden shadow-inner">
                    {renderLogo(heroFormData.logo, '📐')}
                  </div>
                  <div className="flex-1 flex flex-col gap-1">
                    <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] transition shadow-xs w-fit">
                      <Upload size={13} className="text-[#17B8AE]" />
                      <span>{uploading ? 'Uploading...' : 'Upload Custom Logo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={uploading}
                        onChange={(e) =>
                          handleFileUpload(e, (url) => setHeroFormData((prev) => ({ ...prev, logo: url })))
                        }
                      />
                    </label>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  {['📐', '⚙️', '🩺', '🧬', '⚡', '🧪', '🔬', '💻', '🎯', '🚀', '⭐', '🎓'].map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() => setHeroFormData({ ...heroFormData, logo: em })}
                      className={`w-9 h-9 rounded-xl border text-lg flex items-center justify-center cursor-pointer ${
                        heroFormData.logo === em
                          ? 'border-[#17B8AE] bg-[#17B8AE]/20'
                          : 'border-[var(--line)] bg-[var(--tile2)]'
                      }`}
                    >
                      {em}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Or enter custom emoji / image URL..."
                  value={heroFormData.logo}
                  onChange={(e) => setHeroFormData({ ...heroFormData, logo: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Background Artwork Image (Upload or Presets)
                </label>
                <div className="flex items-center gap-3 mb-2">
                  {heroFormData.bgImage && (
                    <img
                      src={heroFormData.bgImage}
                      alt="Artwork Preview"
                      className="w-16 h-10 rounded-xl object-cover border border-[var(--line)] shadow-inner shrink-0"
                    />
                  )}
                  <label className="cursor-pointer inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] hover:border-[#17B8AE] text-xs font-bold text-[var(--tx)] transition shadow-xs w-fit">
                    <Upload size={13} className="text-[#17B8AE]" />
                    <span>{uploading ? 'Uploading...' : 'Upload AI Artwork Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) =>
                        handleFileUpload(e, (url) => setHeroFormData((prev) => ({ ...prev, bgImage: url })))
                      }
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() =>
                      setHeroFormData({
                        ...heroFormData,
                        bgImage: '/erp/courses/maths-engineering-bg.png',
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] hover:border-cyan-400 cursor-pointer"
                  >
                    📐 Engineer Blueprint AI
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setHeroFormData({
                        ...heroFormData,
                        bgImage: '/erp/courses/bio-medical-bg.png',
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-[var(--tile2)] border border-[var(--line)] text-xs text-[var(--tx)] hover:border-emerald-400 cursor-pointer"
                  >
                    🩺 Doctor Medical AI
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="/erp/courses/maths-engineering-bg.png"
                  value={heroFormData.bgImage}
                  onChange={(e) => setHeroFormData({ ...heroFormData, bgImage: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-xs font-mono text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--mu)] uppercase tracking-wider block mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={heroFormData.description}
                  onChange={(e) =>
                    setHeroFormData({ ...heroFormData, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--tile2)] border border-[var(--line)] text-sm text-[var(--tx)] focus:outline-none focus:border-[#17B8AE]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--line)]">
                <button
                  type="button"
                  onClick={() => setEditHeroModalOpen(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-[var(--mu)] hover:bg-[var(--tile2)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#17B8AE] text-[#0B0F14] text-xs font-bold hover:brightness-110 cursor-pointer shadow-md flex items-center gap-1.5"
                >
                  <Save size={14} />
                  <span>Save Tile Settings</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
