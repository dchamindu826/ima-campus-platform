import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import React, { useState, useEffect } from 'react';
import axios from '../../api/axios';
import { Menu, AlertTriangle, Info, Lock, Sparkles } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import SidebarV2 from './components/SidebarV2';
import EnrollmentTab from './components/EnrollmentTab';
import PaymentHistory from './components/PaymentHistory';
import MyClassroom from './components/MyClassroom'; 
import StudentOverview from './components/StudentOverview';
import DeliveryHub from './components/DeliveryHub';
import ProfileSettings from './components/ProfileSettings';
import WebInquiryWidget from './components/WebInquiryWidget';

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
          <div className="flex h-[100dvh] items-center justify-center bg-slate-50 dark:bg-[#070b12] transition-colors">
              <div className="flex flex-col items-center gap-3">
                  <div className="relative w-14 h-14">
                      <div className="absolute inset-0 border-4 border-rose-500/20 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-rose-600 rounded-full border-t-transparent animate-spin"></div>
                  </div>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                      Loading LMS Portal...
                  </span>
              </div>
          </div>
      );
  }

  return (
    <div id="lms-root" className="lms-shell min-h-[100dvh] w-full relative overflow-hidden font-sans transition-colors duration-300 bg-[#FBF7F3] text-slate-900 dark:bg-[#070b12] dark:text-white">
      
      {/* Crisp Bright Studio Light / Deep Midnight Ambient Background */}
      <div 
        className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-500"
        style={{
          backgroundImage: isDarkMode
            ? 'radial-gradient(circle at 15% 15%, rgba(242, 107, 37, 0.08) 0%, transparent 45%), radial-gradient(circle at 85% 85%, rgba(29, 189, 179, 0.06) 0%, transparent 45%), radial-gradient(circle at 50% 50%, #070B12 0%, #03060A 100%)'
            : 'radial-gradient(900px 520px at 92% -8%, rgba(255, 166, 102, 0.30) 0%, transparent 60%), radial-gradient(760px 520px at 8% 108%, rgba(45, 212, 191, 0.22) 0%, transparent 60%), radial-gradient(620px 420px at 55% 45%, rgba(255, 237, 213, 0.55) 0%, transparent 70%), linear-gradient(150deg, #FFF8F2 0%, #F6F8FF 50%, #F0FBF8 100%)'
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

          <main className="flex-1 flex flex-col h-full overflow-hidden relative z-10 w-full lg:py-4 lg:pr-4 lg:pl-3">
            
            {/* Mobile-only Compact Drawer Toggle (Top desktop banner removed) */}
            <div className="lg:hidden px-3.5 pt-3 pb-2 flex items-center justify-between bg-white/80 backdrop-blur-xl dark:bg-[#0c121e]/90 border-b border-orange-100 dark:border-white/10 shrink-0">
              <button 
                onClick={() => setSidebarOpen(true)} 
                className="p-2 rounded-xl text-slate-700 hover:text-slate-900 dark:text-slate-200 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 border border-slate-200/80 dark:border-white/10 transition-all cursor-pointer flex items-center gap-2 text-xs font-bold"
                aria-label="Open Navigation Menu"
              >
                <Menu size={18} />
                <span>Menu</span>
              </button>
              <img src="/logo.png" alt="SM48" className="h-6 w-auto object-contain dark:brightness-100 brightness-0 opacity-85" />
            </div>

            {/* Main Content Area - Luminous Crisp Surface Panel */}
            <div className="lms-main-panel flex-1 overflow-y-auto lg:rounded-[32px] bg-white/40 backdrop-blur-xl dark:bg-[#0c121e]/85 border-t lg:border border-white/80 dark:border-white/10 shadow-[0_20px_60px_-24px_rgba(194,94,34,0.22)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] relative w-full custom-scrollbar">
              <div className="w-full min-h-full p-3 sm:p-5 md:p-6 lg:p-7 mx-auto transition-all duration-300">
                
                {/* Administrative / Fee Alerts */}
                {alerts.length > 0 && (
                    <div className="mb-6 space-y-3">
                        {alerts.map((alert, idx) => (
                            <div 
                                key={idx} 
                                className={`p-4 rounded-2xl flex items-start gap-3.5 border shadow-sm relative overflow-hidden transition-all
                                ${alert.type === 'danger' || alert.type === 'locked'
                                    ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/20 text-rose-900 dark:text-rose-200' 
                                    : 'bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/20 text-amber-900 dark:text-amber-200'}`}
                            >
                                <div className={`p-2 rounded-xl shrink-0 ${
                                    alert.type === 'danger' || alert.type === 'locked'
                                        ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300' 
                                        : 'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-300'
                                }`}>
                                  {alert.type === 'locked' ? <Lock size={18} /> : <AlertTriangle size={18} />}
                                </div>
                                <div className="pt-0.5">
                                    <h4 className="font-bold text-xs uppercase tracking-wider mb-0.5">
                                        {alert.type === 'locked' ? 'Action Required' : 'Campus Notice'}
                                    </h4>
                                    <p className="text-xs sm:text-sm font-medium leading-relaxed opacity-90">{alert.msg}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Tab Router Content Panels */}
                <div className="w-full min-h-full relative">
                    
                    <div className={`transition-all duration-300 ease-in-out ${activeTab === 'home' ? 'opacity-100 translate-y-0 visible' : 'opacity-0 translate-y-3 invisible h-0 overflow-hidden absolute'}`}>
                        <StudentOverview setActiveTab={setActiveTab} />
                    </div>

                    <div className={`transition-all duration-300 ease-in-out ${activeTab === 'courses' ? 'opacity-100 translate-y-0 visible' : 'opacity-0 translate-y-3 invisible h-0 overflow-hidden absolute'}`}>
                        <EnrollmentTab businesses={businesses} setActiveTab={setActiveTab} />
                    </div>

                    <div className={`transition-all duration-300 ease-in-out ${activeTab === 'history' ? 'opacity-100 translate-y-0 visible' : 'opacity-0 translate-y-3 invisible h-0 overflow-hidden absolute'}`}>
                        <PaymentHistory />
                    </div>

                    <div className={`transition-all duration-300 ease-in-out ${activeTab === 'mycourses' ? 'opacity-100 translate-y-0 visible' : 'opacity-0 translate-y-3 invisible h-0 overflow-hidden absolute'}`}>
                        <MyClassroom setActiveTab={setActiveTab} />
                    </div>

                    <div className={`transition-all duration-300 ease-in-out ${activeTab === 'delivery' ? 'opacity-100 translate-y-0 visible' : 'opacity-0 translate-y-3 invisible h-0 overflow-hidden absolute'}`}>
                        <DeliveryHub />
                    </div>

                    <div className={`transition-all duration-300 ease-in-out ${activeTab === 'profile' ? 'opacity-100 translate-y-0 visible' : 'opacity-0 translate-y-3 invisible h-0 overflow-hidden absolute'}`}>
                        <ProfileSettings />
                    </div>

                </div>
                
              </div>
            </div>
          </main>
      </div>
      <WebInquiryWidget businesses={businesses} setActiveTab={setActiveTab} />
    </div>
  );
};

export default StudentDashboardV2;
