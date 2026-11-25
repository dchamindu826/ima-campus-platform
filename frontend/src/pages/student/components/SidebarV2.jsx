import React, { useEffect, useState } from 'react';
import {
  LayoutGrid, MonitorPlay, TrendingUp, Megaphone, Compass, Wallet, Truck, UserRound,
  LogOut, X, Sun, Moon, ChevronDown, Radio, CalendarClock, CheckCircle2
} from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';
import { resolveAvatarUrl } from '../../../utils/avatarUtils';
import axios from '../../../api/axios';
import SkyClock from './sunrise/SkyClock';
import { useLiveClasses, joinLiveClass, liveTimeLabel } from './sunrise/useLiveClasses';

/**
 * SM48 Student LMS sidebar — "Sunrise" design.
 * Always black (light + dark). Few menus: 5 main items + a folded "My account" group.
 * Live class card (Join = attendance) and an animated time-of-day clock at the bottom.
 */
const MAIN = [
  { id: 'home', label: 'Home', icon: LayoutGrid },
  { id: 'mycourses', label: 'My Classroom', icon: MonitorPlay },
  { id: 'progress', label: 'Progress', icon: TrendingUp },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'courses', label: 'Explore Courses', icon: Compass },
];
const ACCOUNT = [
  { id: 'history', label: 'Payments', icon: Wallet },
  { id: 'delivery', label: 'Delivery', icon: Truck },
  { id: 'profile', label: 'Profile', icon: UserRound },
];

const SEEN_KEY = 'sm48_announcements_seen_at';

const SidebarV2 = ({ activeTab, setActiveTab, sidebarOpen, setSidebarOpen, handleLogout }) => {
  const { isDarkMode, toggleThemeMode } = useTheme();
  const { liveNow, next, reload } = useLiveClasses();
  const [accountOpen, setAccountOpen] = useState(ACCOUNT.some((a) => a.id === activeTab));
  const [unseen, setUnseen] = useState(0);
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}') || {}; } catch { return {}; }
  });

  useEffect(() => {
    const onUser = () => { try { setUser(JSON.parse(localStorage.getItem('user') || '{}') || {}); } catch { /* ignore */ } };
    window.addEventListener('storage', onUser);
    window.addEventListener('user-updated', onUser);
    return () => { window.removeEventListener('storage', onUser); window.removeEventListener('user-updated', onUser); };
  }, []);

  useEffect(() => { if (ACCOUNT.some((a) => a.id === activeTab)) setAccountOpen(true); }, [activeTab]);

  // unread announcements badge
  useEffect(() => {
    let alive = true;
    const count = async () => {
      try {
        const res = await axios.get('/student/announcements');
        const seenAt = Number(localStorage.getItem(SEEN_KEY) || 0);
        if (alive) setUnseen((res.data || []).filter((a) => new Date(a.createdAt).getTime() > seenAt).length);
      } catch { /* ignore */ }
    };
    count();
    const onSeen = () => setUnseen(0);
    window.addEventListener('sm48-announcements-seen', onSeen);
    const t = setInterval(count, 5 * 60000);
    return () => { alive = false; clearInterval(t); window.removeEventListener('sm48-announcements-seen', onSeen); };
  }, []);

  const firstName = user.fName || user.firstName || 'Student';
  const fullName = `${firstName} ${user.lName || user.lastName || ''}`.trim();
  const avatar = resolveAvatarUrl(user.image, user.phone || user.whatsapp, axios.defaults.baseURL);
  const initials = fullName.split(' ').filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('') || 'S';

  const go = (id) => { setActiveTab(id); setSidebarOpen(false); };

  const Item = ({ item, small = false }) => {
    const on = activeTab === item.id;
    const Icon = item.icon;
    return (
      <button
        type="button"
        onClick={() => go(item.id)}
        data-tab={item.id}
        aria-current={on ? 'page' : undefined}
        className={`group w-full flex items-center gap-3 rounded-2xl text-left transition-all ${small ? 'pl-11 pr-3 py-2.5 text-[13px]' : 'px-3 py-2.5 text-[14px]'} font-bold ${
          on ? 'bg-[#F26B25] text-white shadow-[0_10px_24px_-10px_rgba(242,107,37,0.85)]' : 'text-[#C9C9D2] hover:text-white hover:bg-white/[0.06]'
        }`}
      >
        {!small && (
          <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${on ? 'bg-white/20' : 'bg-white/[0.05] group-hover:bg-white/10'}`}>
            <Icon size={17} strokeWidth={2.2} />
          </span>
        )}
        {small && <Icon size={15} strokeWidth={2.2} className="-ml-7 mr-1 opacity-80" />}
        <span className="flex-1 truncate">{item.label}</span>
        {item.id === 'mycourses' && liveNow && (
          <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded-full bg-[#E5384F] text-white flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" /> LIVE
          </span>
        )}
        {item.id === 'announcements' && unseen > 0 && (
          <span className={`min-w-5 h-5 px-1.5 rounded-full text-[10.5px] font-black flex items-center justify-center ${on ? 'bg-white text-[#F26B25]' : 'bg-[#F26B25] text-white'}`}>{unseen > 9 ? '9+' : unseen}</span>
        )}
      </button>
    );
  };

  return (
    <>
      <div
        className={`fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300 ${sidebarOpen ? 'opacity-100 visible' : 'opacity-0 invisible'}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-[284px] lg:w-[276px] shrink-0 p-3 lg:py-4 lg:pl-4 lg:pr-0 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        aria-label="Student menu"
      >
        <div className="sm48-dark-sidebar dark-preserve h-full rounded-[28px] bg-[#0E0E12] text-white flex flex-col overflow-hidden border border-white/[0.06] shadow-[0_24px_60px_-24px_rgba(0,0,0,0.6)]">
          {/* brand */}
          <div className="flex items-center gap-3 px-5 pt-5 pb-4">
            <div className="min-w-0 flex-1 flex items-center gap-3">
              <img src="/logo.png" alt="SM48" className="h-11 w-auto object-contain shrink-0" />
              <div className="text-[10.5px] font-bold tracking-[0.14em] uppercase text-[#FF9259] leading-tight border-l border-white/10 pl-3">Student<br />space</div>
            </div>
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center" aria-label="Close menu"><X size={18} /></button>
          </div>

          {/* nav */}
          <nav className="flex-1 min-h-0 overflow-y-auto px-3 space-y-1 [scrollbar-width:none]">
            {MAIN.map((it) => <Item key={it.id} item={it} />)}

            <button
              type="button"
              onClick={() => setAccountOpen((v) => !v)}
              aria-expanded={accountOpen}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-[14px] font-bold transition-all ${accountOpen ? 'text-white' : 'text-[#C9C9D2] hover:text-white hover:bg-white/[0.06]'}`}
            >
              <span className="w-8 h-8 rounded-xl bg-white/[0.05] flex items-center justify-center"><Wallet size={17} strokeWidth={2.2} /></span>
              <span className="flex-1 text-left">My account</span>
              <ChevronDown size={16} className={`transition-transform ${accountOpen ? 'rotate-180' : ''}`} />
            </button>
            <div className={`grid transition-all duration-300 ${accountOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
              <div className="overflow-hidden space-y-1">
                {ACCOUNT.map((it) => <Item key={it.id} item={it} small />)}
              </div>
            </div>
          </nav>

          {/* live class card */}
          <div className="px-3 pt-3">
            {liveNow ? (
              <button
                type="button"
                onClick={() => joinLiveClass(liveNow, reload)}
                className="w-full text-left rounded-[20px] p-3.5 bg-[#F26B25] hover:bg-[#ff7a36] transition-colors relative overflow-hidden"
              >
                <span className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/15 animate-ping [animation-duration:2.4s]" aria-hidden="true" />
                <span className="flex items-center gap-1.5 text-[10.5px] font-black tracking-[0.12em] uppercase text-white/90">
                  <Radio size={13} /> Live now {liveNow.attended && <CheckCircle2 size={13} className="ml-auto" />}
                </span>
                <span className="block mt-1 text-[14px] font-black leading-snug truncate">{liveNow.courseName || liveNow.title}</span>
                <span className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#0E0E12] py-2.5 text-[13px] font-black">
                  {liveNow.attended ? 'Re-join class' : 'Join & mark attendance'}
                </span>
              </button>
            ) : next ? (
              <div className="rounded-[20px] p-3.5 bg-white/[0.05] border border-white/[0.06]">
                <span className="flex items-center gap-1.5 text-[10.5px] font-black tracking-[0.12em] uppercase text-[#6FE3D9]"><CalendarClock size={13} /> Next live class</span>
                <span className="block mt-1 text-[13.5px] font-bold truncate">{next.courseName || next.title}</span>
                <span className="block text-[12px] text-[#9A9AA5]">{liveTimeLabel(next)}</span>
              </div>
            ) : null}
          </div>

          {/* clock + theme + profile */}
          <div className="p-3 space-y-2.5">
            <SkyClock name={firstName} />
            <div className="flex items-center gap-2">
              <div className="flex flex-1 bg-white/[0.05] rounded-2xl p-1" role="group" aria-label="Theme">
                <button type="button" onClick={() => isDarkMode && toggleThemeMode()} aria-pressed={!isDarkMode}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-bold transition-all ${!isDarkMode ? 'bg-white text-[#0E0E12]' : 'text-[#9A9AA5]'}`}>
                  <Sun size={14} /> Light
                </button>
                <button type="button" onClick={() => !isDarkMode && toggleThemeMode()} aria-pressed={isDarkMode}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-[12px] font-bold transition-all ${isDarkMode ? 'bg-[#F26B25] text-white' : 'text-[#9A9AA5]'}`}>
                  <Moon size={14} /> Dark
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.05] p-2">
              <button type="button" onClick={() => go('profile')} className="flex items-center gap-2.5 min-w-0 flex-1 text-left">
                {avatar ? (
                  <img src={avatar} alt="" className="w-10 h-10 rounded-xl object-cover" />
                ) : (
                  <span className="w-10 h-10 rounded-xl bg-[#1DBDB3] text-[#0B1226] font-black flex items-center justify-center text-[14px]">{initials}</span>
                )}
                <span className="min-w-0">
                  <span className="block text-[13px] font-bold truncate">{fullName}</span>
                  <span className="block text-[11px] text-[#9A9AA5] truncate">{user.phone || user.whatsapp || ''}</span>
                </span>
              </button>
              <button type="button" onClick={handleLogout} title="Sign out" aria-label="Sign out"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-[#9A9AA5] hover:text-[#ff6b6b] hover:bg-[#E5384F]/15 transition-colors">
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default SidebarV2;
