import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export default function BentoHeader({ onOpenPaymentModal }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef(null);

  // Close search popover on outside click
  useEffect(() => {
    function handleClickOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Keyboard shortcut ⌘K / Ctrl+K
  useEffect(() => {
    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        const input = document.getElementById('bento-global-search');
        input?.focus();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const routeMeta = {
    '/admin/dashboard': { section: 'Overview', title: 'Dashboard' },
    '/admin/academic': { section: 'Academics', title: 'Courses & Intakes' },
    '/admin/content-hub': { section: 'Academics', title: 'Content Hub' },
    '/admin/paper-guider-hub': { section: 'Academics', title: 'Papers & Exams' },
    '/paper-marker/workplace': { section: 'Academics', title: 'Marking Queue' },
    '/admin/students': { section: 'Academics', title: 'Students' },
    '/admin/class-timetable': { section: 'Academics', title: 'Attendance & Timetable' },
    '/admin/system-tasks': { section: 'Academics', title: 'Tasks' },
    '/admin/finance': { section: 'Finance', title: 'Payments & Revenue' },
    '/admin/roster': { section: 'Administration', title: 'Staff Roster' },
    '/delivery/dashboard': { section: 'Administration', title: 'Delivery Hub' },
    '/admin/staff-management': { section: 'Administration', title: 'Staff Management' },
  };

  const getRouteMeta = () => {
    if (location.pathname.includes('/academic/programme/') && location.pathname.includes('/intake/')) {
      return { section: 'Academics', title: 'Intake Management (Subjects & Faculty)' };
    }
    if (location.pathname.includes('/academic/programme/')) {
      return { section: 'Academics', title: 'Programme Structure (Years & Intakes)' };
    }
    return routeMeta[location.pathname] || {
      section: 'Overview',
      title: 'Dashboard',
    };
  };

  const current = getRouteMeta();

  const navItems = [
    { title: 'Dashboard', group: 'Overview', path: '/admin/dashboard' },
    { title: 'Courses & Intakes', group: 'Academics', path: '/admin/academic' },
    { title: 'Content Hub', group: 'Academics', path: '/admin/content-hub' },
    { title: 'Papers & Exams', group: 'Academics', path: '/admin/paper-guider-hub' },
    { title: 'Marking Queue', group: 'Academics', path: '/paper-marker/workplace' },
    { title: 'Students', group: 'Academics', path: '/admin/students' },
    { title: 'Attendance', group: 'Academics', path: '/admin/class-timetable' },
    { title: 'Payments', group: 'Finance', path: '/admin/finance' },
    { title: 'Roster', group: 'Administration', path: '/admin/roster' },
    { title: 'Delivery Hub', group: 'Administration', path: '/delivery/dashboard' },
    { title: 'Staff Management', group: 'Administration', path: '/admin/staff-management' },
  ];

  const searchResults = searchQuery.trim()
    ? navItems.filter((i) =>
        i.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        i.group.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : navItems.slice(0, 6);

  return (
    <header className="topbar">
      <div className="crumbs">
        <small>{current.section}</small>
        <h1>{current.title}</h1>
      </div>

      <div className="gsearch" ref={searchRef}>
        <svg
          className="search-icon"
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <line x1="21" y1="21" x2="16.65" y2="16.65" />
        </svg>

        <input
          id="bento-global-search"
          type="search"
          placeholder="Search across ERP (Courses, Students, Staff, Payments)… ⌘K"
          value={searchQuery}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchOpen(true);
          }}
          className="!text-[#0F172A] dark:!text-[#F2F4F5] !bg-white dark:!bg-[#0D1114] placeholder:!text-slate-400 dark:placeholder:!text-[var(--mu)]"
          aria-label="Search navigation"
        />

        <div className="search-right-tools">
          {searchQuery && (
            <button
              type="button"
              className="search-clear-btn"
              title="Clear Search"
              onClick={() => setSearchQuery('')}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
          <kbd>⌘K</kbd>
        </div>

        {searchOpen && (
          <div className="gresults-popover" role="listbox">
            <div className="gresults-head">
              <span className="section-pill">Navigation Jump</span>
              <small style={{ fontSize: 11, color: 'var(--mu, #98A3AC)' }}>
                {searchResults.length} {searchResults.length === 1 ? 'item' : 'items'}
              </small>
            </div>
            <div className="gresults-list">
              {searchResults.length === 0 ? (
                <div style={{ padding: '16px 12px', fontSize: 13, color: 'var(--mu)' }}>
                  No matching sections found for "{searchQuery}".
                </div>
              ) : (
                searchResults.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    className="gresults-row"
                    onClick={() => {
                      setSearchOpen(false);
                      setSearchQuery('');
                      navigate(item.path);
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2, textAlign: 'left' }}>
                      <strong style={{ fontSize: 13, color: 'var(--tx)' }}>{item.title}</strong>
                      <span style={{ fontSize: 11, color: 'var(--mu)' }}>{item.group}</span>
                    </div>
                    <span className="gresults-action">Jump →</span>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Action Button: Create Programme ONLY on main Courses & Intakes page, otherwise Record Payment */}
      <div className="drop-wrap">
        {(location.pathname === '/admin/academic' || location.pathname === '/academic' || location.pathname === '/manager/courses') ? (
          <button
            type="button"
            className="btn or"
            style={{ textDecoration: 'none', background: '#F26B25', color: '#FFFFFF', fontWeight: 800, borderRadius: 14, padding: '9px 18px', display: 'flex', alignItems: 'center', gap: 6, border: 0, cursor: 'pointer', boxShadow: '0 8px 20px -6px rgba(242, 107, 37, 0.5)' }}
            onClick={() => window.dispatchEvent(new CustomEvent('open-create-programme-modal'))}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Create Programme
          </button>
        ) : (
          <Link
            to="/admin/finance"
            className="btn or"
            style={{ textDecoration: 'none', background: '#F26B25', color: '#FFFFFF', fontWeight: 800, borderRadius: 14, padding: '9px 18px', display: 'flex', alignItems: 'center', gap: 6, boxShadow: '0 8px 20px -6px rgba(242, 107, 37, 0.5)' }}
            onClick={onOpenPaymentModal}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            Record Payment
          </Link>
        )}
      </div>

      {/* Notifications Button */}
      <div className="drop-wrap">
        <button
          className="ibtn"
          type="button"
          aria-label="Notifications"
          title="Notifications"
          style={{ width: 38, height: 38, borderRadius: 12, border: '1px solid var(--line, #20272D)', background: 'var(--tile, #111518)', color: 'var(--mu, #98A3AC)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />
          </svg>
        </button>
      </div>
    </header>
  );
}
