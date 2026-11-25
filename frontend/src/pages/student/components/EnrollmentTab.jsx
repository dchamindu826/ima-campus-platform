import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import axios from '../../../api/axios';
import { UploadCloud, CreditCard, ChevronRight, Wallet, ArrowLeft, ArrowRight, CheckCircle, Tag, X, Info, Camera, Ban, Paperclip, User, BookOpen, MonitorPlay, FileSignature, Calculator, Stethoscope, Sparkles, ShieldCheck, Check, CalendarClock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '../../../contexts/ThemeContext';

import correctCdmImg from '../../../assets/correct-cdm.jpg';
import wrongCdmImg from '../../../assets/wrong-cdm.jpg';
import correctReceiptImg from '../../../assets/correct-receipt.jpg';
import wrongReceiptImg from '../../../assets/wrong-receipt.jpg';

const EnrollmentTab = ({ businesses, setActiveTab }) => {
  const { isDarkMode } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [selectionLevel, setSelectionLevel] = useState(0);
  const [selectedBusiness, setSelectedBusiness] = useState(null);
  const [selectedYearId, setSelectedYearId] = useState('all');
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [selectedClassType, setSelectedClassType] = useState('theory'); // 'theory' | 'paper'
  const [paymentPlan, setPaymentPlan] = useState(null); 

  const [activeStream, setActiveStream] = useState('All');
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [selectedSubjects, setSelectedSubjects] = useState([]);
  
  const [enrolledSubjects, setEnrolledSubjects] = useState([]); 
  const [groupPaidSubjects, setGroupPaidSubjects] = useState({}); 
  const [fullPaidSubjects, setFullPaidSubjects] = useState([]); 
  const [walletBalance, setWalletBalance] = useState(0); 
  
  const [showInstallmentPrompt, setShowInstallmentPrompt] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showSlipInstructions, setShowSlipInstructions] = useState(false); 

  const [finalPaymentType, setFinalPaymentType] = useState(null); 
  const [availableInstallmentPlan, setAvailableInstallmentPlan] = useState(null);

  const [paymentMethod, setPaymentMethod] = useState('slip'); 
  const [slipFiles, setSlipFiles] = useState([]); 
  const [remark, setRemark] = useState(''); 
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paycorpIframeUrl, setPaycorpIframeUrl] = useState(null);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // 🔥 Developer Lock State 🔥
  const [devLockClickCount, setDevLockClickCount] = useState(0);
  const [isDevUnlocked, setIsDevUnlocked] = useState(false);
  const lockTimeout = useRef(null);

  const saveEnrollmentRef = useRef();
  
  useEffect(() => {
      saveEnrollmentRef.current = saveEnrollmentToBackend;
  });

  useEffect(() => {
      if (devLockClickCount >= 5) {
          if (!isDevUnlocked) {
              setIsDevUnlocked(true);
              toast.success("Developer Mode Unlocked: Sampath IPG (Test) Enabled!", {
                  style: { background: '#10b981', color: 'white' },
                  iconTheme: { primary: 'white', secondary: '#10b981' }
              });
          }
          setDevLockClickCount(0);
      }
  }, [devLockClickCount, isDevUnlocked]);

  useEffect(() => {
      const handleMessage = async (event) => {
          if (event.data?.type === 'PAYCORP_COMPLETE') {
              setPaycorpIframeUrl(null);
              const { reqid, businessId } = event.data;
              try {
                  setIsSubmitting(true);
                  const res = await axios.post('/student/paycorp-complete', { reqid, businessId });
                  if (res.data?.success) {
                      toast.success("Payment successful! Processing enrollment...");
                      if (saveEnrollmentRef.current) {
                          await saveEnrollmentRef.current("paycorp", reqid);
                      }
                  } else {
                      toast.error("Payment failed or cancelled.");
                  }
              } catch (e) {
                  toast.error("Error verifying payment.");
              } finally {
                  setIsSubmitting(false);
                  submitLock.current = false;
              }
          }
      };
      window.addEventListener('message', handleMessage);
      return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleTitleClick = () => {
      setDevLockClickCount(prev => prev + 1);
      if (lockTimeout.current) clearTimeout(lockTimeout.current);
      lockTimeout.current = setTimeout(() => setDevLockClickCount(0), 1000);
  };
  const submitLock = useRef(false);

  const backendBaseUrl = axios.defaults.baseURL.replace('/api', '');

  const isEmojiOrTextIcon = (val) => {
      if (!val) return false;
      const s = String(val).trim();
      if (!s || s === 'null' || s === 'default.png') return false;
      if (s.startsWith('http') || s.startsWith('data:') || s.startsWith('/')) return false;
      return !/\.[a-z0-9]{2,5}$/i.test(s);
  };

  const getImageUrl = (imageName) => {
      if (!imageName || imageName === 'default.png' || imageName === 'null') return '/logo.png';
      const str = String(imageName).trim();
      if (str.startsWith('http') || str.startsWith('data:')) return str;
      if (str.startsWith('/uploads/')) return `${backendBaseUrl}${str}`;
      if (str.startsWith('/')) return str;
      return `${backendBaseUrl}/storage/icons/${str}`;
  };

  const renderLogoMedia = (val, fallbackEmoji = '🎓', imgClassName = 'w-full h-full object-cover rounded-xl', emojiClassName = 'text-xl leading-none select-none') => {
      if (isEmojiOrTextIcon(val)) {
          return <span className={emojiClassName}>{val}</span>;
      }
      if (val && val !== 'null' && val !== 'default.png') {
          return (
              <img
                  src={getImageUrl(val)}
                  alt=""
                  className={imgClassName}
                  onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/logo.png';
                  }}
              />
          );
      }
      return <span className={emojiClassName}>{fallbackEmoji}</span>;
  };

  useEffect(() => {
      axios.get('/student/my-enrolled-subjects')
           .then(res => {
               if (Array.isArray(res.data)) {
                   setEnrolledSubjects(res.data);
               } else {
                   setEnrolledSubjects(res.data.enrolledSubjects || []);
                   setGroupPaidSubjects(res.data.groupPaidSubjects || {});
                   setFullPaidSubjects(res.data.fullPaidSubjects || []);
                   setWalletBalance(res.data.walletBalance || 0);
               }
           })
           .catch(e => console.error("Error fetching enrolled subjects"));
  }, []);

  const parseStreams = (streamString) => streamString ? streamString.split(',').map(s => s.trim()).filter(s => s) : [];

  // Normalize ERP AcademicIntakes + AcademicYears into batch-compatible items
  const buildAcademicIntakes = (business) => {
    const rawIntakes = business?.academicIntakes || [];
    if (rawIntakes.length === 0) return [];
    const yearsMap = new Map((business?.academicYears || []).map(y => [String(y.id), y]));
    const fallbackPrice = Number(business?.programme?.price || 4500);
    const fallbackLecturer = business?.programme?.lecturerName || 'TBA';

    return rawIntakes.map((intake) => {
      const matchedYear = yearsMap.get(String(intake.yearId));
      const rawSubjects = Array.isArray(intake.subjects) ? intake.subjects : [];
      const hasTheorySubjects = rawSubjects.some(s => (s.type || 'theory').toLowerCase() !== 'paper');
      const hasPaperSubjects = rawSubjects.some(s => (s.type || '').toLowerCase() === 'paper');

      let rawPaymentGroups = Array.isArray(intake.paymentGroups) ? [...intake.paymentGroups] : [];
      if (rawPaymentGroups.length > 0) {
        if (intake.paymentPlan === 'monthly_only') {
          const monthlyOnly = rawPaymentGroups.filter(pg => pg.type === 'monthly');
          if (monthlyOnly.length > 0) rawPaymentGroups = monthlyOnly;
        } else if (intake.paymentPlan === 'full_only') {
          const fullOnly = rawPaymentGroups.filter(pg => pg.type !== 'monthly');
          if (fullOnly.length > 0) rawPaymentGroups = fullOnly;
        }
      } else {
        if (intake.paymentPlan === 'monthly_only') {
          rawPaymentGroups = [{ id: 'pg_monthly_default', type: 'monthly', title: 'Monthly Subscription' }];
        } else if (intake.paymentPlan === 'full_only') {
          rawPaymentGroups = [{ id: 'pg_full_default', type: 'full', title: 'Full Course Package' }];
        } else {
          rawPaymentGroups = [
            { id: 'pg_monthly_default', type: 'monthly', title: 'Monthly Plan' },
            { id: 'pg_full_default', type: 'full', title: 'Full Package' }
          ];
        }
      }

      const excludedIds = new Set(
        (intake.bundleConfig?.excludedSubjectIds || []).map(id => String(id))
      );
      let mappedBundleRules = null;
      if (
        intake.bundleOffer &&
        intake.bundleConfig?.enabled !== false &&
        Array.isArray(intake.bundleConfig?.rules) &&
        intake.bundleConfig.rules.length > 0
      ) {
        mappedBundleRules = intake.bundleConfig.rules.map(r => ({
          courseCount: Number(r.minSubjects || r.courseCount || 2),
          packagePrice: r.pricingType === 'fixed_bundle' ? Number(r.price) : null,
          pricePerCourse: r.pricingType === 'per_subject' ? Number(r.price) : null,
          fixedDiscount: r.pricingType === 'fixed_discount' ? Number(r.price) : 0,
          title: r.title || 'Bundle Offer'
        }));
      }

      let mappedInstallments = null;
      if (
        intake.installmentPlan &&
        intake.installmentConfig?.enabled !== false &&
        Array.isArray(intake.installmentConfig?.schedule) &&
        intake.installmentConfig.schedule.length > 0
      ) {
        const steps = intake.installmentConfig.schedule.map((item, idx) => ({
          step: item.installmentNumber || idx + 1,
          amount: Number(item.amount || 0),
          dueDays: item.dueDays,
          label: item.label || `Installment ${item.installmentNumber || idx + 1}`
        }));
        mappedInstallments = [{
          id: `inst_${intake.id}`,
          subjectCount: 1,
          details: JSON.stringify(steps)
        }];
      }

      const groups = [];
      rawPaymentGroups.forEach((pg, pgIdx) => {
        const pgTypeInt = pg.type === 'monthly' ? 1 : 2;
        const mapSubjectsForClassType = (targetType) =>
          rawSubjects
            .filter(s => ((s.type || 'theory').toLowerCase() === 'paper' ? 'paper' : 'theory') === targetType)
            .map(s => {
              const cfg = s.paymentGroupConfig?.[pg.id] || s.paymentGroupConfig?.[String(pg.id)] || null;
              const resolvedPrice = (cfg && cfg.amount !== undefined && cfg.amount !== null && cfg.amount !== '')
                ? Number(cfg.amount)
                : fallbackPrice;
              return {
                id: s.id,
                name: s.name,
                code: s.code || '',
                description: s.description || '',
                courseType: targetType === 'paper' ? 2 : 1,
                lecturerName: s.lecturerName || fallbackLecturer,
                lecturerTitle: s.lecturerTitle || '',
                lecturerImage: s.lecturerPhoto || null,
                price: resolvedPrice,
                sendTute: Boolean(cfg?.sendTute),
                isDiscountExcluded: excludedIds.has(String(s.id))
              };
            });

        const includeTheory = hasTheorySubjects || (!hasPaperSubjects && intake.classType !== 'paper_only');
        const includePaper = hasPaperSubjects || intake.classType === 'paper_only';

        if (includeTheory) {
          groups.push({
            id: `${pg.id}__theory`,
            rawGroupId: pg.id,
            name: pg.title || pg.name || (pgTypeInt === 1 ? 'Monthly Plan' : 'Full Package'),
            type: pgTypeInt,
            classType: 1,
            itemOrder: pgIdx,
            courses: mapSubjectsForClassType('theory'),
            discount_rules: mappedBundleRules
          });
        }
        if (includePaper) {
          groups.push({
            id: `${pg.id}__paper`,
            rawGroupId: pg.id,
            name: pg.title || pg.name || (pgTypeInt === 1 ? 'Monthly Plan' : 'Full Package'),
            type: pgTypeInt,
            classType: 2,
            itemOrder: pgIdx,
            courses: mapSubjectsForClassType('paper'),
            discount_rules: mappedBundleRules
          });
        }
      });

      const resolvedBatchType =
        intake.classType === 'both' || (hasTheorySubjects && hasPaperSubjects)
          ? 3
          : (intake.classType === 'paper_only' || (hasPaperSubjects && !hasTheorySubjects))
            ? 2
            : 1;

      return {
        id: `intake_${intake.id}`,
        intakeId: intake.id,
        isAcademicIntake: true,
        name: intake.name,
        logo: intake.logo || matchedYear?.logo || business?.programme?.logo || business?.logo,
        yearId: intake.yearId,
        isCommon: Boolean(intake.isCommon),
        yearTitle: intake.yearTitle || matchedYear?.title || '',
        yearDuration: intake.yearDuration || matchedYear?.duration || '',
        yearNote: matchedYear?.note || '',
        type: resolvedBatchType,
        paymentPlan: intake.paymentPlan || 'both',
        bundleOffer: Boolean(mappedBundleRules && mappedBundleRules.length > 0),
        bundleRulesList: mappedBundleRules || [],
        installmentPlan: Boolean(mappedInstallments && mappedInstallments.length > 0),
        installmentSchedule: mappedInstallments ? JSON.parse(mappedInstallments[0].details) : [],
        installment_plans_parsed: mappedInstallments,
        groups,
        description: matchedYear?.title
          ? `${matchedYear.title}${matchedYear.duration ? ` • ${matchedYear.duration}` : ''}`
          : (business?.programme?.name || '')
      };
    });
  };

  const getAllBusinessBatches = () => {
    if (!selectedBusiness) return [];
    const erpIntakes = buildAcademicIntakes(selectedBusiness);
    if (erpIntakes.length > 0) return erpIntakes;
    return selectedBusiness.batches || [];
  };

  const getFilteredBatches = () => {
    const allBatches = getAllBusinessBatches();
    if (!selectedYearId || selectedYearId === 'all') return allBatches;
    return allBatches.filter(b => b.isCommon || String(b.yearId) === String(selectedYearId));
  };

  const getBatchCourseCounts = (batch) => {
    let theoryCount = 0;
    let paperCount = 0;
    const seenTheory = new Set();
    const seenPaper = new Set();

    (batch?.groups || []).forEach(g => {
        const gClassType = parseInt(g.classType || 1, 10);
        (g.courses || []).forEach(c => {
            const cleanName = (c.name || '').trim().toLowerCase();
            const cType = parseInt(c.courseType || gClassType || 1, 10);
            if (cType === 2) {
                if (!seenPaper.has(cleanName)) {
                    seenPaper.add(cleanName);
                    paperCount++;
                }
            } else {
                if (!seenTheory.has(cleanName)) {
                    seenTheory.add(cleanName);
                    theoryCount++;
                }
            }
        });
    });

    return { theoryCount, paperCount };
  };

  const findBestDefaultGroup = (groups, plan) => {
    if (!groups || groups.length === 0) return null;
    if (plan !== 'monthly') return groups[0];

    const now = new Date();
    const monthNames = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
    const sinhalaMonths = ["ජනවාරි", "පෙබරවාරි", "මාර්තු", "අප්‍රේල්", "මැයි", "ජූනි", "ජූලි", "අගෝස්තු", "සැප්තැම්බර්", "ඔක්තෝබර්", "නොවැම්බර්", "දෙසැම්බර්"];
    const curMonth = monthNames[now.getMonth()];
    const curSinMonth = sinhalaMonths[now.getMonth()];

    // 1. Try to find the group matching current calendar month
    const curMonthGroup = groups.find(g => {
      const name = (g.name || '').toLowerCase();
      return name.includes(curMonth) || name.includes(curSinMonth);
    });

    if (curMonthGroup) {
      const paidInCur = groupPaidSubjects[curMonthGroup.id] || [];
      const totalInCur = curMonthGroup.courses?.length || 0;
      if (totalInCur === 0 || paidInCur.length < totalInCur) {
        return curMonthGroup;
      }
      // If current month is already fully paid, pick next month in order
      const curIdx = groups.findIndex(g => g.id === curMonthGroup.id);
      if (curIdx !== -1 && curIdx + 1 < groups.length) {
        return groups[curIdx + 1];
      }
      return curMonthGroup;
    }

    // 2. Fallback: find the first group with unpaid subjects
    const unpaidGroup = groups.find(g => {
      const paid = groupPaidSubjects[g.id] || [];
      const total = g.courses?.length || 0;
      return total === 0 || paid.length < total;
    });

    return unpaidGroup || groups[0];
  };

  const openBusinessWorkspace = (business) => {
    setSelectedBusiness(business);
    setSelectedYearId('all');
    setSelectedBatch(null);
    setPaymentPlan(null);
    setSelectedGroup(null);
    setSelectedSubjects([]);
    setActiveStream('All');
    setSelectionLevel(1);
  };

  const proceedToPaymentOrSubjects = (batch, classType) => {
    const targetType = classType === 'paper' ? 2 : 1;
    const availableGroups = (batch?.groups || []).filter(g => parseInt(g.classType || 1, 10) === targetType);
    const hasMonthly = availableGroups.some(g => g.type === 1);
    const hasFull = availableGroups.some(g => g.type !== 1);

    setSelectedSubjects([]);
    setActiveStream('All');

    if (hasMonthly && hasFull) {
      setPaymentPlan(null);
      setSelectedGroup(null);
      setSelectionLevel(3); // Step 3: One-Time vs Monthly Bento
    } else if (hasMonthly) {
      setPaymentPlan('monthly');
      const mGroups = availableGroups.filter(g => g.type === 1).sort((a, b) => a.itemOrder - b.itemOrder);
      setSelectedGroup(findBestDefaultGroup(mGroups, 'monthly') || mGroups[0] || null);
      setSelectionLevel(4); // Step 4: Subjects & Checkout
    } else if (hasFull) {
      setPaymentPlan('full');
      const fGroups = availableGroups.filter(g => g.type !== 1).sort((a, b) => a.itemOrder - b.itemOrder);
      setSelectedGroup(fGroups[0] || null);
      setSelectionLevel(4); // Step 4: Subjects & Checkout
    } else {
      setPaymentPlan(null);
      setSelectedGroup(null);
      setSelectionLevel(4);
    }
  };

  const handleBatchSelect = (batch) => {
    setSelectedBatch(batch);
    setSelectedSubjects([]);
    setActiveStream('All');

    const bType = parseInt(batch?.type || 1, 10);
    const { theoryCount, paperCount } = getBatchCourseCounts(batch);
    const hasTheoryGroups = (batch?.groups || []).some(g => parseInt(g.classType || 1, 10) === 1);
    const hasPaperGroups = (batch?.groups || []).some(g => parseInt(g.classType || 1, 10) === 2);

    const hasBothStreams = (bType === 3 || bType === 4) ||
                           (paperCount > 0 && theoryCount > 0) ||
                           (hasPaperGroups && hasTheoryGroups);

    if (hasBothStreams) {
      setSelectionLevel(2); // Step 2: Paper vs Theory Bento
    } else if (bType === 2 || (paperCount > 0 && theoryCount === 0) || (hasPaperGroups && !hasTheoryGroups)) {
      setSelectedClassType('paper');
      proceedToPaymentOrSubjects(batch, 'paper');
    } else {
      setSelectedClassType('theory');
      proceedToPaymentOrSubjects(batch, 'theory');
    }
  };

  const handleClassTypeSelect = (type) => {
    setSelectedClassType(type);
    proceedToPaymentOrSubjects(selectedBatch, type);
  };

  const handlePaymentPlanSelect = (plan) => {
    if (!selectedBatch) return;
    setPaymentPlan(plan);
    setSelectedSubjects([]);
    const targetType = selectedClassType === 'paper' ? 2 : 1;
    const availableGroups = (selectedBatch.groups || []).filter(g => parseInt(g.classType || 1, 10) === targetType);
    if (plan === 'monthly') {
      const mGroups = availableGroups.filter(g => g.type === 1).sort((a, b) => a.itemOrder - b.itemOrder);
      setSelectedGroup(findBestDefaultGroup(mGroups, 'monthly') || mGroups[0] || null);
      setUpgradeTrack('monthly');
    } else {
      const fGroups = availableGroups.filter(g => g.type !== 1).sort((a, b) => a.itemOrder - b.itemOrder);
      setSelectedGroup(fGroups[0] || null);
    }
    setSelectionLevel(4);
  };
  
  const getFilteredGroups = () => {
    if (!selectedBatch || !selectedBatch.groups) return [];
    const targetType = selectedClassType === 'paper' ? 2 : 1;
    let groups = [];
    if (paymentPlan === 'monthly') {
        groups = selectedBatch.groups.filter(g => g.type === 1);
    } else if (paymentPlan === 'full') {
        groups = selectedBatch.groups.filter(g => g.type !== 1);
    } else {
        return [];
    }

    const filtered = groups.filter(g => {
        const gClassType = parseInt(g.classType || 1, 10);
        return gClassType === targetType;
    });

    return filtered.sort((a, b) => a.itemOrder - b.itemOrder);
  };

  useEffect(() => {
      if (location.state?.autoSelect && businesses.length > 0) {
          const { businessId, batchId, groupId, subjects } = location.state.autoSelect;
          const biz = businesses.find(b => b.id === businessId);
          if (biz) {
              setSelectedBusiness(biz);
              setSelectionLevel(1);
              const bat = biz.batches?.find(b => b.id === batchId);
              if (bat) {
                  setSelectedBatch(bat);
                  const grp = bat.groups?.find(g => g.id === groupId);
                  if (grp) {
                      setPaymentPlan(grp.type === 1 ? 'monthly' : 'full');
                      setSelectedGroup(grp);
                      const hasPaper = grp.courses?.some(c => parseInt(c.courseType || 1) === 2);
                      setSelectedClassType(hasPaper ? 'paper' : 'theory');
                      
                      if (subjects) {
                          try {
                              const parsedSubjects = JSON.parse(subjects);
                              setSelectedSubjects(parsedSubjects.map(Number));
                          } catch(e) {}
                      } else {
                          setSelectedSubjects([]);
                      }
                      
                      setSelectionLevel(4); // Level 4 is the final step
                  } else {
                      handleBatchSelect(bat);
                  }
              }
          }
          // Clear state so it doesn't loop on re-renders
          navigate(location.pathname, { replace: true, state: {} });
      }
  }, [location.state, businesses, navigate]);

  useEffect(() => {
    if (selectionLevel === 4) {
      const groups = getFilteredGroups();
      if (groups.length > 0) {
        if (!selectedGroup || !groups.some(g => g.id === selectedGroup.id)) {
          setSelectedGroup(findBestDefaultGroup(groups, paymentPlan));
        }
      } else {
        setSelectedGroup(null);
      }
    }
  }, [selectionLevel, paymentPlan, selectedClassType, selectedBatch]);

  const [upgradeTrack, setUpgradeTrack] = useState('monthly'); // 'monthly' or 'full'
  const [upgradeData, setUpgradeData] = useState(null);
  const [isUpgradeEligible, setIsUpgradeEligible] = useState(false);
  const [hasPendingUpgrade, setHasPendingUpgrade] = useState(false);

  useEffect(() => {
      axios.get('/upgrade-pricing/calculate')
           .then(res => {
               if (res.data && res.data.eligible) {
                   setIsUpgradeEligible(true);
                   setUpgradeData(res.data);
               } else if (res.data && res.data.pendingUpgrade) {
                   setHasPendingUpgrade(true);
                   setUpgradeData(res.data);
               }
           })
           .catch(e => console.error("Error fetching upgrade eligibility:", e));
  }, []);

  useEffect(() => {
      if (showPaymentModal || showInstallmentPrompt) {
          setTimeout(() => {
              const container = document.getElementById('enrollment-main-container');
              if (container) {
                  let el = container;
                  while (el && el !== document.body) {
                      const style = window.getComputedStyle(el);
                      if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
                          el.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                      el = el.parentElement;
                  }
                  container.scrollTo({ top: 0, behavior: 'smooth' });
              }
              window.scrollTo({ top: 0, behavior: 'smooth' }); // Fallback
          }, 50);
      }
  }, [showPaymentModal, showInstallmentPrompt]);

  const getFilteredCourses = () => {
    if (!selectedGroup || !selectedGroup.courses) return [];
    let courses = selectedGroup.courses;
    
    // Filter by selected class stream (Theory = 1, Paper = 2)
    const targetType = selectedClassType === 'paper' ? 2 : 1;
    courses = courses.filter(c => parseInt(c.courseType || selectedGroup.classType || 1, 10) === targetType);

    if (activeStream !== 'All') {
        courses = courses.filter(c => {
            let parsedStreams = [];
            try {
                if (c.streams && typeof c.streams === 'string') parsedStreams = JSON.parse(c.streams);
                else if (Array.isArray(c.streams)) parsedStreams = c.streams;
            } catch(e) {}
            if (parsedStreams && parsedStreams.length > 0 && (parsedStreams.includes(activeStream) || parsedStreams.includes('Common Subjects') || parsedStreams.includes('Common'))) return true;
            if (c.stream && (c.stream.includes(activeStream) || c.stream.includes('Common'))) return true;
            return false;
        });
    }

    const uniqueCourses = [];
    const seenNames = new Set();
    for (let c of courses) {
        const cleanName = c.name.trim().toLowerCase().replace(/\s+/g, ' '); 
        if (!seenNames.has(cleanName)) {
            seenNames.add(cleanName);
            uniqueCourses.push(c);
        }
    }
    return uniqueCourses;
  };

  const getActiveDiscount = () => {
      if (!selectedGroup || !selectedGroup.discount_rules) return null;
      
      let parsedRules = [];
      try {
          parsedRules = typeof selectedGroup.discount_rules === 'string' 
              ? JSON.parse(selectedGroup.discount_rules) 
              : selectedGroup.discount_rules;
      } catch(e) {
          return null;
      }

      if (!parsedRules || !Array.isArray(parsedRules) || parsedRules.length === 0) return null;

      const courses = getFilteredCourses();
      const eligibleCount = courses.filter(c => selectedSubjects.includes(c.id) && !c.isDiscountExcluded).length;

      const sortedRules = [...parsedRules].sort((a, b) => Number(b.courseCount) - Number(a.courseCount));
      
      for (const rule of sortedRules) {
          if (eligibleCount >= Number(rule.courseCount)) {
              return {
                  packagePrice: (rule.packagePrice !== undefined && rule.packagePrice !== null && rule.packagePrice !== '') ? Number(rule.packagePrice) : null,
                  newPricePerCourse: (rule.pricePerCourse !== undefined && rule.pricePerCourse !== null && rule.pricePerCourse !== '') ? Number(rule.pricePerCourse) : null,
                  fixedDiscount: rule.fixedDiscount ? Number(rule.fixedDiscount) : 0,
                  minSubjectsRequired: Number(rule.courseCount)
              };
          }
      }
      return null;
  };

  const calculateTotal = () => {
    const courses = getFilteredCourses();
    if (!selectedGroup || !courses || selectedSubjects.length === 0) return 0;
    
    const activeDiscount = getActiveDiscount();
    let total = 0;

    if (activeDiscount && activeDiscount.packagePrice !== null) {
        total = activeDiscount.packagePrice;
        courses.filter(c => selectedSubjects.includes(c.id) && c.isDiscountExcluded).forEach(course => {
            let cPrice = course.price || 0;
            if (course.groupPrices) {
                try {
                    const gp = typeof course.groupPrices === 'string' ? JSON.parse(course.groupPrices) : course.groupPrices;
                    const cgp = gp.find(g => parseInt(g.groupId) === parseInt(selectedGroup.id));
                    if (cgp) cPrice = Number(cgp.price);
                } catch(e) {}
            }
            total += Number(cPrice);
        });
    } else {
        courses.filter(c => selectedSubjects.includes(c.id)).forEach(course => {
            let cPrice = course.price || 0;
            if (course.groupPrices) {
                try {
                    const gp = typeof course.groupPrices === 'string' ? JSON.parse(course.groupPrices) : course.groupPrices;
                    const cgp = gp.find(g => parseInt(g.groupId) === parseInt(selectedGroup.id));
                    if (cgp) cPrice = Number(cgp.price);
                } catch(e) {}
            }
            
            if (activeDiscount && activeDiscount.newPricePerCourse !== null && !course.isDiscountExcluded) {
                total += activeDiscount.newPricePerCourse;
            } else {
                total += Number(cPrice);
            }
        });
        
        if (activeDiscount && activeDiscount.fixedDiscount && activeDiscount.fixedDiscount > 0) {
            total = Math.max(0, total - activeDiscount.fixedDiscount);
        }
    }
    
    return total;
  };

  const getOriginalTotal = () => getFilteredCourses().filter(c => selectedSubjects.includes(c.id)).reduce((sum, course) => {
      let cPrice = course.price || 0;
      if (course.groupPrices) {
          try {
              const gp = typeof course.groupPrices === 'string' ? JSON.parse(course.groupPrices) : course.groupPrices;
              const cgp = gp.find(g => parseInt(g.groupId) === parseInt(selectedGroup.id));
              if (cgp) cPrice = Number(cgp.price);
          } catch(e) {}
      }
      return sum + Number(cPrice);
  }, 0);

  const getBasePayable = () => {
      const eligiblePlan = checkInstallmentEligibility();
      const plan = availableInstallmentPlan || eligiblePlan;
      return finalPaymentType === 'installment' && plan 
          ? Number(JSON.parse(plan.details)[0]?.amount || 0) 
          : calculateTotal();
  };

  const getFinalPayable = () => {
      if (selectedSubjects.length === 0) return 0; 
      if (paymentPlan === 'monthly' && upgradeTrack === 'full' && upgradeData) {
          return upgradeData.fullUpgrade.balanceToPay;
      }
      const base = getBasePayable();
      const total = base - walletBalance; 
      return total > 0 ? total : 0;
  };

  const checkInstallmentEligibility = () => {
      if (paymentPlan !== 'full' || !selectedBatch.installment_plans_parsed) return null;
      const plans = selectedBatch.installment_plans_parsed;
      if(!plans || plans.length === 0) return null;
      let sortedPlans = [...plans].sort((a, b) => b.subjectCount - a.subjectCount);
      for (let plan of sortedPlans) {
          if (selectedSubjects.length >= plan.subjectCount) return plan;
      }
      return null;
  };

  const handleProceedToPay = () => {
      if (selectedSubjects.length === 0) return toast.error("Please select subjects first.");
      const eligiblePlan = checkInstallmentEligibility();
      if (eligiblePlan) {
          setAvailableInstallmentPlan(eligiblePlan);
          if (finalPaymentType) {
              setShowPaymentModal(true);
              return;
          }
          setShowInstallmentPrompt(true); 
      } else {
          setFinalPaymentType('pay_full');
          setShowPaymentModal(true); 
      }
  };

  const handleFileChange = (e) => {
      const newFiles = Array.from(e.target.files || []);
      if (newFiles.length === 0) return;
      const totalFiles = [...slipFiles, ...newFiles];
      if (totalFiles.length > 4) {
          toast.error("You can only upload up to 4 slips.");
          setSlipFiles(totalFiles.slice(0, 4));
      } else {
          setSlipFiles(totalFiles);
      }
      e.target.value = '';
  };

  const removeFile = (index) => setSlipFiles(slipFiles.filter((_, i) => i !== index));

  const openSlipInstructions = () => setShowSlipInstructions(true);
  const closeSlipInstructions = () => setShowSlipInstructions(false);

  const confirmSlipInstructions = () => {
      const fileInput = document.getElementById('slip-upload');
      if (fileInput) {
          fileInput.click();
      }
      setShowSlipInstructions(false); 
  };

  const handleFinalSubmit = async () => {
    // 🔥 FIX 1: State එකට වඩා වේගෙන් වැඩ කරන useRef Lock එක මෙතන දානවා
    if (isSubmitting || submitLock.current) return; 

    if (paymentMethod === 'slip' && slipFiles.length === 0) return toast.error("Please upload your bank slip(s).");
    
    try {
      submitLock.current = true;
      setIsSubmitting(true);
      const amountToPay = getFinalPayable().toFixed(2);
      const orderId = `ORD-${Date.now()}`;

      if (paymentMethod === 'payhere') {
          if (typeof window.payhere === 'undefined') {
              toast.error("PayHere integration is missing! Please refresh the page.");
              setIsSubmitting(false);
              submitLock.current = false;
              throw new Error("window.payhere is undefined.");
          }

          const hashRes = await axios.post('/student/payhere-hash', { amount: amountToPay, orderId: orderId, currency: "LKR" });
          const isSandbox = import.meta.env.VITE_PAYHERE_ENV === 'sandbox';

          const payment = {
              sandbox: isSandbox,
              merchant_id: import.meta.env.VITE_PAYHERE_MERCHANT_ID, 
              return_url: window.location.origin + "/student/dashboard", 
              cancel_url: window.location.origin + "/student/dashboard",
              notify_url: `${backendBaseUrl}/api/student/payhere-notify`, 
              order_id: orderId,
              items: "Course Enrollment",
              amount: amountToPay, 
              currency: "LKR",
              hash: hashRes.data.hash || "",
              first_name: "Student", 
              last_name: "Name",
              email: "student@sm48pro.lk",
              phone: "0770000000",
              address: "Sri Lanka",
              city: "Colombo",
              country: "Sri Lanka"
          };

          window.payhere.onCompleted = async function onCompleted(orderId) {
              toast.success("Payment successful! Processing enrollment...");
              await saveEnrollmentToBackend("payhere", orderId);
          };

          window.payhere.onDismissed = function onDismissed() {
              toast.error("Payment dismissed.");
              setIsSubmitting(false);
              submitLock.current = false;
          };

          window.payhere.onError = function onError(error) {
              toast.error("Payment Error: " + error);
              setIsSubmitting(false);
              submitLock.current = false;
          };

          window.payhere.startPayment(payment);

      } else {
          await saveEnrollmentToBackend("slip", null);
      }
    } catch (error) {
      toast.error(error.message || "Error processing request.");
      setIsSubmitting(false);
      submitLock.current = false; // 🔥 Error එකකදී Lock එක අරිනවා
    }
  };

  const saveEnrollmentToBackend = async (method, payhereOrderId) => {
    const amountToPay = getFinalPayable().toFixed(2);

    let finalRemark = remark;
    if (walletBalance !== 0) {
        const walletNote = walletBalance > 0 
            ? `Wallet Excess (-LKR ${walletBalance.toFixed(2)}) applied.` 
            : `Wallet Due (+LKR ${Math.abs(walletBalance).toFixed(2)}) applied.`;
        finalRemark = finalRemark ? `${finalRemark}\n\n[SYSTEM]: ${walletNote}` : `[SYSTEM]: ${walletNote}`;
    }

    let pMethodChosen = 'monthly';
    if (paymentPlan === 'full') {
        pMethodChosen = finalPaymentType === 'installment' ? 'installment' : 'full';
    }
    if (paymentPlan === 'monthly' && upgradeTrack === 'full' && upgradeData) {
        pMethodChosen = 'full';
        const upgradeNote = `[UPGRADE]: Transitioned from Monthly to FULL Card. Prev Paid: LKR ${upgradeData.totalPaidMonthly.toFixed(2)}`;
        finalRemark = finalRemark ? `${finalRemark} | ${upgradeNote}` : upgradeNote;
    }

    if (selectedBatch?.isAcademicIntake) {
        const intakeTag = `[ERP_INTAKE: intakeId=${selectedBatch.intakeId} (${selectedBatch.name})${selectedBatch.yearTitle ? `, year=${selectedBatch.yearTitle}` : ''}, group=${selectedGroup.rawGroupId || selectedGroup.id} (${selectedGroup.name})]`;
        finalRemark = finalRemark ? `${finalRemark} | ${intakeTag}` : intakeTag;
    }

    const formData = new FormData();
    formData.append('businessId', selectedBusiness.id);
    formData.append('batchId', selectedBatch?.isAcademicIntake ? '' : (selectedBatch?.id || ''));
    formData.append('groupId', selectedBatch?.isAcademicIntake ? '' : (selectedGroup?.id || ''));
    const validSubjects = selectedSubjects.filter(id => getFilteredCourses().some(c => c.id === id));
    formData.append('subjects', JSON.stringify(validSubjects));
    formData.append('paymentMethodChosen', pMethodChosen); 
    formData.append('method', method);
    formData.append('amount', amountToPay); 
    if (finalRemark) formData.append('remark', finalRemark);
    if (payhereOrderId) formData.append('orderId', payhereOrderId);
    if (method === 'slip') slipFiles.forEach(file => formData.append('slipImages', file));

    try {
        setIsSubmitting(true);
        const response = await axios.post('/student/enroll-with-slip', formData);
        if(response.status === 200) {
            toast.success(method === 'slip' ? "Enrollment successful! Awaiting verification." : "Enrollment Confirmed!");
            setShowPaymentModal(false);
            setSlipFiles([]); setRemark(''); setSelectionLevel(0); setSelectedSubjects([]);
            axios.get('/student/my-enrolled-subjects').then(res => {
                if (Array.isArray(res.data)) {
                    setEnrolledSubjects(res.data);
                } else {
                    setEnrolledSubjects(res.data.enrolledSubjects || []);
                    setGroupPaidSubjects(res.data.groupPaidSubjects || {});
                    setFullPaidSubjects(res.data.fullPaidSubjects || []);
                    setWalletBalance(res.data.walletBalance || 0);
                }
            }).catch(e=>{});
            setActiveTab('history'); 
            window.dispatchEvent(new Event('refreshPayments'));
        }
    } catch (error) { 
        toast.error(error.response?.data?.error || "Failed to save enrollment."); 
    } 
    finally { 
        setIsSubmitting(false); 
        submitLock.current = false; // 🔥 Request එක ඉවර වුණාම අනිවාර්යයෙන්ම Lock එක අරිනවා
    }
  };

  const handleBackNavigation = () => {
    if (selectionLevel > 0) {
      if (selectionLevel === 4) {
        const bType = parseInt(selectedBatch?.type || 1, 10);
        const { theoryCount, paperCount } = getBatchCourseCounts(selectedBatch);
        const hasPaperGroups = (selectedBatch?.groups || []).some(g => parseInt(g.classType || 1, 10) === 2);
        const hasTheoryGroups = (selectedBatch?.groups || []).some(g => parseInt(g.classType || 1, 10) === 1);
        const hasBothStreams = (bType === 3 || bType === 4) || (paperCount > 0 && theoryCount > 0) || (hasPaperGroups && hasTheoryGroups);

        const targetType = selectedClassType === 'paper' ? 2 : 1;
        const availableGroups = (selectedBatch?.groups || []).filter(g => parseInt(g.classType || 1, 10) === targetType);
        const hasMonthly = availableGroups.some(g => g.type === 1);
        const hasFull = availableGroups.some(g => g.type !== 1);
        const hadPaymentPlanStep = hasMonthly && hasFull;

        setPaymentPlan(null);
        setSelectedGroup(null);
        setSelectedSubjects([]);
        setActiveStream('All');

        if (hadPaymentPlanStep) {
          setSelectionLevel(3);
          return;
        } else if (hasBothStreams) {
          setSelectionLevel(2);
          return;
        } else {
          setSelectionLevel(1);
          setSelectedBatch(null);
          return;
        }
      }

      if (selectionLevel === 3) {
        const bType = parseInt(selectedBatch?.type || 1, 10);
        const { theoryCount, paperCount } = getBatchCourseCounts(selectedBatch);
        const hasPaperGroups = (selectedBatch?.groups || []).some(g => parseInt(g.classType || 1, 10) === 2);
        const hasTheoryGroups = (selectedBatch?.groups || []).some(g => parseInt(g.classType || 1, 10) === 1);
        const hasBothStreams = (bType === 3 || bType === 4) || (paperCount > 0 && theoryCount > 0) || (hasPaperGroups && hasTheoryGroups);

        setPaymentPlan(null);
        if (hasBothStreams) {
          setSelectionLevel(2);
          return;
        } else {
          setSelectionLevel(1);
          setSelectedBatch(null);
          return;
        }
      }

      if (selectionLevel === 2) {
        setSelectionLevel(1);
        setSelectedBatch(null);
        return;
      }

      if (selectionLevel === 1) {
        setSelectionLevel(0);
        setSelectedBusiness(null);
        setSelectedBatch(null);
        setSelectedYearId('all');
        return;
      }
    }
  };

  const actualStreams = selectedBusiness ? parseStreams(selectedBusiness.streams).filter(s => s !== 'All') : [];
  const showStreamFilter = actualStreams.length >= 2;
  const availableStreams = [...actualStreams, 'All'];

  return (
    <div id="enrollment-main-container" className="w-full h-full relative text-slate-900 dark:text-white pb-[100px] lg:pb-0 overflow-x-hidden overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"> 
        <div className="w-full mx-auto pb-6 md:pt-4">
            {selectionLevel > 0 && (
                <div className="mb-5 relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <button onClick={handleBackNavigation} className="text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-[#0D1830] hover:bg-slate-100 dark:hover:bg-[#132242] px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-2 transition-colors w-max border border-slate-200 dark:border-white/15 shadow-sm">
                        <ArrowLeft size={15} /> Back
                    </button>

                    {/* SM48 Bento Stepper */}
                    <div className="flex items-center gap-1.5 flex-wrap bg-slate-50 dark:bg-[#0D1830] border border-slate-200 dark:border-white/10 px-2.5 py-1.5 rounded-2xl shadow-sm">
                        {[
                          { lvl: 1, label: '1. Year & Intake' },
                          { lvl: 2, label: '2. Theory / Paper' },
                          { lvl: 3, label: '3. Payment Plan' },
                          { lvl: 4, label: '4. Subjects & Checkout' },
                        ].map((st, i) => {
                          const isCurrent = selectionLevel === st.lvl;
                          const isCompleted = selectionLevel > st.lvl;
                          const canJump = isCompleted && !(st.lvl === 2 && !selectedBatch) && !(st.lvl === 3 && !selectedBatch);
                          return (
                            <React.Fragment key={st.lvl}>
                              <button
                                type="button"
                                disabled={!canJump}
                                onClick={() => canJump && setSelectionLevel(st.lvl)}
                                className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold transition-all flex items-center gap-1.5 ${
                                  isCurrent
                                    ? 'bg-[#F26B25] text-[#0E1A33] shadow-sm'
                                    : isCompleted
                                      ? 'bg-teal-500/15 text-teal-700 dark:text-[#45D9CF] hover:bg-teal-500/25 cursor-pointer'
                                      : 'text-slate-400 dark:text-slate-500 cursor-default'
                                }`}
                              >
                                {isCompleted && <CheckCircle size={11} />}
                                <span>{st.label}</span>
                              </button>
                              {i < 3 && <span className="text-slate-300 dark:text-slate-600 text-xs">›</span>}
                            </React.Fragment>
                          );
                        })}
                    </div>
                </div>
            )}

            <div className="w-full">
                
                {/* LEVEL 0 */}
                {selectionLevel === 0 && (
                    <div className="w-full max-w-6xl mx-auto py-4 sm:py-8 space-y-8 animate-fade-in">
                      <div className="text-center space-y-2">
                        <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-orange-500/10 text-orange-600 dark:text-[#FF9259] border border-orange-500/25">
                          SM48 Academic Pathways
                        </span>
                        <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight uppercase">
                          All Courses
                        </h2>
                        <p
                          className="text-sm text-slate-600 dark:text-slate-400 max-w-xl font-medium"
                          style={{ marginLeft: 'auto', marginRight: 'auto', textAlign: 'center' }}
                        >
                          Select your A/L stream to explore active batches, timetables, and subject bundles.
                        </p>
                      </div>

                      <div
                        className={`grid gap-6 mx-auto ${
                          businesses.length <= 2
                            ? 'grid-cols-1 lg:grid-cols-2 max-w-5xl'
                            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                        }`}
                      >
                        {businesses.map((business) => {
                          const nameLower = (business?.name || '').toLowerCase();
                          const isBio = nameLower.includes('bio') || nameLower.includes('med');
                          const isMaths = nameLower.includes('math') || nameLower.includes('phys') || nameLower.includes('eng');
                          const bgUrl = isBio
                            ? '/courses/bio-stream.jpg'
                            : isMaths
                              ? '/courses/maths-stream.jpg'
                              : getImageUrl(business.logo);

                          const badgeText = isBio
                            ? 'Biological Science · Doctors'
                            : isMaths
                              ? 'Physical Science · Engineering'
                              : 'Academic Stream';
                          const sinhalaSub = isBio
                            ? 'ජීව විද්‍යා අංශය · වෛද්‍ය පීඨ පදනම'
                            : isMaths
                              ? 'භෞතික විද්‍යා අංශය · ඉංජිනේරු පදනම'
                              : '';
                          const desc = isBio
                            ? 'Biology, Chemistry & Physics — structured for future doctors and Medical faculty entry.'
                            : isMaths
                              ? 'Combined Maths, Physics & Chemistry — built for future engineers and Engineering faculty entry.'
                              : 'Explore structured A/L theory, revision & paper classes.';
                          const ctaText = isBio ? 'Explore Medical' : isMaths ? 'Explore Engineering' : 'Explore Courses';

                          return (
                            <button
                              key={business.id}
                              type="button"
                              onClick={() => openBusinessWorkspace(business)}
                              className={`bento-hero-tile dark-preserve group relative overflow-hidden rounded-[28px] min-h-[360px] sm:min-h-[400px] w-full p-7 text-left flex flex-col justify-between transition-all duration-300 cursor-pointer border shadow-lg hover:-translate-y-1 ${
                                isBio
                                  ? 'bg-[#081520] border-[#1DBDB3]/25 hover:border-[#1DBDB3] hover:shadow-[0_22px_48px_-16px_rgba(29,189,179,0.4)]'
                                  : 'bg-[#0D1830] border-[#F26B25]/25 hover:border-[#F26B25] hover:shadow-[0_22px_48px_-16px_rgba(242,107,37,0.4)]'
                              }`}
                            >
                              {/* Background Image anchored right so faces remain unobstructed */}
                              <div
                                className="absolute inset-0 bg-cover transition-transform duration-700 group-hover:scale-105 opacity-85"
                                style={{
                                  backgroundImage: `url('${bgUrl}')`,
                                  backgroundPosition: 'right center',
                                }}
                              />

                              {/* Left & Bottom Gradient Overlay for crisp text readability in Light & Dark Mode */}
                              <div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                  background:
                                    'linear-gradient(0deg, #091326 6%, rgba(9,19,38,0) 68%), linear-gradient(90deg, #091326 0%, rgba(9,19,38,0.82) 38%, rgba(9,19,38,0.12) 72%, rgba(9,19,38,0) 100%)',
                                }}
                              />

                              {/* Top Row Badges */}
                              <div className="relative z-10 flex items-center justify-between gap-3 flex-wrap">
                                <span
                                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-md border ${
                                    isBio
                                      ? 'bg-[#1DBDB3]/15 border-[#1DBDB3]/40 text-[#45D9CF]'
                                      : 'bg-[#F26B25]/15 border-[#F26B25]/40 text-[#FF9259]'
                                  }`}
                                >
                                  {isBio ? <Stethoscope size={14} /> : isMaths ? <Calculator size={14} /> : <BookOpen size={14} />}
                                  <span>{badgeText}</span>
                                </span>

                                <span
                                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/20 text-[11px] font-bold text-white"
                                  style={{ backgroundColor: 'rgba(9, 19, 38, 0.78)', color: '#F8FAFC' }}
                                >
                                  <span className={`w-2 h-2 rounded-full ${isBio ? 'bg-[#1DBDB3]' : 'bg-[#F26B25]'}`} />
                                  <span>Admissions Open</span>
                                </span>
                              </div>

                              {/* Center Text (left-aligned within gradient space) */}
                              <div className="relative z-10 my-auto py-4 max-w-[270px] sm:max-w-[300px]">
                                <h3 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                                  {business.name}
                                </h3>
                                {sinhalaSub && (
                                  <p className={`text-xs sm:text-sm font-bold mt-1.5 ${isBio ? 'text-[#45D9CF]' : 'text-[#FF9259]'}`}>
                                    {sinhalaSub}
                                  </p>
                                )}
                                <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed mt-2.5 font-medium">
                                  {desc}
                                </p>
                              </div>

                              {/* Bottom CTA Row */}
                              <div className="relative z-10 pt-4 border-t border-white/15 flex items-center justify-between gap-3">
                                <div className="flex flex-col">
                                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
                                    A/L Stream
                                  </span>
                                  <span className="text-sm font-bold text-white">
                                    {isBio ? 'Medical Pathway' : isMaths ? 'Engineering Pathway' : business.name}
                                  </span>
                                </div>

                                <span
                                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm transition-all shadow-md ${
                                    isBio
                                      ? 'bg-[#1DBDB3] text-[#0E1A33] group-hover:bg-[#32d2c8]'
                                      : 'bg-[#F26B25] text-[#0E1A33] group-hover:bg-[#ff7d3a]'
                                  }`}
                                >
                                  <span>{ctaText}</span>
                                  <ArrowRight size={15} />
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                )}

                {/* STEP 1: BENTO ACADEMIC YEAR & INTAKE PICKER */}
                {selectionLevel === 1 && (() => {
                    const years = selectedBusiness?.academicYears || [];
                    const allBatches = getAllBusinessBatches();
                    const visibleBatches = getFilteredBatches();
                    const activeYear = selectedYearId !== 'all'
                      ? years.find(y => String(y.id) === String(selectedYearId))
                      : null;
                    const streamLogo = selectedBusiness?.programme?.logo || selectedBusiness?.logo;

                    return (
                    <div className="space-y-5 w-full max-w-6xl mx-auto animate-fade-in">
                      {/* Bento Hero Strip (Warm Peach-Mint in Light / Deep Navy in Dark) */}
                      <div
                        className="rounded-[26px] border border-orange-200/70 dark:border-white/10 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-sm"
                        style={{
                          background: isDarkMode
                            ? 'linear-gradient(135deg, #0D1830 0%, #10203F 60%, #0C2530 100%)'
                            : 'linear-gradient(135deg, #FFF3EA 0%, #FFFFFF 55%, #ECFDFB 100%)'
                        }}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#091022] border border-orange-200/80 dark:border-white/15 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                            {renderLogoMedia(streamLogo, '🎓', 'w-full h-full object-cover', 'text-3xl leading-none')}
                          </div>
                          <div className="min-w-0">
                            <span className="text-[10px] font-black uppercase tracking-widest text-[#F26B25]">Step 1 · Year &amp; Intake</span>
                            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                              {selectedBusiness?.programme?.name || selectedBusiness?.name}
                            </h2>
                            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium truncate mt-0.5">
                              {selectedBusiness?.programme?.description || 'Pick your A/L exam year and open intake'}
                            </p>
                          </div>
                        </div>

                        {years.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 bg-white/90 dark:bg-[#091022] p-1.5 rounded-2xl border border-slate-200/80 dark:border-white/10 shrink-0">
                            <button
                              type="button"
                              onClick={() => setSelectedYearId('all')}
                              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
                                selectedYearId === 'all'
                                  ? 'bg-[#F26B25] text-[#0E1A33] shadow-sm'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                              }`}
                            >
                              All Years ({allBatches.length})
                            </button>
                            {years.map(year => {
                              const countForYear = allBatches.filter(b => b.isCommon || String(b.yearId) === String(year.id)).length;
                              const active = String(selectedYearId) === String(year.id);
                              return (
                                <button
                                  key={year.id}
                                  type="button"
                                  onClick={() => setSelectedYearId(String(year.id))}
                                  className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                                    active
                                      ? 'bg-[#F26B25] text-[#0E1A33] shadow-sm'
                                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                                  }`}
                                >
                                  <span>{year.title}</span>
                                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${active ? 'bg-[#0E1A33] text-white' : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300'}`}>
                                    {countForYear}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Asymmetric Bento Grid: Left Academic Year Term Box + Right Intakes Grid */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                        {/* Left Column (4 cols): Academic Year Summary Bento Tile */}
                        <div className="lg:col-span-4 space-y-4">
                          <div className="rounded-[24px] bg-slate-50 dark:bg-[#0D1830] border border-slate-200 dark:border-white/10 p-5 space-y-4 shadow-sm">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full bg-teal-500/15 text-teal-700 dark:text-[#45D9CF] border border-teal-500/25">
                                {activeYear ? activeYear.title : 'All Academic Terms'}
                              </span>
                              {activeYear?.duration && (
                                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                                  {activeYear.duration}
                                </span>
                              )}
                            </div>

                            <div>
                              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                                {activeYear ? `${activeYear.title} Programme` : 'Explore Open Intakes'}
                              </h3>
                              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                                {activeYear?.note
                                  ? activeYear.note
                                  : 'Select an intake card on the right to choose Theory or Paper classes and view pricing options.'}
                              </p>
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
                              <div className="rounded-xl bg-white dark:bg-[#091022] border border-slate-200 dark:border-white/10 p-3">
                                <span className="block text-[10px] font-bold uppercase text-slate-400">Available</span>
                                <span className="text-xl font-black text-slate-900 dark:text-white">{visibleBatches.length}</span>
                                <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">Intake{visibleBatches.length === 1 ? '' : 's'}</span>
                              </div>
                              <div className="rounded-xl bg-white dark:bg-[#091022] border border-slate-200 dark:border-white/10 p-3">
                                <span className="block text-[10px] font-bold uppercase text-slate-400">Exam Years</span>
                                <span className="text-xl font-black text-[#F26B25]">{years.length || 1}</span>
                                <span className="block text-[10px] font-semibold text-slate-500 dark:text-slate-400">Configured</span>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Right Column (8 cols): Compact Asymmetric Bento Intake Tiles */}
                        <div className="lg:col-span-8">
                          {visibleBatches.length === 0 ? (
                            <div className="text-center py-14 px-6 bg-slate-50 dark:bg-[#0D1830] rounded-[24px] border border-slate-200 dark:border-white/10 space-y-3">
                              <div className="w-12 h-12 mx-auto rounded-2xl bg-orange-500/10 text-[#F26B25] flex items-center justify-center border border-orange-500/20">
                                <BookOpen size={24} />
                              </div>
                              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                                {selectedYearId !== 'all' ? 'No Intakes Published for This Year' : 'No Active Batches Published Yet'}
                              </h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400">
                                {selectedYearId !== 'all' ? 'Switch back to All Years to view open intakes.' : 'Intakes added in ERP Academic will appear here automatically.'}
                              </p>
                              {selectedYearId !== 'all' && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedYearId('all')}
                                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#F26B25] text-[#0E1A33] text-xs font-extrabold shadow-sm"
                                >
                                  Show All Years
                                </button>
                              )}
                            </div>
                          ) : (
                            <div className={`grid gap-4 ${visibleBatches.length === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
                              {visibleBatches.map(batch => {
                                const bType = parseInt(batch?.type || 1, 10);
                                const { theoryCount, paperCount } = getBatchCourseCounts(batch);
                                return (
                                  <button
                                    key={batch.id}
                                    type="button"
                                    onClick={() => handleBatchSelect(batch)}
                                    className="group text-left rounded-[24px] bg-white dark:bg-[#0D1830] border border-slate-200 dark:border-white/10 hover:border-[#F26B25] dark:hover:border-[#F26B25] p-5 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between gap-4 cursor-pointer hover:-translate-y-1"
                                  >
                                    <div className="flex items-start justify-between gap-3">
                                      <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-[#091022] border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
                                        {renderLogoMedia(batch.logo || streamLogo, '🎓', 'w-full h-full object-cover', 'text-3xl leading-none')}
                                      </div>
                                      <div className="flex flex-col items-end gap-1.5">
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                          Open
                                        </span>
                                        {(batch.yearTitle || batch.isCommon) && (
                                          <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md bg-orange-500/10 text-[#F26B25]">
                                            {batch.isCommon ? 'All Years' : batch.yearTitle}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <div>
                                      <h4 className="font-black text-lg sm:text-xl text-slate-900 dark:text-white group-hover:text-[#F26B25] transition-colors">
                                        {batch.name}
                                      </h4>
                                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                                        <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-md ${
                                          bType === 2 || (paperCount > 0 && theoryCount === 0)
                                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                            : (bType === 3 || bType === 4 || (paperCount > 0 && theoryCount > 0))
                                              ? 'bg-teal-500/15 text-teal-700 dark:text-[#45D9CF]'
                                              : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                        }`}>
                                          {bType === 2 || (paperCount > 0 && theoryCount === 0) ? 'Paper Only' : (bType === 3 || bType === 4 || (paperCount > 0 && theoryCount > 0)) ? 'Theory & Paper' : 'Theory Only'}
                                        </span>
                                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                          {theoryCount} Theory • {paperCount} Paper
                                        </span>
                                      </div>
                                    </div>

                                    <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2 flex-wrap">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {batch.bundleOffer && (
                                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                                            Bundle Offer
                                          </span>
                                        )}
                                        {batch.installmentPlan && (
                                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20">
                                            Installments
                                          </span>
                                        )}
                                      </div>
                                      <span className="inline-flex items-center gap-1 text-xs font-black text-[#F26B25] ml-auto">
                                        Select Intake <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                      </span>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    );
                })()}

                {/* STEP 2: BALANCED CENTERED CLASS FORMAT (THEORY VS PAPER) */}
                {selectionLevel === 2 && selectedBatch && (() => {
                    const counts = getBatchCourseCounts(selectedBatch);
                    const streamLogo = selectedBusiness?.programme?.logo || selectedBusiness?.logo;
                    const theoryPreview = Array.from(new Set(
                      (selectedBatch.groups || [])
                        .filter(g => parseInt(g.classType || 1, 10) === 1)
                        .flatMap(g => (g.courses || []).filter(c => parseInt(c.courseType || 1, 10) !== 2).map(c => c.name))
                    )).slice(0, 4);
                    const paperPreview = Array.from(new Set(
                      (selectedBatch.groups || [])
                        .filter(g => parseInt(g.classType || 1, 10) === 2)
                        .flatMap(g => (g.courses || []).filter(c => parseInt(c.courseType || 1, 10) === 2).map(c => c.name))
                    )).slice(0, 4);

                    return (
                    <div className="space-y-6 w-full max-w-5xl mx-auto animate-fade-in">
                      {/* Bento Context Header */}
                      <div
                        className="rounded-[28px] border border-blue-200/70 dark:border-white/10 p-5 sm:p-6 flex items-center justify-between gap-4 shadow-sm"
                        style={{
                          background: isDarkMode
                            ? 'linear-gradient(135deg, #0D1830 0%, #0F2347 100%)'
                            : 'linear-gradient(135deg, #EFF6FF 0%, #FFFFFF 55%, #FFF5EC 100%)'
                        }}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#091022] border border-slate-200 dark:border-white/15 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                            {renderLogoMedia(selectedBatch.logo || streamLogo, '🎓', 'w-full h-full object-cover', 'text-3xl leading-none')}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#F26B25]">Step 2 · Class Format</span>
                              {selectedBatch.yearTitle && (
                                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-orange-500/10 text-[#F26B25]">
                                  {selectedBatch.yearTitle}
                                </span>
                              )}
                            </div>
                            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                              {selectedBatch.name}
                            </h2>
                            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5">
                              Pick whether you want to enroll in Theory classes or timed Paper sessions
                            </p>
                          </div>
                        </div>

                        <div className="hidden sm:flex items-center gap-2">
                          {selectedBatch.bundleOffer && (
                            <span className="text-[11px] font-extrabold px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/20">
                              Combo Discounts
                            </span>
                          )}
                          {selectedBatch.installmentPlan && (
                            <span className="text-[11px] font-extrabold px-3 py-1 rounded-xl bg-teal-500/10 text-teal-700 dark:text-[#45D9CF] border border-teal-500/20">
                              Installments
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Large Symmetrical Centered 2-Card Layout */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-stretch">
                        {/* Theory Class Card */}
                        <div
                          onClick={() => handleClassTypeSelect('theory')}
                          className="group relative rounded-[32px] bg-white dark:bg-[#0D1830] border-2 border-slate-200/90 dark:border-white/10 hover:border-blue-500 dark:hover:border-blue-400 p-7 sm:p-9 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1.5"
                        >
                          <div className="space-y-6">
                            <div className="flex items-start justify-between gap-4">
                              <div className="w-16 h-16 rounded-2xl bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-blue-600 group-hover:text-white transition-all">
                                <BookOpen size={32} strokeWidth={2} />
                              </div>
                              <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-blue-500/15 text-blue-700 dark:text-blue-300 border border-blue-500/25">
                                {counts.theoryCount} Subject{counts.theoryCount === 1 ? '' : 's'}
                              </span>
                            </div>

                            <div className="space-y-3">
                              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                Theory Class
                              </h3>
                              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                                Full A/L syllabus lectures, structured unit notes, recordings, and comprehensive guided concept coverage.
                              </p>
                            </div>

                            {/* Features list */}
                            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-blue-500 shrink-0" />
                                <span>Complete Syllabus Lectures &amp; Live Sessions</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-blue-500 shrink-0" />
                                <span>Printed &amp; Downloadable Unit Tutes Included</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-blue-500 shrink-0" />
                                <span>24/7 Unlimited Video Class Recordings</span>
                              </div>
                            </div>

                            {theoryPreview.length > 0 && (
                              <div className="pt-2">
                                <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Available Subjects</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {theoryPreview.map((sName, idx) => (
                                    <span key={idx} className="text-[11px] font-bold px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#091022] text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/10">
                                      {sName}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="pt-6 mt-6 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Live &amp; On-Demand Syllabus</span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleClassTypeSelect('theory'); }}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-black shadow-md hover:bg-blue-500 transition-colors cursor-pointer"
                            >
                              Select Theory <ArrowRight size={15} />
                            </button>
                          </div>
                        </div>

                        {/* Paper Class Card */}
                        <div
                          onClick={() => handleClassTypeSelect('paper')}
                          className="group relative rounded-[32px] bg-white dark:bg-[#0D1830] border-2 border-slate-200/90 dark:border-white/10 hover:border-amber-500 dark:hover:border-amber-400 p-7 sm:p-9 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1.5"
                        >
                          <div className="space-y-6">
                            <div className="flex items-start justify-between gap-4">
                              <div className="w-16 h-16 rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-amber-500 group-hover:text-slate-900 transition-all">
                                <FileSignature size={32} strokeWidth={2} />
                              </div>
                              <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/25">
                                {counts.paperCount} Subject{counts.paperCount === 1 ? '' : 's'}
                              </span>
                            </div>

                            <div className="space-y-3">
                              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                                Paper Class
                              </h3>
                              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                                Timed exam papers, structured marking discussions, model answers, and islandwide rank evaluations.
                              </p>
                            </div>

                            {/* Features list */}
                            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-amber-500 shrink-0" />
                                <span>Real Exam-Condition Timed Papers</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-amber-500 shrink-0" />
                                <span>Detailed Marking Schemes &amp; Video Discussions</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-amber-500 shrink-0" />
                                <span>Individual Mark Analysis &amp; Rank Tracking</span>
                              </div>
                            </div>

                            {paperPreview.length > 0 ? (
                              <div className="pt-2">
                                <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Available Subjects</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {paperPreview.map((sName, idx) => (
                                    <span key={idx} className="text-[11px] font-bold px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#091022] text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/10">
                                      {sName}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ) : (
                              <div className="pt-2">
                                <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Focus</span>
                                <span className="inline-block text-[11px] font-bold px-3 py-1 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/20">
                                  Exam Simulation &amp; Discussions
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="pt-6 mt-6 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Exam Prep &amp; Evaluation</span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleClassTypeSelect('paper'); }}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 text-[#0E1A33] text-xs font-black shadow-md hover:bg-amber-400 transition-colors cursor-pointer"
                            >
                              Select Paper <ArrowRight size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    );
                })()}

                {/* STEP 3: BALANCED CENTERED PAYMENT PLAN (ONE-TIME VS MONTHLY) */}
                {selectionLevel === 3 && selectedBatch && (() => {
                    const streamLogo = selectedBusiness?.programme?.logo || selectedBusiness?.logo;
                    const targetType = selectedClassType === 'paper' ? 2 : 1;
                    const monthlyGroups = (selectedBatch.groups || []).filter(g => g.type === 1 && parseInt(g.classType || 1, 10) === targetType);
                    const fullGroups = (selectedBatch.groups || []).filter(g => g.type !== 1 && parseInt(g.classType || 1, 10) === targetType);

                    return (
                    <div className="space-y-6 w-full max-w-5xl mx-auto animate-fade-in">
                      {/* Bento Context Strip */}
                      <div
                        className="rounded-[28px] border border-orange-200/70 dark:border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                        style={{
                          background: isDarkMode
                            ? 'linear-gradient(135deg, #0D1830 0%, #1F172A 100%)'
                            : 'linear-gradient(135deg, #FFF3EA 0%, #FFFFFF 55%, #EFFCF9 100%)'
                        }}
                      >
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#091022] border border-slate-200 dark:border-white/15 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                            {renderLogoMedia(selectedBatch.logo || streamLogo, '🎓', 'w-full h-full object-cover', 'text-3xl leading-none')}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#F26B25]">Step 3 · Billing Mode</span>
                              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${selectedClassType === 'paper' ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'}`}>
                                {selectedClassType === 'paper' ? 'Paper Class' : 'Theory Class'}
                              </span>
                            </div>
                            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                              Choose Your Payment Plan
                            </h2>
                            <p className="text-xs text-slate-600 dark:text-slate-300 font-medium mt-0.5">
                              Compare full-term bundle savings against flexible month-by-month billing
                            </p>
                          </div>
                        </div>

                        <div className="hidden sm:flex items-center gap-2">
                          <span className="text-[11px] font-extrabold px-3 py-1 rounded-xl bg-orange-500/10 text-[#F26B25] border border-orange-500/20">
                            Transparent Pricing
                          </span>
                        </div>
                      </div>

                      {/* Large Symmetrical Centered 2-Card Layout */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 items-stretch">
                        {/* One-Time Full Payment Card */}
                        <div
                          onClick={() => handlePaymentPlanSelect('full')}
                          className="group relative rounded-[32px] bg-white dark:bg-[#0D1830] border-2 border-orange-200/80 dark:border-white/10 hover:border-[#F26B25] p-7 sm:p-9 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1.5"
                        >
                          <div className="space-y-6">
                            <div className="flex items-start justify-between gap-3">
                              <div className="w-16 h-16 rounded-2xl bg-orange-500/15 text-[#F26B25] border border-orange-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#F26B25] group-hover:text-[#0E1A33] transition-all">
                                <Wallet size={32} strokeWidth={2} />
                              </div>
                              <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-orange-500/15 text-[#F26B25] border border-orange-500/25 flex items-center gap-1.5">
                                <Sparkles size={13} /> Best Value · Full Package
                              </span>
                            </div>

                            <div className="space-y-3">
                              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white group-hover:text-[#F26B25] transition-colors">
                                One-Time Full Payment
                              </h3>
                              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                                Unlock full programme access upfront with automatic multi-subject combo bundle discounts and installment splits.
                              </p>
                            </div>

                            {/* Features list */}
                            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-[#F26B25] shrink-0" />
                                <span>Combo Discounts on 2+ and 3+ Subjects</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-[#F26B25] shrink-0" />
                                <span>Installment Splits Available on Checkout</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-[#F26B25] shrink-0" />
                                <span>Uninterrupted Full-Term LMS &amp; Recording Access</span>
                              </div>
                            </div>

                            {(selectedBatch.bundleRulesList?.length > 0 || selectedBatch.installmentSchedule?.length > 0) && (
                              <div className="pt-2">
                                <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Package Offers</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {selectedBatch.bundleRulesList?.map((r, i) => (
                                    <span key={i} className="text-[11px] font-bold px-3 py-1 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                                      {r.courseCount}+ Subjects → {r.packagePrice !== null ? `LKR ${Number(r.packagePrice).toLocaleString()}` : `LKR ${Number(r.pricePerCourse).toLocaleString()}/ea`}
                                    </span>
                                  ))}
                                  {selectedBatch.installmentSchedule?.length > 0 && (
                                    <span className="text-[11px] font-bold px-3 py-1 rounded-xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
                                      {selectedBatch.installmentSchedule.length} Installment Splits Available
                                    </span>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="pt-6 mt-6 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                              {fullGroups.map(g => g.name).join(' • ') || 'Full Package'}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handlePaymentPlanSelect('full'); }}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F26B25] text-[#0E1A33] text-xs font-black shadow-md hover:bg-[#ff7d3a] transition-colors cursor-pointer"
                            >
                              Select One-Time <ArrowRight size={15} />
                            </button>
                          </div>
                        </div>

                        {/* Monthly Payment Card */}
                        <div
                          onClick={() => handlePaymentPlanSelect('monthly')}
                          className="group relative rounded-[32px] bg-white dark:bg-[#0D1830] border-2 border-slate-200/90 dark:border-white/10 hover:border-[#1DBDB3] p-7 sm:p-9 shadow-sm hover:shadow-2xl transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1.5"
                        >
                          <div className="space-y-6">
                            <div className="flex items-start justify-between gap-3">
                              <div className="w-16 h-16 rounded-2xl bg-teal-500/15 text-[#1DBDB3] border border-teal-500/25 flex items-center justify-center shrink-0 group-hover:scale-105 group-hover:bg-[#1DBDB3] group-hover:text-[#0E1A33] transition-all">
                                <CreditCard size={32} strokeWidth={2} />
                              </div>
                              <span className="px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-teal-500/15 text-teal-700 dark:text-[#45D9CF] border border-teal-500/25">
                                {monthlyGroups.length} Month{monthlyGroups.length === 1 ? '' : 's'} Available
                              </span>
                            </div>

                            <div className="space-y-3">
                              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white group-hover:text-[#1DBDB3] transition-colors">
                                Monthly Payment
                              </h3>
                              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                                Pay month by month for the active subjects you need. Flexible pay-as-you-go option with simple monthly renewals.
                              </p>
                            </div>

                            {/* Features list */}
                            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/10">
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-[#1DBDB3] shrink-0" />
                                <span>Pay Only for Active Months &amp; Subjects</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-[#1DBDB3] shrink-0" />
                                <span>Change or Add Subjects Any Month</span>
                              </div>
                              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                                <CheckCircle size={15} className="text-[#1DBDB3] shrink-0" />
                                <span>Instant Bank Slip Upload &amp; Verification</span>
                              </div>
                            </div>

                            {monthlyGroups.length > 0 && (
                              <div className="pt-2">
                                <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Available Months</span>
                                <div className="flex flex-wrap gap-1.5">
                                  {monthlyGroups.slice(0, 4).map((g, i) => (
                                    <span key={i} className="text-[11px] font-bold px-3 py-1 rounded-xl bg-slate-100 dark:bg-[#091022] text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-white/10">
                                      {g.name}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="pt-6 mt-6 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-3">
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Pay As You Go</span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handlePaymentPlanSelect('monthly'); }}
                              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1DBDB3] text-[#0E1A33] text-xs font-black shadow-md hover:bg-[#17a39a] transition-colors cursor-pointer"
                            >
                              Select Monthly <ArrowRight size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    );
                })()}

                {/* STEP 4: BENTO SUBJECTS & CHECKOUT SCREEN */}
                {selectionLevel === 4 && selectedBatch && (() => {
                    const streamLogo = selectedBusiness?.programme?.logo || selectedBusiness?.logo;
                    const filteredGroups = getFilteredGroups();
                    const filteredCourses = getFilteredCourses();
                    const activeDiscount = getActiveDiscount();
                    const selectedCourseObjs = filteredCourses.filter(c => selectedSubjects.includes(c.id));

                    const getCourseUnitPrice = (course) => {
                      let cPrice = course.price || 0;
                      try {
                        const parsedGroupPrices = typeof course.groupPrices === 'string' ? JSON.parse(course.groupPrices) : course.groupPrices;
                        if (Array.isArray(parsedGroupPrices) && selectedGroup) {
                          const currentGroupPrice = parsedGroupPrices.find(gp => parseInt(gp.groupId) === parseInt(selectedGroup.id));
                          if (currentGroupPrice && currentGroupPrice.price) cPrice = Number(currentGroupPrice.price);
                        }
                      } catch(e) {}
                      return Number(cPrice);
                    };

                    const getCourseImgVal = (course) => {
                      let imgVal = course.lecturerImage || null;
                      try {
                        const parsedGroupPrices = typeof course.groupPrices === 'string' ? JSON.parse(course.groupPrices) : course.groupPrices;
                        if (Array.isArray(parsedGroupPrices) && selectedGroup) {
                          const currentGroupPrice = parsedGroupPrices.find(gp => parseInt(gp.groupId) === parseInt(selectedGroup.id));
                          if (currentGroupPrice?.lecturerImage) imgVal = currentGroupPrice.lecturerImage;
                          else if (parsedGroupPrices[0]?.lecturerImage) imgVal = parsedGroupPrices[0].lecturerImage;
                        }
                      } catch(e) {}
                      return imgVal;
                    };

                    return (
                    <div className="space-y-5 w-full max-w-6xl mx-auto animate-fade-in">
                      {/* Bento Top Context Header */}
                      <div
                        className="rounded-[26px] border border-orange-200/70 dark:border-white/10 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm"
                        style={{
                          background: isDarkMode
                            ? 'linear-gradient(135deg, #0D1830 0%, #10203F 100%)'
                            : 'linear-gradient(135deg, #FFF3EA 0%, #FFFFFF 55%, #EFFCF9 100%)'
                        }}
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-13 h-13 rounded-2xl bg-white dark:bg-[#091022] border border-slate-200 dark:border-white/15 flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                            {renderLogoMedia(selectedBatch.logo || streamLogo, '🎓', 'w-full h-full object-cover', 'text-2xl leading-none')}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#F26B25]">Step 4 · Subjects &amp; Checkout</span>
                              <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${selectedClassType === 'paper' ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'}`}>
                                {selectedClassType === 'paper' ? 'Paper Class' : 'Theory Class'}
                              </span>
                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-teal-500/15 text-teal-700 dark:text-[#45D9CF]">
                                {paymentPlan === 'full' ? 'One-Time' : 'Monthly'}
                              </span>
                            </div>
                            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight truncate">
                              {selectedBatch.name}
                            </h2>
                          </div>
                        </div>

                        {/* Month / Package Chips */}
                        {filteredGroups.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 bg-white/90 dark:bg-[#091022] p-1.5 rounded-2xl border border-slate-200/80 dark:border-white/10 shrink-0">
                            {filteredGroups.map(group => {
                              const activeGroup = selectedGroup?.id === group.id;
                              return (
                                <button
                                  key={group.id}
                                  type="button"
                                  onClick={() => {
                                    setSelectedGroup(group);
                                    setSelectedSubjects([]);
                                    setUpgradeTrack(paymentPlan === 'monthly' ? 'monthly' : 'full');
                                  }}
                                  className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                                    activeGroup
                                      ? 'bg-[#F26B25] text-[#0E1A33] shadow-sm'
                                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                                  }`}
                                >
                                  {group.name}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
                        <div className="space-y-4 min-w-0">
                          {showStreamFilter && (
                            <div className="flex items-center gap-2 flex-wrap bg-slate-50 dark:bg-[#0D1830] p-3 rounded-2xl border border-slate-200 dark:border-white/10">
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 mr-1">Stream:</span>
                              {availableStreams.map(stream => (
                                <button
                                  key={stream}
                                  type="button"
                                  onClick={() => { setActiveStream(stream); setSelectedSubjects([]); }}
                                  className={`px-3 py-1 rounded-lg text-xs font-bold border transition-all ${
                                    activeStream === stream
                                      ? 'bg-[#F26B25] text-[#0E1A33] border-[#F26B25]'
                                      : 'bg-white dark:bg-[#091022] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                  }`}
                                >
                                  {stream}
                                </button>
                              ))}
                            </div>
                          )}

                          {/* ERP Bundle & Installment Perks Bar */}
                          {(selectedBatch.bundleRulesList?.length > 0 || (selectedBatch.installmentSchedule?.length > 0 && paymentPlan === 'full')) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {selectedBatch.bundleRulesList?.length > 0 && (
                                <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 p-3.5 flex items-start gap-3">
                                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                                    <Tag size={17} />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-200">Bundle Combo Savings Active</p>
                                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                                      {selectedBatch.bundleRulesList.map((r, idx) => (
                                        <span key={idx} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#091022] text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/25">
                                          {r.courseCount}+ Subjects → {r.packagePrice !== null ? `LKR ${Number(r.packagePrice).toLocaleString()} total` : `LKR ${Number(r.pricePerCourse).toLocaleString()} each`}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              )}
                              {selectedBatch.installmentSchedule?.length > 0 && paymentPlan === 'full' && (
                                <div className="rounded-2xl bg-teal-50/70 dark:bg-[#1DBDB3]/10 border border-teal-200 dark:border-[#1DBDB3]/25 p-3.5 flex items-start gap-3">
                                  <div className="w-9 h-9 rounded-xl bg-teal-500/15 text-teal-700 dark:text-[#45D9CF] flex items-center justify-center shrink-0">
                                    <CreditCard size={17} />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-xs font-extrabold text-teal-900 dark:text-[#45D9CF]">Installments Available ({selectedBatch.installmentSchedule.length} Splits)</p>
                                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                                      {selectedBatch.installmentSchedule.map((st, idx) => (
                                        <span key={idx} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white dark:bg-[#091022] text-teal-800 dark:text-slate-200 border border-teal-200 dark:border-white/10">
                                          P{st.step}: LKR {Number(st.amount).toLocaleString()}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Subject Bento Cards */}
                          {filteredGroups.length === 0 || !selectedGroup ? (
                            <div className="text-center py-12 px-6 bg-slate-50 dark:bg-[#0D1830] rounded-3xl border border-slate-200 dark:border-white/10">
                              <BookOpen size={32} className="mx-auto text-slate-400 mb-3" />
                              <h4 className="text-base font-extrabold text-slate-900 dark:text-white">No Payment Groups Configured Yet</h4>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Payment groups for this mode have not been published yet.</p>
                            </div>
                          ) : filteredCourses.length === 0 ? (
                            <div className="text-center py-12 px-6 bg-slate-50 dark:bg-[#0D1830] rounded-3xl border border-slate-200 dark:border-white/10">
                              <p className="text-sm font-bold text-slate-500 dark:text-slate-400">No subjects published under {selectedGroup.name} yet.</p>
                            </div>
                          ) : (
                            <div className="space-y-3 pb-28 lg:pb-2">
                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {filteredCourses.map(course => {
                                  const isAlreadyPaid = paymentPlan === 'monthly'
                                    ? (groupPaidSubjects[selectedGroup.id]?.includes(course.id) || fullPaidSubjects.includes(course.id))
                                    : fullPaidSubjects.includes(course.id);
                                  const isChecked = selectedSubjects.includes(course.id);
                                  const cPrice = getCourseUnitPrice(course);
                                  const courseImage = getCourseImgVal(course);

                                  return (
                                    <label
                                      key={course.id}
                                      className={`rounded-[22px] p-4 sm:p-5 border transition-all flex flex-col justify-between gap-3.5 shadow-sm ${
                                        isAlreadyPaid
                                          ? 'opacity-60 cursor-not-allowed bg-slate-100 dark:bg-[#091022] border-slate-200 dark:border-white/10'
                                          : isChecked
                                            ? 'bg-orange-50/80 dark:bg-[#F26B25]/10 border-[#F26B25] ring-1 ring-[#F26B25]/40 cursor-pointer shadow-md'
                                            : 'bg-white dark:bg-[#0D1830] border-slate-200 dark:border-white/10 hover:border-[#F26B25]/50 cursor-pointer'
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                          <div className="flex items-center gap-1.5 flex-wrap mb-1.5">
                                            {course.code && (
                                              <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-orange-500/10 text-[#F26B25] border border-orange-500/20">
                                                {course.code}
                                              </span>
                                            )}
                                            <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${
                                              parseInt(course.courseType || 1, 10) === 2
                                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                                : 'bg-blue-500/15 text-blue-700 dark:text-blue-300'
                                            }`}>
                                              {parseInt(course.courseType || 1, 10) === 2 ? 'Paper' : 'Theory'}
                                            </span>
                                            {course.sendTute && (
                                              <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-700 dark:text-[#45D9CF]">
                                                Tute Included
                                              </span>
                                            )}
                                          </div>
                                          <h5 className="font-extrabold text-base text-slate-900 dark:text-white leading-snug">{course.name}</h5>
                                          {course.description && (
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{course.description}</p>
                                          )}
                                        </div>

                                        <div className="relative flex items-center justify-center shrink-0 mt-0.5">
                                          <input
                                            type="checkbox"
                                            disabled={isAlreadyPaid}
                                            className="w-5 h-5 rounded-md border-2 border-slate-300 dark:border-white/30 bg-white dark:bg-[#091022] appearance-none checked:bg-[#F26B25] checked:border-transparent cursor-pointer disabled:opacity-50"
                                            checked={isChecked}
                                            onChange={() => setSelectedSubjects(prev => prev.includes(course.id) ? prev.filter(id => id !== course.id) : [...prev, course.id])}
                                          />
                                          {isChecked && <CheckCircle size={14} className="absolute text-[#0E1A33] pointer-events-none" strokeWidth={3} />}
                                        </div>
                                      </div>

                                      <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-[#091022] border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                                            {courseImage ? renderLogoMedia(courseImage, '👨‍🏫', 'w-full h-full object-cover', 'text-lg leading-none') : <User size={16} className="text-slate-500 dark:text-slate-400" />}
                                          </div>
                                          <div className="min-w-0">
                                            <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{course.lecturerName || 'TBA'}</p>
                                            {course.lecturerTitle && (
                                              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">{course.lecturerTitle}</p>
                                            )}
                                          </div>
                                        </div>

                                        <div className="text-right shrink-0">
                                          {isAlreadyPaid ? (
                                            <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 uppercase flex items-center gap-1">
                                              <CheckCircle size={12} /> Enrolled
                                            </span>
                                          ) : activeDiscount && activeDiscount.newPricePerCourse !== null && isChecked && !course.isDiscountExcluded ? (
                                            <>
                                              <span className="block text-[10px] line-through text-slate-400">LKR {cPrice.toLocaleString()}</span>
                                              <span className="block text-sm font-black text-emerald-600 dark:text-emerald-400">LKR {Number(activeDiscount.newPricePerCourse).toLocaleString()}</span>
                                            </>
                                          ) : (
                                            <span className="text-sm font-black text-[#F26B25]">LKR {cPrice.toLocaleString()}</span>
                                          )}
                                        </div>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Right Sticky Checkout Dock — Bento Enrollment Pass */}
                        <div className="fixed bottom-0 left-0 right-0 z-40 lg:sticky lg:top-4 shrink-0">
                          <div className="bg-white dark:bg-[#0D1830] border-t lg:border border-slate-200/90 dark:border-white/15 lg:rounded-[28px] p-4 lg:p-5 shadow-2xl">
                            <div className="hidden lg:block space-y-4">
                              <div className="flex items-center gap-3 pb-3.5 border-b border-slate-200 dark:border-white/10">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-[#091022] border border-slate-200 dark:border-white/10 flex items-center justify-center shrink-0 overflow-hidden">
                                  {renderLogoMedia(selectedBatch.logo || streamLogo, '🎓', 'w-full h-full object-cover', 'text-lg leading-none')}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-[10px] font-black uppercase tracking-widest text-[#F26B25]">Checkout Pass</p>
                                  <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{selectedGroup?.name || selectedBatch.name}</p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 text-[11px]">
                                <div className="bg-slate-50 dark:bg-[#091022] p-2.5 rounded-xl border border-slate-200 dark:border-white/10">
                                  <span className="block text-slate-400 font-bold uppercase text-[9px]">Class Mode</span>
                                  <span className="font-extrabold text-slate-900 dark:text-white">{selectedClassType === 'paper' ? 'Paper Class' : 'Theory Class'}</span>
                                </div>
                                <div className="bg-slate-50 dark:bg-[#091022] p-2.5 rounded-xl border border-slate-200 dark:border-white/10">
                                  <span className="block text-slate-400 font-bold uppercase text-[9px]">Plan</span>
                                  <span className="font-extrabold text-slate-900 dark:text-white">{paymentPlan === 'full' ? 'One-Time' : 'Monthly'}</span>
                                </div>
                              </div>

                              {/* Selected subjects list */}
                              {selectedCourseObjs.length === 0 ? (
                                <div className="py-5 px-3 rounded-2xl bg-slate-50 dark:bg-[#091022] border border-dashed border-slate-300 dark:border-white/15 text-center">
                                  <p className="text-xs font-bold text-slate-500 dark:text-slate-400">Select subjects on the left to calculate fees</p>
                                </div>
                              ) : (
                                <div className="space-y-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                                  {selectedCourseObjs.map(c => (
                                    <div key={c.id} className="flex items-center justify-between gap-2 text-xs bg-slate-50 dark:bg-[#091022] px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10">
                                      <span className="font-bold text-slate-800 dark:text-white truncate">{c.name}</span>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="font-extrabold text-[#F26B25]">LKR {getCourseUnitPrice(c).toLocaleString()}</span>
                                        <button
                                          type="button"
                                          onClick={() => setSelectedSubjects(prev => prev.filter(id => id !== c.id))}
                                          className="text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                                          aria-label={`Remove ${c.name}`}
                                        >
                                          <X size={13} />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* INLINE PAYMENT OPTION SELECTOR (FULL VS INSTALLMENT) */}
                              {paymentPlan === 'full' && checkInstallmentEligibility() && (
                                <div className="rounded-2xl bg-slate-50 dark:bg-[#091022] border border-slate-200 dark:border-white/10 p-3 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                      Payment Option
                                    </span>
                                    <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                      Installment Splits Active
                                    </span>
                                  </div>

                                  <div className="grid grid-cols-2 gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setFinalPaymentType('pay_full')}
                                      className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                                        finalPaymentType === 'pay_full' || !finalPaymentType
                                          ? 'bg-orange-500/10 border-[#F26B25] text-slate-900 dark:text-white shadow-sm ring-1 ring-[#F26B25]/40'
                                          : 'bg-white dark:bg-[#0D1830] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                                      }`}
                                    >
                                      <span className="block text-[9px] font-black uppercase text-slate-400">Option 1</span>
                                      <span className="block text-xs font-black text-slate-900 dark:text-white truncate">Pay Full</span>
                                      <span className="block text-xs font-black text-[#F26B25] mt-0.5">
                                        LKR {Math.max(0, calculateTotal() - walletBalance).toLocaleString()}
                                      </span>
                                    </button>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        const plan = checkInstallmentEligibility();
                                        setAvailableInstallmentPlan(plan);
                                        setFinalPaymentType('installment');
                                      }}
                                      className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                                        finalPaymentType === 'installment'
                                          ? 'bg-teal-500/10 border-[#1DBDB3] text-slate-900 dark:text-white shadow-sm ring-1 ring-[#1DBDB3]/40'
                                          : 'bg-white dark:bg-[#0D1830] border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="block text-[9px] font-black uppercase text-slate-400">Option 2</span>
                                        <span className="text-[8px] font-black px-1.5 py-0.2 rounded bg-teal-500/20 text-[#1DBDB3]">
                                          {checkInstallmentEligibility()?.stepsCount || 3}x
                                        </span>
                                      </div>
                                      <span className="block text-xs font-black text-slate-900 dark:text-white truncate">Installment</span>
                                      <span className="block text-xs font-black text-[#1DBDB3] mt-0.5">
                                        LKR {Math.max(0, Number(JSON.parse(checkInstallmentEligibility().details)[0]?.amount || 0) - walletBalance).toLocaleString()} <span className="text-[9px] font-bold text-slate-400">Today</span>
                                      </span>
                                    </button>
                                  </div>

                                  {finalPaymentType === 'installment' && checkInstallmentEligibility() && (
                                    <div className="pt-2 border-t border-slate-200/80 dark:border-white/10 space-y-1.5 text-[11px]">
                                      {JSON.parse(checkInstallmentEligibility().details).map((st, i) => (
                                        <div key={i} className="flex justify-between items-center text-slate-600 dark:text-slate-300">
                                          <span className="flex items-center gap-1.5">
                                            <span className={`w-1.5 h-1.5 rounded-full ${i === 0 ? 'bg-[#1DBDB3]' : 'bg-slate-400'}`}></span>
                                            {st.label || `Part ${st.step}`}:
                                          </span>
                                          <span className={`font-extrabold ${i === 0 ? 'text-[#1DBDB3]' : 'text-slate-700 dark:text-slate-200'}`}>
                                            LKR {Number(st.amount).toLocaleString()} {i === 0 ? '(Upfront)' : ''}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Mobile payment option switch if installment is eligible */}
                            {paymentPlan === 'full' && checkInstallmentEligibility() && selectedSubjects.length > 0 && (
                              <div className="lg:hidden flex items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-200 dark:border-white/10">
                                <span className="text-[10px] font-black uppercase text-slate-500 dark:text-slate-400">Payment:</span>
                                <div className="flex gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => setFinalPaymentType('pay_full')}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all ${
                                      finalPaymentType === 'pay_full' || !finalPaymentType
                                        ? 'bg-[#F26B25] text-[#0E1A33] border-[#F26B25]'
                                        : 'bg-slate-100 dark:bg-[#091022] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                    }`}
                                  >
                                    Pay Full
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const plan = checkInstallmentEligibility();
                                      setAvailableInstallmentPlan(plan);
                                      setFinalPaymentType('installment');
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border transition-all ${
                                      finalPaymentType === 'installment'
                                        ? 'bg-[#1DBDB3] text-[#0E1A33] border-[#1DBDB3]'
                                        : 'bg-slate-100 dark:bg-[#091022] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10'
                                    }`}
                                  >
                                    Installment
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="flex flex-row lg:flex-col items-center lg:items-stretch justify-between gap-4 lg:mt-4 lg:pt-4 lg:border-t border-slate-200 dark:border-white/10">
                              <div>
                                <span className="block text-[10px] text-slate-500 dark:text-slate-400 uppercase font-extrabold tracking-widest">
                                  {finalPaymentType === 'installment' && checkInstallmentEligibility()
                                    ? 'Payable Today (1st Installment)'
                                    : `Total Payable (${selectedSubjects.length} Selected)`}
                                </span>
                                <span className="block text-xl lg:text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                                  LKR {getFinalPayable().toFixed(2)}
                                </span>
                                {activeDiscount && selectedSubjects.length > 0 && finalPaymentType !== 'installment' && (
                                  <p className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-0.5">
                                    <Tag size={11} /> Bundle Saved LKR {(getOriginalTotal() - calculateTotal()).toFixed(2)}
                                  </p>
                                )}
                                {selectedSubjects.length > 0 && walletBalance > 0 && (
                                  <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">Wallet Applied: -LKR {walletBalance.toFixed(2)}</p>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={handleProceedToPay}
                                disabled={selectedSubjects.length === 0}
                                className="bg-[#F26B25] hover:bg-[#ff7d3a] disabled:opacity-45 disabled:cursor-not-allowed text-[#0E1A33] font-black py-3 lg:py-3.5 px-6 rounded-xl flex justify-center items-center gap-1.5 transition-colors text-xs uppercase tracking-widest shadow-md whitespace-nowrap cursor-pointer"
                              >
                                <span>Proceed to Checkout</span>
                                <ChevronRight size={16} />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    );
                })()}
            </div>
        </div>

        {/* PAYMENT OPTIONS MODAL (FROSTED GLASS BLUR BACKDROP) */}
        {showInstallmentPrompt && createPortal(
            <div className="dark-preserve fixed inset-0 z-[99999] overflow-y-auto bg-black/75 backdrop-blur-xl animate-fade-in flex items-center justify-center p-4 md:p-8" style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)' }}>
                <div className="bg-white dark:bg-[#0D1830] border border-slate-200/90 dark:border-white/15 rounded-[32px] p-6 sm:p-8 max-w-xl w-full relative shadow-2xl text-slate-900 dark:text-white">
                    <button
                      onClick={() => setShowInstallmentPrompt(false)}
                      className="absolute top-5 right-5 text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 p-2.5 rounded-xl transition-colors cursor-pointer"
                      aria-label="Close payment options"
                    >
                      <X size={18}/>
                    </button>

                    <div className="flex items-center gap-3.5 mb-2">
                      <div className="w-11 h-11 rounded-2xl bg-orange-500/15 text-[#F26B25] border border-orange-500/25 flex items-center justify-center font-black shrink-0">
                        <CreditCard size={22} />
                      </div>
                      <div>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">Payment Options</h2>
                        <p className="text-slate-500 dark:text-slate-300 text-xs font-medium">Choose between paying upfront in full or splitting across scheduled installments.</p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-4 mt-6">
                        <button onClick={() => { setFinalPaymentType('pay_full'); setShowInstallmentPrompt(false); setShowPaymentModal(true); }} 
                                className="w-full bg-slate-50 dark:bg-[#091022] hover:bg-orange-50/70 dark:hover:bg-[#F26B25]/10 border-2 border-slate-200 dark:border-white/15 hover:border-[#F26B25] text-left p-5 rounded-2xl transition-all group cursor-pointer shadow-sm">
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="block text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest font-black group-hover:text-[#F26B25]">Option 1</span>
                              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">Single Payment</span>
                            </div>
                            <span className="block text-base text-slate-900 dark:text-white font-extrabold mb-1">Pay Full Amount Now</span>
                            <div className="flex items-baseline gap-2">
                              <span className="text-2xl text-[#F26B25] font-black">LKR {Math.max(0, calculateTotal() - walletBalance).toFixed(2)}</span>
                              <span className="text-xs text-slate-400 font-bold">Total upfront</span>
                            </div>
                        </button>

                        <button onClick={() => { setFinalPaymentType('installment'); setShowInstallmentPrompt(false); setShowPaymentModal(true); }} 
                                className="w-full bg-slate-50 dark:bg-[#091022] hover:bg-teal-50/70 dark:hover:bg-[#1DBDB3]/10 border-2 border-slate-200 dark:border-white/15 hover:border-[#1DBDB3] text-left p-5 rounded-2xl transition-all group cursor-pointer shadow-sm">
                            <div className="flex justify-between items-center mb-1.5">
                                <span className="block text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-widest font-black">Option 2</span>
                                <span className="bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] px-2.5 py-0.5 rounded-md font-black uppercase tracking-widest border border-amber-500/30">Available</span>
                            </div>
                            <span className="block text-base text-slate-900 dark:text-white font-extrabold mb-3">Pay via Scheduled Installments</span>

                            <div className="bg-white dark:bg-[#0D1830] rounded-xl p-3.5 mb-3.5 space-y-2 border border-slate-200 dark:border-white/10">
                                {availableInstallmentPlan && JSON.parse(availableInstallmentPlan.details).map((step, idx) => (
                                    <div key={idx} className="flex justify-between items-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                                        <span className="flex items-center gap-1.5">
                                          <span className={`w-2 h-2 rounded-full ${idx === 0 ? 'bg-[#1DBDB3]' : 'bg-slate-400'}`}></span>
                                          {step.label || `Part ${step.step}`}:
                                        </span>
                                        <span className="text-slate-900 dark:text-white font-extrabold bg-slate-100 dark:bg-[#091022] px-2.5 py-0.5 rounded border border-slate-200 dark:border-white/10">
                                          LKR {Number(step.amount).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                            </div>
                            <div className="bg-[#F26B25] hover:bg-[#ff7d3a] text-[#0E1A33] font-black py-3 rounded-xl text-xs text-center shadow-md transition-colors uppercase tracking-wider">
                                Select &amp; Pay LKR {Math.max(0, (availableInstallmentPlan ? Number(JSON.parse(availableInstallmentPlan.details)[0]?.amount) : 0) - walletBalance).toFixed(2)} Today
                            </div>
                        </button>
                    </div>
                </div>
            </div>,
            document.body
        )}

        {/* SUBMIT PAYMENT MODAL (FROSTED GLASS BLUR BACKDROP) */}
        {showPaymentModal && createPortal(
            <div className="dark-preserve fixed inset-0 z-[99999] overflow-y-auto bg-black/75 backdrop-blur-xl animate-fade-in flex items-center justify-center p-4 md:p-8 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)' }}>
                <div className="bg-white dark:bg-[#0D1830] border border-slate-200/90 dark:border-white/15 rounded-[32px] p-6 sm:p-8 w-full max-w-xl relative shadow-2xl text-slate-900 dark:text-white my-auto">
                    <div className="flex justify-between items-center mb-5">
                        <div>
                            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mb-0.5 select-none">Submit Payment</h2>
                            <p className="text-slate-500 dark:text-slate-300 font-medium text-xs">Upload your bank deposit slip or e-receipt to complete enrollment.</p>
                        </div>
                        <button
                          onClick={() => setShowPaymentModal(false)}
                          className="text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 p-2.5 rounded-xl transition-colors cursor-pointer"
                          aria-label="Close payment modal"
                        >
                          <X size={18}/>
                        </button>
                    </div>
                
                    <div className="bg-orange-50/80 dark:bg-[#091022] border border-orange-200 dark:border-white/15 rounded-2xl p-4 text-center mb-5">
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400 uppercase font-extrabold tracking-widest mb-1">
                          {finalPaymentType === 'installment' ? '1st Installment Due Now' : 'Amount to Pay Now'}
                        </span>
                        <span className="block text-3xl sm:text-4xl text-[#F26B25] font-black">LKR {getFinalPayable().toFixed(2)}</span>
                    </div>

                    <div className="mb-4">
                        <div className="w-full min-h-[160px] flex flex-col justify-center items-center border-2 border-dashed border-slate-300 dark:border-white/20 bg-slate-50 dark:bg-[#091022] rounded-2xl p-6 text-center hover:border-[#F26B25] hover:bg-orange-50/40 dark:hover:bg-[#F26B25]/5 transition-colors cursor-pointer mb-4 relative overflow-hidden" onClick={openSlipInstructions}>
                            <div className="absolute top-3 right-3 bg-blue-500 text-white p-1 rounded-full shadow-sm"><Info size={14}/></div>
                            <input type="file" id="slip-upload" className="hidden" multiple accept="image/*,application/pdf" onChange={handleFileChange} />
                            <input type="file" id="slip-upload-camera" className="hidden" accept="image/*" capture="environment" onChange={handleFileChange} />
                            <div className="flex flex-col items-center w-full">
                                <div className="flex gap-3 mb-2 text-[#F26B25]">
                                    <UploadCloud size={28} />
                                    <Camera size={28} />
                                </div>
                                <span className="text-slate-900 dark:text-white font-extrabold text-sm mb-1">
                                    {slipFiles.length > 0 ? `${slipFiles.length} File(s) Selected` : 'Click to Upload Bank Slip'}
                                </span>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mb-3">
                                    Select from Gallery, Files, or snap a live photo (Max 4 slips. PNG, JPG, PDF)
                                </span>

                                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                    <button 
                                        type="button" 
                                        onClick={() => document.getElementById('slip-upload')?.click()}
                                        className="px-3.5 py-1.5 bg-white dark:bg-[#0D1830] hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-white text-xs font-bold rounded-xl flex items-center gap-1.5 border border-slate-200 dark:border-white/15 shadow-sm transition-all active:scale-95 cursor-pointer"
                                    >
                                        <UploadCloud size={14} className="text-blue-500 dark:text-blue-400" />
                                        <span>Gallery / Files</span>
                                    </button>
                                    <button 
                                        type="button" 
                                        onClick={() => document.getElementById('slip-upload-camera')?.click()}
                                        className="px-3.5 py-1.5 bg-white dark:bg-[#0D1830] hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-white text-xs font-bold rounded-xl flex items-center gap-1.5 border border-slate-200 dark:border-white/15 shadow-sm transition-all active:scale-95 cursor-pointer"
                                    >
                                        <Camera size={14} className="text-emerald-600 dark:text-emerald-400" />
                                        <span>Camera</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                        
                        {slipFiles.length > 0 && (
                            <div className="mb-4 bg-slate-50 dark:bg-[#091022] p-3 rounded-xl border border-slate-200 dark:border-white/15 space-y-1.5">
                                {slipFiles.map((file, i) => (
                                    <div key={i} className="flex justify-between items-center text-xs">
                                        <div className="flex items-center gap-2 truncate pr-3">
                                            <Paperclip size={12} className="text-slate-500 dark:text-slate-400 shrink-0"/>
                                            <span className="text-slate-800 dark:text-white font-medium truncate">{file.name}</span>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="text-slate-500 dark:text-slate-400 font-medium">{(file.size / 1024 / 1024).toFixed(1)}MB</span>
                                            <button onClick={() => removeFile(i)} className="text-rose-500 hover:text-rose-600 cursor-pointer"><X size={14}/></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        <div>
                            <label className="text-[10px] font-extrabold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-1.5 block">Remark (Optional)</label>
                            <textarea value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Type any message..." rows="2" className="w-full bg-slate-50 dark:bg-[#091022] border border-slate-200 dark:border-white/15 rounded-xl p-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 outline-none focus:border-[#F26B25] transition-colors resize-none"></textarea>
                        </div>
                    </div>

                    <button onClick={handleFinalSubmit} disabled={isSubmitting} 
                        className="w-full mt-2 bg-[#F26B25] hover:bg-[#ff7d3a] text-[#0E1A33] font-black py-3.5 rounded-xl transition-colors disabled:opacity-50 text-xs uppercase tracking-widest shadow-md cursor-pointer">
                        {isSubmitting ? 'Processing...' : 'Confirm Payment'}
                    </button>
                </div>
            </div>,
            document.body
        )}

        {/* 🔥 SLIP INSTRUCTIONS POPUP (FROSTED GLASS BLUR BACKDROP) 🔥 */}
        {showSlipInstructions && createPortal(
            <div className="dark-preserve fixed inset-0 z-[99999] flex items-center justify-center p-4 md:p-8 overflow-y-auto bg-black/75 backdrop-blur-xl animate-fade-in [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" style={{ backgroundColor: 'rgba(0, 0, 0, 0.75)' }}>
                <div className="bg-white dark:bg-[#0D1830] border border-slate-200/90 dark:border-white/15 p-6 md:p-8 rounded-[32px] max-w-2xl w-full shadow-2xl relative text-slate-900 dark:text-white my-auto">
                    <h3 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white mb-4 md:mb-6 border-b border-slate-200 dark:border-white/15 pb-3 md:pb-4">Slip Upload Guidelines</h3>
                    
                    <div className="space-y-4 md:space-y-6">
                        <div className="bg-slate-50 dark:bg-[#091022] p-4 md:p-5 rounded-2xl border border-slate-200 dark:border-white/10">
                            <h4 className="text-[#F26B25] font-extrabold mb-2 md:mb-3 flex items-center gap-2 text-sm md:text-base"><Camera size={16}/> Bank Deposit / CDM Slips</h4>
                            <ul className="text-xs md:text-sm text-slate-600 dark:text-slate-300 list-disc pl-4 md:pl-5 space-y-1 md:space-y-2 leading-relaxed mb-4">
                                <li>Capture the image clearly showing <strong className="text-slate-900 dark:text-white">all 4 corners</strong> of the slip.</li>
                                <li>The photo must be <strong className="text-slate-900 dark:text-white">clear and not blurry</strong>.</li>
                                <li><strong className="text-slate-900 dark:text-white">Reference number, date, and time</strong> must be clearly visible and legible.</li>
                            </ul>
                            <div className="flex gap-2 md:gap-4">
                                <div className="flex-1 bg-white dark:bg-[#0D1830] border border-emerald-500/40 rounded-xl p-2 md:p-3 text-center flex flex-col justify-between">
                                    <img src={correctCdmImg} className="w-full h-20 md:h-28 object-contain rounded-lg mb-2" alt="Correct"/>
                                    <span className="text-emerald-600 dark:text-emerald-400 text-[10px] md:text-xs font-extrabold uppercase flex justify-center items-center gap-1"><CheckCircle size={12}/> Correct</span>
                                </div>
                                <div className="flex-1 bg-white dark:bg-[#0D1830] border border-rose-500/40 rounded-xl p-2 md:p-3 text-center flex flex-col justify-between">
                                    <img src={wrongCdmImg} className="w-full h-20 md:h-28 object-contain rounded-lg mb-2 opacity-70" alt="Wrong"/>
                                    <span className="text-rose-600 dark:text-rose-400 text-[10px] md:text-xs font-extrabold uppercase flex justify-center items-center gap-1"><X size={12}/> Incorrect</span>
                                </div>
                            </div>
                        </div>
                        <div className="bg-slate-50 dark:bg-[#091022] p-4 md:p-5 rounded-2xl border border-slate-200 dark:border-white/10">
                            <h4 className="text-blue-600 dark:text-blue-400 font-extrabold mb-2 md:mb-3 flex items-center gap-2 text-sm md:text-base"><MonitorPlay size={16}/> Bank Slip or e-Receipts</h4>
                            <ul className="text-xs md:text-sm text-slate-600 dark:text-slate-300 list-disc pl-4 md:pl-5 space-y-1 md:space-y-2 leading-relaxed mb-4">
                                <li><strong className="text-slate-900 dark:text-white">Reference number, date, and time</strong> must be fully visible.</li>
                                <li>Upload the full screenshot or receipt without cropping essential details.</li>
                            </ul>
                             <div className="flex gap-2 md:gap-4">
                                <div className="flex-1 bg-white dark:bg-[#0D1830] border border-emerald-500/40 rounded-xl p-2 md:p-3 text-center flex flex-col justify-between">
                                    <img src={correctReceiptImg} className="w-full h-20 md:h-28 object-contain rounded-lg mb-2 border border-slate-200 dark:border-white/10" alt="Correct"/>
                                    <span className="text-emerald-600 dark:text-emerald-400 text-[10px] md:text-xs font-extrabold uppercase flex justify-center items-center gap-1"><CheckCircle size={12}/> Correct</span>
                                </div>
                                <div className="flex-1 bg-white dark:bg-[#0D1830] border border-rose-500/40 rounded-xl p-2 md:p-3 text-center flex flex-col justify-between">
                                    <img src={wrongReceiptImg} className="w-full h-20 md:h-28 object-contain rounded-lg mb-2 opacity-70 border border-slate-200 dark:border-white/10" alt="Wrong"/>
                                    <span className="text-rose-600 dark:text-rose-400 text-[10px] md:text-xs font-extrabold uppercase flex justify-center items-center gap-1"><X size={12}/> Incorrect</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 md:mt-8 flex flex-wrap justify-end gap-3 md:gap-4">
                        <button onClick={() => setShowSlipInstructions(false)} className="px-4 md:px-6 py-2.5 md:py-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/10 dark:hover:bg-white/20 text-slate-700 dark:text-slate-200 text-xs md:text-sm font-bold transition-colors cursor-pointer">Cancel</button>
                        <button onClick={() => { document.getElementById('slip-upload')?.click(); setShowSlipInstructions(false); }} className="px-4 md:px-5 py-2.5 md:py-3 rounded-xl bg-blue-600 text-white text-xs md:text-sm font-bold hover:bg-blue-500 shadow-md transition-colors flex items-center gap-2 cursor-pointer">
                            <UploadCloud size={16} /> Choose from Gallery / Files
                        </button>
                        <button onClick={() => { document.getElementById('slip-upload-camera')?.click(); setShowSlipInstructions(false); }} className="px-4 md:px-5 py-2.5 md:py-3 rounded-xl bg-emerald-600 text-white text-xs md:text-sm font-bold hover:bg-emerald-500 shadow-md transition-colors flex items-center gap-2 cursor-pointer">
                            <Camera size={16} /> Take Photo (Camera)
                        </button>
                    </div>
                </div>
            </div>,
            document.body
        )}
    </div>
  );
};

export default EnrollmentTab;