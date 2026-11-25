import React, { useState, useMemo, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTheme } from '../../contexts/ThemeContext';
import {
  LayoutDashboard,
  GraduationCap,
  TrendingUp,
  FolderOpen,
  FileText,
  Edit3,
  Calendar,
  BookOpen,
  MessageCircle,
  MessageSquare,
  Lock,
  PhoneCall,
  Repeat,
  Inbox,
  Users,
  BarChart3,
  Target,
  Settings,
  Truck,
  Clock,
  CheckCircle2,
  Package,
  FileSpreadsheet,
  CreditCard,
  Wallet,
  Smartphone,
  Banknote,
  History,
  FileCheck2,
  DownloadCloud,
  UserCheck,
  CalendarDays,
  CheckSquare,
  Megaphone,
  Database,
  Brain,
  Sparkles,
  Mic,
  Video,
  Bot,
  Image,
  Headphones,
  Briefcase,
  Clapperboard,
  ChevronRight,
  ChevronLeft,
  MessageSquareHeart,
} from 'lucide-react';

export default function BentoSidebar({
  collapsed,
  onToggleCollapse,
  loggedInUser,
  handleLogout,
  onCloseMobileDrawer,
}) {
  const location = useLocation();
  const { isDarkMode, toggleThemeMode } = useTheme();
  const [filterQuery, setFilterQuery] = useState('');

  useEffect(() => {
    const el = document.querySelector('.mi.on');
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [location.pathname]);

  const rawRole = loggedInUser?.role || 'STAFF';
  const roleName = rawRole.replace(/_/g, ' ');
  const displayName = loggedInUser?.firstName
    ? `${loggedInUser.firstName} ${loggedInUser.lastName || ''}`.trim()
    : 'System Admin';
  const displayPhone = loggedInUser?.phone || loggedInUser?.email || '0700000000';
  const initial = displayName.charAt(0).toUpperCase();

  // All sections and modules from IMA Campus, preserved 100%
  const allSections = [
    {
      group: 'OVERVIEW',
      items: [
        { label: 'Dashboard', path: '/admin/dashboard', icon: <LayoutDashboard size={17} /> },
        { label: 'Courses & Intakes', path: '/admin/academic', icon: <GraduationCap size={17} /> },
      ],
    },
    {
      group: 'ACADEMICS (LMS)',
      items: [
        { label: 'Content Hub', path: '/admin/content-hub', icon: <FolderOpen size={17} /> },
        { label: 'Class Timetable', path: '/workspace/timetable', aliasPaths: ['/admin/class-timetable'], icon: <Calendar size={17} /> },
      ],
    },
    {
      group: 'COORDINATION & CRM',
      items: [
        { label: 'Free Seminar CRM', path: '/workspace/crm', icon: <MessageCircle size={17} /> },
        { label: 'Call Campaign', path: '/workspace/call-campaign', icon: <PhoneCall size={17} /> },
        { label: 'After Seminar CRM', path: '/workspace/after-seminar-crm', icon: <Repeat size={17} /> },
        { label: 'Web Inquiries', path: '/workspace/web-inquiries', icon: <Inbox size={17} /> },
        { label: 'Student Data Center', path: '/admin/student-center', icon: <Users size={17} /> },
        { label: 'Call Campaign Data Center', path: '/admin/call-campaign-data-center', icon: <BarChart3 size={17} /> },
        { label: 'Paid Campaign', path: '/admin/paid-campaign', icon: <Target size={17} /> },
      ],
    },
    {
      group: 'CRM SETUP',
      items: [
        { label: 'CRM Setup', path: '/admin/crm-setup', icon: <Settings size={17} /> },
      ],
    },
    {
      group: 'OPERATIONS & DELIVERY',
      items: [
        { label: 'Delivery Hub', path: '/delivery/dashboard?tab=overview', aliasPaths: ['/delivery/dashboard'], icon: <Truck size={17} /> },
        { label: 'Pending & Holds', path: '/delivery/dashboard?tab=pending', icon: <Clock size={17} /> },
        { label: 'Delivered Packages', path: '/delivery/dashboard?tab=delivered', icon: <CheckCircle2 size={17} /> },
        { label: 'Tute Stock & Calendar', path: '/manager/tute-stock', icon: <Package size={17} /> },
        { label: 'Stock Reports', path: '/delivery/dashboard?tab=reports', icon: <FileSpreadsheet size={17} /> },
      ],
    },
    {
      group: 'FINANCE & SALARIES',
      items: [
        { label: 'Manage Payments', path: '/admin/payments', aliasPaths: ['/admin/finance'], icon: <CreditCard size={17} /> },
        { label: 'Petty Cash', path: '/petty-cash', icon: <Wallet size={17} /> },
        { label: 'WhatsApp Billing', path: '/admin/whatsapp-billing', icon: <Smartphone size={17} /> },
        { label: 'Teachers Salary', path: '/admin/teacher-salary', icon: <Banknote size={17} /> },
        { label: 'Salary Cycle History', path: '/admin/teacher-salary-history', icon: <History size={17} /> },
        { label: 'Finance Matrix', path: '/admin/finance-matrix', icon: <FileCheck2 size={17} /> },
        { label: 'Data Analytics & Export', path: '/admin/data-export', icon: <DownloadCloud size={17} /> },
      ],
    },
    {
      group: 'STAFF & ADMINISTRATION',
      items: [
        { label: 'Staff Management', path: '/admin/staff', aliasPaths: ['/admin/staff-management'], icon: <UserCheck size={17} /> },
        { label: 'Staff Roster', path: '/workspace/roster', aliasPaths: ['/admin/roster'], icon: <CalendarDays size={17} /> },
        { label: 'System Tasks & Issues', path: '/admin/system-tasks', icon: <CheckSquare size={17} /> },
        { label: 'Announcements & Events', path: '/admin/announcements', icon: <Megaphone size={17} /> },
        { label: 'Class Wall', path: '/admin/class-wall', icon: <MessageSquareHeart size={17} /> },
        { label: 'Database Manager', path: '/admin/database', icon: <Database size={17} /> },
      ],
    },
    {
      group: 'AI & AUTOMATION STUDIO',
      items: [
        { label: 'LUMI AI Analyser', path: '/admin/stats-hub', icon: <Brain size={17} /> },
        { label: 'Claude Opus 5 Studio', path: '/admin/claude-opus', icon: <Sparkles size={17} /> },
        { label: 'Sinhala AI Call Agent', path: '/admin/sinhala-voice-agent', icon: <Mic size={17} /> },
        { label: 'YouTube Transcriber', path: '/admin/yt-transcriber', icon: <Video size={17} /> },
        { label: 'AI Dev Squad', path: '/admin/ai-team', icon: <Bot size={17} /> },
        { label: 'LUMI Image Generator', path: '/admin/ai-image-generator', icon: <Image size={17} /> },
      ],
    },
    {
      group: 'CALL CENTER & MEDIA',
      items: [
        { label: 'Call Center Hub', path: '/call-center/dashboard/overview', icon: <Headphones size={17} /> },
        { label: 'Social Media Job Cards', path: '/workspace/social-media-delegation', icon: <Briefcase size={17} /> },
        { label: 'AI Video Creator', path: '/social-media/manager/dashboard?tab=ai_video', icon: <Clapperboard size={17} /> },
      ],
    },
  ];

  // Filter menu items by search query
  const filteredSections = useMemo(() => {
    if (!filterQuery.trim()) return allSections;
    const q = filterQuery.toLowerCase().trim();
    return allSections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter(
          (item) =>
            item.label.toLowerCase().includes(q) ||
            sec.group.toLowerCase().includes(q) ||
            item.path.toLowerCase().includes(q)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [filterQuery]);

  const isCurrentActive = (item) => {
    const currentPath = location.pathname + location.search;
    if (item.path.includes('?')) {
      return currentPath === item.path;
    }
    if (location.pathname === item.path && !location.search) return true;
    if (item.aliasPaths && item.aliasPaths.some((p) => (location.pathname === p || location.pathname.startsWith(p)) && !location.search)) return true;
    return false;
  };

  return (
    <aside className={`side ${collapsed ? 'collapsed' : ''}`} id="sidebar">
      {/* 1. BRAND TOP BAR */}
      <div className="side-top">
        <Link to="/admin/dashboard" className="brand" title="SM48 Education Platform">
          <img
            src="/erp/logo.png"
            alt="SM48 FORTY EIGHT"
            onError={(e) => {
              e.currentTarget.src = '/logo.png';
            }}
          />
        </Link>
        <button
          type="button"
          className="collapse"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          onClick={onToggleCollapse}
        >
          {collapsed ? <ChevronRight size={17} /> : <ChevronLeft size={17} />}
        </button>
      </div>

      {/* 2. ROLE BADGE */}
      <div className="role" title={`Logged in as ${roleName}`}>
        <i />
        <span>Staff Portal · <b>{roleName}</b></span>
      </div>

      {/* 3. FILTER MENU INPUT */}
      <div className="msearch">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>
        <input
          type="text"
          placeholder="Filter menu…"
          value={filterQuery}
          onChange={(e) => setFilterQuery(e.target.value)}
          className="!text-[#F2F4F5] !bg-[#151A1F] border border-[#20272D] focus:!border-[#F26B25] placeholder:!text-[#7E8A93]"
        />
      </div>

      {/* 4. NAVIGATION MENU (ALL IMA SECTIONS) */}
      <nav className="menu" aria-label="Sidebar Navigation">
        {filteredSections.map((sec) => (
          <div key={sec.group} className="mgrp">
            <span className="grp">{sec.group}</span>
            {sec.items.map((item) => {
              const active = isCurrentActive(item);
              return (
                <Link
                  key={item.label}
                  to={item.path}
                  className={`mi ${active ? 'on' : ''}`}
                  onClick={onCloseMobileDrawer}
                  title={item.label}
                  style={active ? { background: 'linear-gradient(135deg, #F26B25 0%, #D9521A 100%)', color: '#FFFFFF', fontWeight: 700, boxShadow: '0 8px 24px -6px rgba(242, 107, 37, 0.7)' } : undefined}
                >
                  <div className="icon" style={{ color: active ? '#FFFFFF' : undefined }}>{item.icon}</div>
                  <div className="lbl" style={{ color: active ? '#FFFFFF' : undefined, fontWeight: active ? 700 : undefined }}>{item.label}</div>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* 5. FOOTER: THEME SWITCHER & USER PROFILE */}
      <div className="side-foot">
        {/* Theme Segmented Switcher */}
        <div className="seg-group" role="group" aria-label="Theme mode" style={{ display: 'flex', width: '100%' }}>
          <button
            type="button"
            className="seg"
            aria-pressed={!isDarkMode}
            onClick={() => isDarkMode && toggleThemeMode()}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px 0',
              borderRadius: 9,
              background: !isDarkMode ? '#F26B25' : 'transparent',
              color: !isDarkMode ? '#FFFFFF' : 'var(--mu, #98A3AC)',
              boxShadow: !isDarkMode ? '0 4px 14px rgba(242, 107, 37, 0.45)' : 'none',
              border: 0,
              cursor: 'pointer',
              transition: 'all .2s',
            }}
            title="Light mode"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
            </svg>
          </button>
          <button
            type="button"
            className="seg"
            aria-pressed={isDarkMode}
            onClick={() => !isDarkMode && toggleThemeMode()}
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '6px 0',
              borderRadius: 9,
              background: isDarkMode ? '#17B8AE' : 'transparent',
              color: isDarkMode ? '#0B0F14' : 'var(--mu, #98A3AC)',
              border: 0,
              cursor: 'pointer',
              transition: 'all .2s',
            }}
            title="Dark mode"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
            </svg>
          </button>
        </div>

        {/* User Profile Card */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', background: 'var(--tile, #111518)', borderRadius: 14, border: '1px solid var(--line, #1C2329)' }}>
          <div style={{ width: 34, height: 34, borderRadius: '50%', background: '#F26A21', color: '#0B0F14', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14, flexShrink: 0 }}>
            {initial}
          </div>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--tx, #F2F4F5)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {displayName}
            </span>
            <span style={{ fontSize: 11, color: 'var(--mu, #98A3AC)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {displayPhone}
            </span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Sign out"
            style={{ background: 'transparent', border: 0, color: 'var(--mu, #98A3AC)', cursor: 'pointer', padding: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, transition: 'color .2s' }}
            onMouseEnter={(e) => (e.currentTarget.style.color = '#FF7A7E')}
            onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--mu, #98A3AC)')}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
