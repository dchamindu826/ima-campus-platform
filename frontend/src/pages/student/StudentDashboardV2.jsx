import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { Menu, AlertTriangle, Lock } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import SidebarV2 from './components/SidebarV2';
import EnrollmentTab from './components/EnrollmentTab';
import PaymentHistory from './components/PaymentHistory';
import MyClassroom from './components/MyClassroom'; 
import StudentOverview from './components/StudentOverview';
import DeliveryHub from './components/DeliveryHub';
import ProfileSettings from './components/ProfileSettings';
import WebInquiryWidget from './components/WebInquiryWidget';
import ProgressPage from './components/ProgressPage';
import AnnouncementsPage from './components/AnnouncementsPage';

const urlParams = new URLSearchParams(window.location.search);
const ghostToken = urlParams.get('token');
const isGhostMode = urlParams.get('embedded') === 'true';

if (isGhostMode && ghostToken) {
    const originalGetItem = Storage.prototype.getItem;
    Storage.prototype.getItem = function(key) {
        if (key === 'token' || key === 'userToken') return ghostToken;
        return originalGetItem.apply(this, arguments);
    };
    axios.defaults.headers.common['Authorization'] = `Bearer ${ghostToken}`;
}

const StudentDashboardV2 = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate(); 
  const { isDarkMode, toggleThemeMode } = useTheme();

  const urlBusinessId = searchParams.get('businessId');

  useEffect(() => {
    if (!isGhostMode && ghostToken) {
        localStorage.setItem('token', ghostToken);
        localStorage.setItem('userToken', ghostToken); 
    }

    if (urlBusinessId && !isGhostMode) {
        localStorage.setItem('selectedBusiness', urlBusinessId); 
        localStorage.setItem('businessId', urlBusinessId); 
    }

    if (ghostToken || urlBusinessId) {
        const cleanUrl = isGhostMode ? `${location.pathname}?embedded=true` : location.pathname;
        navigate(cleanUrl, { replace: true });
    }
  }, [ghostToken, urlBusinessId, location.pathname, navigate]);
  
  const [activeTab, setActiveTab] = useState(location.state?.activeTab || 'home'); 

  useEffect(() => {
      if (location.state?.activeTab) {
          setActiveTab(location.state.activeTab);
      }
  }, [location.state?.activeTab]);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Pages mount the first time they are opened and then stay mounted (keeps their state).
  const [visited, setVisited] = useState(() => new Set([activeTab]));
  useEffect(() => {
      setVisited((prev) => (prev.has(activeTab) ? prev : new Set([...prev, activeTab])));
      const panel = document.getElementById('lms-main-scroll');
      if (panel) panel.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeTab]);
  const [loading, setLoading] = useState(true);
  const [businesses, setBusinesses] = useState([]);
  const [alerts, setAlerts] = useState([]); 

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [enrollRes, dashRes] = await Promise.allSettled([
          axios.get('/student/available-enrollments'),
          axios.get('/student/dashboard')
        ]);
        if (enrollRes.status === 'fulfilled') {
          setBusinesses(enrollRes.value.data?.businesses || []);
        }
        if (dashRes.status === 'fulfilled') {
          setAlerts(dashRes.value.data?.alerts || []);
        }
      } catch (error) {
        console.error('API Error:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleLogout = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
  };

  if (loading) {
      return (
          <div id="lms-root" className="flex h-[100dvh] items-center justify-center bg-[var(--sr-bg)]">
              <div className="flex flex-col items-center gap-3">
                  <div className="relative w-14 h-14">
                      <div className="absolute inset-0 border-4 border-[#F26B25]/20 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-[#F26B25] rounded-full border-t-transparent animate-spin"></div>
                  </div>
                  <span className="text-xs font-bold text-[var(--sr-muted)] uppercase tracking-widest">Loading your classroom…</span>
              </div>
          </div>
      );
  }

  const pages = {
      home: <StudentOverview setActiveTab={setActiveTab} />,
      mycourses: <MyClassroom setActiveTab={setActiveTab} />,
      progress: <ProgressPage setActiveTab={setActiveTab} />,
      announcements: <AnnouncementsPage active={activeTab === 'announcements'} />,
      courses: <EnrollmentTab businesses={businesses} setActiveTab={setActiveTab} />,
      history: <PaymentHistory />,
      delivery: <DeliveryHub />,
      profile: <ProfileSettings />,
  };

  return (
    <div id="lms-root" className="lms-shell sunrise min-h-[100dvh] w-full relative overflow-hidden font-sans transition-colors duration-300 bg-[var(--sr-bg)] text-[var(--sr-text)]">

      {/* Sunrise ambient: warm cream by day, deep navy by night (logo colours only) */}
      <div
        className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-500"
        style={{
          backgroundImage: isDarkMode
            ? 'radial-gradient(900px 520px at 95% -10%, rgba(242,107,37,0.14) 0%, transparent 60%), radial-gradient(760px 520px at 10% 110%, rgba(29,189,179,0.10) 0%, transparent 60%), linear-gradient(180deg, #0B0F1A 0%, #0A0E18 100%)'
            : 'radial-gradient(900px 520px at 95% -10%, rgba(242,107,37,0.20) 0%, transparent 60%), radial-gradient(760px 520px at 8% 110%, rgba(29,189,179,0.16) 0%, transparent 60%), linear-gradient(180deg, #FFF6EC 0%, #FFF3E6 100%)'
        }}
      />

      <div className="flex h-[100dvh] w-full relative z-10 overflow-hidden">

          <SidebarV2
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            handleLogout={handleLogout}
          />

          <main className="flex-1 flex flex-col h-full overflow-hidden relative z-10 w-full">

            {/* Mobile top bar */}
            <div className="lg:hidden px-4 pt-3 pb-2 flex items-center justify-between shrink-0">
              <button
                onClick={() => setSidebarOpen(true)}
                className="h-11 px-4 rounded-2xl bg-[#0E0E12] text-white flex items-center gap-2 text-[13px] font-extrabold cursor-pointer"
                aria-label="Open menu"
              >
                <Menu size={18} /> Menu
              </button>
              <img src="/logo.png" alt="SM48" className="h-7 w-auto object-contain" />
            </div>

            <div id="lms-main-scroll" className="lms-main-panel flex-1 overflow-y-auto sr-scroll w-full">
              <div className="w-full max-w-[1320px] min-h-full px-4 pb-10 pt-2 sm:px-6 lg:px-8 lg:pt-7 mx-auto">

                {alerts.length > 0 && (
                    <div className="mb-5 space-y-2.5">
                        {alerts.map((alert, idx) => {
                            const danger = alert.type === 'danger' || alert.type === 'locked';
                            return (
                                <div key={idx} className={`p-4 rounded-3xl flex items-start gap-3.5 ${danger ? 'bg-[var(--sr-danger-soft)] text-[var(--sr-danger)]' : 'bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)]'}`}>
                                    <span className="w-9 h-9 rounded-xl bg-white/60 dark:bg-white/10 flex items-center justify-center shrink-0">
                                      {alert.type === 'locked' ? <Lock size={17} /> : <AlertTriangle size={17} />}
                                    </span>
                                    <div className="pt-0.5">
                                        <h4 className="m-0 font-extrabold text-[11px] uppercase tracking-wider mb-0.5">{alert.type === 'locked' ? 'Action required' : 'Campus notice'}</h4>
                                        <p className="m-0 text-[13.5px] font-semibold leading-relaxed">{alert.msg}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {Object.entries(pages).map(([key, node]) => (
                    visited.has(key) ? (
                        <div key={key} className={activeTab === key ? 'sr-fade' : 'hidden'}>{node}</div>
                    ) : null
                ))}

              </div>
            </div>
          </main>
      </div>
      <WebInquiryWidget businesses={businesses} setActiveTab={setActiveTab} />
    </div>
  );
};

export default StudentDashboardV2;
