import React, { useState, useEffect } from 'react';
import { LayoutDashboard, BookOpen, Wallet, Video, Settings, LogOut, X, Truck, Sun, Moon, Sunrise, Sunset, Clock } from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';
import { resolveAvatarUrl } from '../../../utils/avatarUtils';
import axios from '../../../api/axios';

const SKY_STYLES = `
@keyframes sm48CloudDriftSlow {
  0% { transform: translateX(-18px); opacity: 0.72; }
  50% { transform: translateX(22px); opacity: 0.92; }
  100% { transform: translateX(-18px); opacity: 0.72; }
}
@keyframes sm48CloudDriftReverse {
  0% { transform: translateX(16px); opacity: 0.55; }
  50% { transform: translateX(-20px); opacity: 0.8; }
  100% { transform: translateX(16px); opacity: 0.55; }
}
@keyframes sm48SunFloat {
  0%, 100% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(-4px) scale(1.04); }
}
@keyframes sm48SunSetGentle {
  0%, 100% { transform: translateY(0px) scale(1); }
  50% { transform: translateY(6px) scale(0.97); }
}
@keyframes sm48StarTwinkle {
  0%, 100% { opacity: 0.25; transform: scale(0.85); }
  50% { opacity: 1; transform: scale(1.2); }
}
@keyframes sm48GlowPulse {
  0%, 100% { opacity: 0.45; transform: scale(1); }
  50% { opacity: 0.78; transform: scale(1.12); }
}
`;

const getColomboParts = (date, overrideHour) => {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Colombo',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour12: false,
    });
    const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
    const parsedHour = Number(parts.hour) % 24;
    const hour = typeof overrideHour === 'number' && !Number.isNaN(overrideHour) ? overrideHour : parsedHour;
    const minute = Number(parts.minute) || 0;
    const timeLabel = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Colombo',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date);
    const dateLabel = `${parts.weekday}, ${parts.month} ${parts.day}`;
    return { hour, minute, timeLabel, dateLabel };
  } catch {
    const hour = typeof overrideHour === 'number' ? overrideHour : date.getHours();
    return {
      hour,
      minute: date.getMinutes(),
      timeLabel: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }),
      dateLabel: date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
    };
  }
};

const SidebarV2 = ({ activeTab, setActiveTab, sidebarOpen, setSidebarOpen, handleLogout }) => {
    const { isDarkMode, toggleThemeMode } = useTheme();
    const [now, setNow] = useState(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const [currentUser, setCurrentUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('user') || '{}') || {};
        } catch {
            return {};
        }
    });

    useEffect(() => {
        const handleUserUpdate = () => {
            try {
                setCurrentUser(JSON.parse(localStorage.getItem('user') || '{}') || {});
            } catch (e) {}
        };
        window.addEventListener('storage', handleUserUpdate);
        window.addEventListener('user-updated', handleUserUpdate);
        return () => {
            window.removeEventListener('storage', handleUserUpdate);
            window.removeEventListener('user-updated', handleUserUpdate);
        };
    }, []);

    const avatarPic = resolveAvatarUrl(
        currentUser.image,
        currentUser.phone || currentUser.whatsapp,
        axios.defaults.baseURL
    );

    const studentName = currentUser.fName
        ? `${currentUser.fName} ${currentUser.lName || ''}`.trim()
        : (currentUser.firstName ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() : 'Student');
    const firstName = currentUser.fName || currentUser.firstName || 'Student';

    const overrideHour = typeof window !== 'undefined' && typeof window.__SM48_FORCE_HOUR === 'number'
        ? window.__SM48_FORCE_HOUR
        : null;
    const { hour, minute, timeLabel, dateLabel } = getColomboParts(now, overrideHour);

    const timePhase =
        hour >= 5 && hour < 12
            ? 'morning'
            : hour >= 12 && hour < 17
              ? 'afternoon'
              : hour >= 17 && hour < 19
                ? 'evening'
                : 'night';

    // Continuous sunset progress between 17:00 (0.0) and 19:00 (1.0)
    const sunsetProgress = timePhase === 'evening'
        ? Math.min(1, Math.max(0, ((hour - 17) * 60 + minute) / 120))
        : 0.45;

    const skyConfig = {
        morning: {
            greeting: 'Good Morning',
            subtitle: 'Fresh start for today',
            badge: 'Morning',
            Icon: Sunrise,
            gradient: isDarkMode
                ? 'linear-gradient(155deg, #1E3A8A 0%, #2563EB 36%, #EA580C 78%, #F59E0B 100%)'
                : 'linear-gradient(155deg, #2563EB 0%, #38BDF8 42%, #FB923C 82%, #FBBF24 100%)',
            accentText: 'text-amber-200',
            borderGlow: isDarkMode ? 'border-amber-400/25 shadow-[0_10px_28px_-10px_rgba(245,158,11,0.4)]' : 'border-amber-300/35 shadow-[0_12px_28px_-10px_rgba(242,107,37,0.45)]',
        },
        afternoon: {
            greeting: 'Good Afternoon',
            subtitle: 'Keep your focus sharp',
            badge: 'Afternoon',
            Icon: Sun,
            gradient: isDarkMode
                ? 'linear-gradient(155deg, #075985 0%, #0284C7 48%, #0D9488 100%)'
                : 'linear-gradient(155deg, #0284C7 0%, #38BDF8 50%, #1DBDB3 100%)',
            accentText: 'text-cyan-100',
            borderGlow: isDarkMode ? 'border-cyan-400/25 shadow-[0_10px_28px_-10px_rgba(29,189,179,0.35)]' : 'border-sky-300/40 shadow-[0_12px_28px_-10px_rgba(14,165,233,0.4)]',
        },
        evening: {
            greeting: 'Good Evening',
            subtitle: 'Golden hour study vibe',
            badge: 'Sunset',
            Icon: Sunset,
            gradient: isDarkMode
                ? 'linear-gradient(170deg, #1E1B4B 0%, #6D28D9 34%, #EA580C 72%, #F59E0B 100%)'
                : 'linear-gradient(170deg, #312E81 0%, #7C3AED 34%, #F26B25 74%, #FBBF24 100%)',
            accentText: 'text-orange-200',
            borderGlow: isDarkMode ? 'border-orange-400/30 shadow-[0_10px_28px_-10px_rgba(242,107,37,0.45)]' : 'border-orange-300/40 shadow-[0_12px_28px_-10px_rgba(242,107,37,0.45)]',
        },
        night: {
            greeting: 'Good Night',
            subtitle: 'Calm night revision',
            badge: 'Night',
            Icon: Moon,
            gradient: isDarkMode
                ? 'linear-gradient(165deg, #040916 0%, #0E1C3F 52%, #132C52 88%, #15435E 100%)'
                : 'linear-gradient(165deg, #09132B 0%, #172B56 54%, #1B3B6F 88%, #1C5873 100%)',
            accentText: 'text-teal-200',
            borderGlow: isDarkMode ? 'border-indigo-400/20 shadow-[0_10px_28px_-10px_rgba(29,189,179,0.22)]' : 'border-indigo-300/25 shadow-[0_12px_28px_-10px_rgba(15,23,42,0.45)]',
        },
    }[timePhase];

    const menuItems = [
        { id: 'home', label: 'Overview', icon: LayoutDashboard },
        { id: 'mycourses', label: 'My Classroom', icon: Video, badge: 'Live' },
        { id: 'courses', label: 'Explore Courses', icon: BookOpen },
        { id: 'delivery', label: 'Delivery Hub', icon: Truck },
        { id: 'history', label: 'Payments', icon: Wallet },
        { id: 'profile', label: 'Settings', icon: Settings },
    ];

    return (
        <>
            <style>{SKY_STYLES}</style>
            {/* Mobile Backdrop Overlay */}
            <div
                className={`fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden transition-opacity duration-300 ${
                    sidebarOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
                }`}
                onClick={() => setSidebarOpen(false)}
            />

            {/* Persistent Dark Detached Island Sidebar (Always dark in both Light and Dark mode) */}
            <aside
                className={`sm48-dark-sidebar dark-preserve fixed lg:static top-0 left-0 h-full lg:h-[calc(100vh-32px)] lg:my-4 lg:ml-4 w-72 lg:w-[276px] z-50 flex flex-col transition-transform duration-300 ease-out
                bg-[#091022] border-r lg:border border-white/10
                lg:rounded-3xl shadow-2xl lg:shadow-[0_16px_42px_rgba(9,16,34,0.22)]
                ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
                style={{ backgroundColor: '#091022', color: '#F1F5F9' }}
            >
                {/* Logo & Brand Tile */}
                <div className="pt-5 pb-3 px-5 flex flex-col items-center justify-center relative shrink-0">
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="lg:hidden absolute top-4 right-4 p-2 rounded-xl text-slate-300 hover:text-white bg-white/10 hover:bg-white/20 transition-all cursor-pointer"
                        aria-label="Close sidebar"
                    >
                        <X size={18} />
                    </button>

                    <div
                        className="w-full flex items-center justify-center p-2.5 rounded-2xl border border-white/10 mb-2"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.04)' }}
                    >
                        <img
                            src="/logo.png"
                            alt="SM48"
                            className="h-8 w-auto object-contain drop-shadow-sm"
                            onError={(e) => {
                                e.target.style.display = 'none';
                            }}
                        />
                    </div>

                    <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F26B25]/15 border border-[#F26B25]/30">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#F26B25] animate-pulse"></span>
                        <span className="text-[10px] font-bold text-[#FF9259] uppercase tracking-widest">
                            Student LMS
                        </span>
                    </div>
                </div>

                {/* Navigation Menu */}
                <nav className="flex-1 min-h-0 overflow-y-auto py-1.5 px-3.5 space-y-1 custom-scrollbar">
                    {menuItems.map((item) => {
                        const isActive = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                onClick={() => { setActiveTab(item.id); setSidebarOpen(false); }}
                                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl font-semibold transition-all duration-200 cursor-pointer ${
                                    isActive
                                        ? 'bg-gradient-to-r from-[#F26B25] to-[#FF7832] shadow-lg shadow-[#F26B25]/30 scale-[1.01]'
                                        : 'hover:bg-white/[0.08]'
                                }`}
                                style={{ color: isActive ? '#FFFFFF' : '#CBD5E1' }}
                            >
                                <div className="flex items-center gap-3">
                                    <item.icon
                                        size={18}
                                        strokeWidth={isActive ? 2.4 : 2}
                                        style={{ color: isActive ? '#FFFFFF' : '#94A3B8' }}
                                    />
                                    <span className="text-sm tracking-tight" style={{ color: isActive ? '#FFFFFF' : '#E2E8F0' }}>
                                        {item.label}
                                    </span>
                                </div>
                                {item.badge && (
                                    <span
                                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider ${
                                            isActive
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#1DBDB3]/20 text-[#45D9CF] border border-[#1DBDB3]/30'
                                        }`}
                                    >
                                        {item.badge}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </nav>

                {/* Animated Time-of-Day & Live Clock Sky Card */}
                <div className="px-3.5 pb-3 pt-1 shrink-0">
                    <div
                        className={`relative overflow-hidden rounded-2xl border p-3.5 text-white transition-all duration-700 ${skyConfig.borderGlow}`}
                        style={{ background: skyConfig.gradient }}
                    >
                        {/* Animated Sky Elements */}
                        <div className="absolute inset-0 pointer-events-none overflow-hidden">
                            {/* Twinkling Stars for Night / Late Evening */}
                            {(timePhase === 'night' || timePhase === 'evening') && (
                                <>
                                    <span className="absolute top-2.5 left-4 w-1 h-1 rounded-full bg-white" style={{ animation: 'sm48StarTwinkle 3.2s ease-in-out infinite' }} />
                                    <span className="absolute top-6 left-14 w-1.5 h-1.5 rounded-full bg-teal-200" style={{ animation: 'sm48StarTwinkle 4.4s ease-in-out 0.8s infinite' }} />
                                    <span className="absolute top-3 right-16 w-1 h-1 rounded-full bg-white" style={{ animation: 'sm48StarTwinkle 2.8s ease-in-out 1.4s infinite' }} />
                                    {timePhase === 'night' && (
                                        <>
                                            <span className="absolute top-10 left-8 w-1 h-1 rounded-full bg-indigo-200" style={{ animation: 'sm48StarTwinkle 3.9s ease-in-out 0.4s infinite' }} />
                                            <span className="absolute top-8 right-24 w-1 h-1 rounded-full bg-white" style={{ animation: 'sm48StarTwinkle 5s ease-in-out 1.1s infinite' }} />
                                        </>
                                    )}
                                </>
                            )}

                            {/* Sun (Morning / Afternoon / Setting Evening) or Crescent Moon (Night) */}
                            {timePhase === 'night' ? (
                                <div
                                    className="absolute top-3 right-4 w-9 h-9 flex items-center justify-center"
                                    style={{ animation: 'sm48SunFloat 6s ease-in-out infinite' }}
                                >
                                    <div
                                        className="absolute inset-0 rounded-full bg-teal-300/25 blur-md"
                                        style={{ animation: 'sm48GlowPulse 4s ease-in-out infinite' }}
                                    />
                                    <svg viewBox="0 0 36 36" className="w-8 h-8 relative drop-shadow-[0_0_8px_rgba(224,242,254,0.85)]">
                                        <path
                                            d="M24.5 23.2A10.5 10.5 0 0 1 13.8 6.5a10.5 10.5 0 1 0 14.9 14.9 10.3 10.3 0 0 1-4.2 1.8Z"
                                            fill="#E0F2FE"
                                        />
                                    </svg>
                                </div>
                            ) : (
                                <div
                                    className="absolute right-4 transition-all duration-1000"
                                    style={{
                                        top: timePhase === 'evening'
                                            ? `${28 + sunsetProgress * 28}%`
                                            : timePhase === 'morning'
                                              ? '16%'
                                              : '10%',
                                        animation: timePhase === 'evening'
                                            ? 'sm48SunSetGentle 6s ease-in-out infinite'
                                            : 'sm48SunFloat 5.5s ease-in-out infinite',
                                    }}
                                >
                                    <div
                                        className={`w-12 h-12 rounded-full blur-md ${
                                            timePhase === 'evening' ? 'bg-orange-400/60' : timePhase === 'morning' ? 'bg-amber-300/55' : 'bg-yellow-200/50'
                                        }`}
                                        style={{ animation: 'sm48GlowPulse 4s ease-in-out infinite' }}
                                    />
                                    <div
                                        className={`absolute inset-1.5 rounded-full shadow-lg ${
                                            timePhase === 'evening'
                                                ? 'bg-gradient-to-b from-amber-200 via-orange-400 to-rose-500 shadow-orange-500/50'
                                                : timePhase === 'morning'
                                                  ? 'bg-gradient-to-b from-yellow-100 via-amber-300 to-orange-400 shadow-amber-400/50'
                                                  : 'bg-gradient-to-b from-white via-yellow-200 to-amber-300 shadow-yellow-300/50'
                                        }`}
                                    />
                                </div>
                            )}

                            {/* Drifting Soft Layered Clouds */}
                            <svg
                                viewBox="0 0 120 40"
                                className="absolute top-3 right-1 w-24 h-8 text-white/30"
                                style={{ animation: 'sm48CloudDriftSlow 11s ease-in-out infinite' }}
                            >
                                <path
                                    fill="currentColor"
                                    d="M25 32h66a11 11 0 0 0 2-21.8A16 16 0 0 0 62 7a14 14 0 0 0-25 5.4A10 10 0 0 0 25 32Z"
                                />
                            </svg>
                            <svg
                                viewBox="0 0 120 40"
                                className="absolute top-8 left-6 w-20 h-7 text-white/20"
                                style={{ animation: 'sm48CloudDriftReverse 14s ease-in-out infinite' }}
                            >
                                <path
                                    fill="currentColor"
                                    d="M20 32h62a10 10 0 0 0 1.5-19.8A14 14 0 0 0 56 9a12 12 0 0 0-22 4.5A9 9 0 0 0 20 32Z"
                                />
                            </svg>

                            {/* Soft Horizon Silhouette */}
                            <svg
                                viewBox="0 0 240 54"
                                preserveAspectRatio="none"
                                className="absolute bottom-0 left-0 right-0 w-full h-10 text-slate-950/45"
                            >
                                <path
                                    fill="currentColor"
                                    d="M0 34 Q 42 14, 96 28 T 192 22 Q 220 18, 240 28 L 240 54 L 0 54 Z"
                                />
                            </svg>

                            {/* Readability Gradient Scrim */}
                            <div
                                className="absolute inset-0"
                                style={{
                                    background: 'linear-gradient(180deg, rgba(6,10,22,0.08) 0%, rgba(6,10,22,0.34) 52%, rgba(6,10,22,0.72) 100%)',
                                }}
                            />
                        </div>

                        {/* Foreground Content */}
                        <div className="relative z-10 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                                <span
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border border-white/20 text-[10px] font-extrabold uppercase tracking-wider ${skyConfig.accentText}`}
                                    style={{ backgroundColor: 'rgba(6, 10, 22, 0.52)' }}
                                >
                                    <skyConfig.Icon size={11} />
                                    <span>{skyConfig.badge}</span>
                                </span>
                                <span
                                    className="text-[9px] font-bold uppercase tracking-widest text-white/90 px-1.5 py-0.5 rounded-md border border-white/15"
                                    style={{ backgroundColor: 'rgba(6, 10, 22, 0.45)' }}
                                >
                                    SLT
                                </span>
                            </div>

                            <div>
                                <p className="text-sm font-black tracking-tight text-white drop-shadow-sm leading-tight truncate">
                                    {skyConfig.greeting}, {firstName}
                                </p>
                                <p className="text-[11px] font-medium text-white/85 leading-tight mt-0.5">
                                    {skyConfig.subtitle}
                                </p>
                            </div>

                            <div className="pt-2 border-t border-white/15 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                    <Clock size={12} className="text-white/90 shrink-0" />
                                    <span className="font-mono text-xs font-extrabold tracking-tight text-white">
                                        {timeLabel}
                                    </span>
                                </div>
                                <span className="text-[10px] font-semibold text-white/80 truncate">
                                    {dateLabel}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer Controls & User Island */}
                <div className="p-3.5 shrink-0 mt-auto space-y-2.5 border-t border-white/10 lg:rounded-b-3xl">
                    {/* Theme Mode Toggle (Light / Dark) */}
                    <div
                        className="p-1 rounded-2xl border border-white/10 flex items-center gap-1"
                        style={{ backgroundColor: 'rgba(4, 9, 22, 0.72)' }}
                    >
                        <button
                            type="button"
                            onClick={() => isDarkMode && toggleThemeMode()}
                            className="flex-1 flex items-center justify-center gap-2 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                            style={{
                                backgroundColor: !isDarkMode ? '#FFFFFF' : 'transparent',
                                color: !isDarkMode ? '#0E1A33' : '#CBD5E1',
                            }}
                        >
                            <Sun size={14} style={{ color: !isDarkMode ? '#F26B25' : '#94A3B8' }} />
                            <span>Light</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => !isDarkMode && toggleThemeMode()}
                            className="flex-1 flex items-center justify-center gap-2 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
                            style={{
                                backgroundColor: isDarkMode ? 'rgba(255, 255, 255, 0.14)' : 'transparent',
                                color: isDarkMode ? '#FFFFFF' : '#CBD5E1',
                            }}
                        >
                            <Moon size={14} style={{ color: isDarkMode ? '#45D9CF' : '#94A3B8' }} />
                            <span>Dark</span>
                        </button>
                    </div>

                    {/* Student Info Island */}
                    <div
                        onClick={() => { setActiveTab('profile'); setSidebarOpen(false); }}
                        className="flex items-center gap-3 p-2 rounded-2xl border border-white/10 cursor-pointer hover:bg-white/[0.08] transition-all"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.04)' }}
                        title="View profile settings"
                    >
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#F26B25] to-[#1DBDB3] p-0.5 shrink-0 shadow-sm">
                            <div className="w-full h-full rounded-[10px] bg-[#0D1830] overflow-hidden flex items-center justify-center">
                                {avatarPic ? (
                                    <img
                                        src={avatarPic}
                                        alt="Avatar"
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            e.target.onerror = null;
                                            e.target.src = resolveAvatarUrl(null, currentUser.phone || currentUser.whatsapp, axios.defaults.baseURL);
                                        }}
                                    />
                                ) : (
                                    <span className="text-white text-xs font-bold">
                                        {(studentName || 'ST').substring(0, 2).toUpperCase()}
                                    </span>
                                )}
                            </div>
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-xs font-bold text-white truncate" style={{ color: '#FFFFFF' }}>
                                {studentName}
                            </p>
                            <p className="text-[11px] text-slate-300 truncate" style={{ color: '#94A3B8' }}>
                                {currentUser.phone || currentUser.whatsapp || 'Enrolled Student'}
                            </p>
                        </div>
                    </div>

                    {/* Sign Out Button */}
                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-2xl font-bold text-xs border border-white/12 transition-all cursor-pointer hover:bg-rose-500/20"
                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.05)', color: '#E2E8F0' }}
                    >
                        <LogOut size={15} strokeWidth={2.2} style={{ color: '#FB7185' }} />
                        <span>Sign Out</span>
                    </button>
                </div>
            </aside>
        </>
    );
};

export default SidebarV2;
