import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import axios from '../../../api/axios';
import { Loader2, CheckCircle, Clock, Wallet, CalendarDays, AlertTriangle, UploadCloud, X, Camera, MonitorPlay, Paperclip, Info, Receipt, CreditCard, ShieldCheck } from 'lucide-react';
import { PageHead, Card, CardTitle, Pill, Empty } from './sunrise/ui';
import toast from 'react-hot-toast';

import correctCdmImg from '../../../assets/correct-cdm.jpg';
import wrongCdmImg from '../../../assets/wrong-cdm.jpg';
import correctReceiptImg from '../../../assets/correct-receipt.jpg';
import wrongReceiptImg from '../../../assets/wrong-receipt.jpg';

export default function PaymentHistory({ isActive = true }) {
    const [payments, setPayments] = useState({ upcoming: [], completed: [] });
    const [loading, setLoading] = useState(true);

    const [payModal, setPayModal] = useState(null);
    const [slipFiles, setSlipFiles] = useState([]);
    const [remark, setRemark] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showSlipInstructions, setShowSlipInstructions] = useState(false);
    
    const [paymentMethod, setPaymentMethod] = useState('slip'); // 'slip' or 'paycorp'
    const [paycorpIframeUrl, setPaycorpIframeUrl] = useState(null);
    const [agreedToTerms, setAgreedToTerms] = useState(false);
    const activePayingModalRef = React.useRef(null);

    const backendBaseUrl = axios.defaults.baseURL.replace('/api', '');

    const fetchPayments = async () => {
        setLoading(true);
        try {
            let res;
            try { res = await axios.get(`/student/my-payments?t=${new Date().getTime()}`); } 
            catch (err) { res = await axios.get(`/payments/my-payments?t=${new Date().getTime()}`); }

            const all = res?.data?.oldPayments || res?.data || [];
            const upcomingList = [];
            const historyList = [];

            all.forEach(p => {
                const isRejectedOrTrashedDue = (p.status === 2 || p.status === 5) && (p.dueDate || p.method === 'Upcoming');

                if (isRejectedOrTrashedDue) {
                    upcomingList.push(p);
                } else if (p.status === 5) {
                    return; // Ignore general trashed payments
                } else {
                    const isVerifying = p.status === -1 || (p.status === 0 && p.method === 'Slip');
                    
                    if (p.status === 1 || p.status === 2 || p.status === 3 || p.status === 4 || isVerifying) {
                        p.displayStatus = (p.status === 1 || p.status === 4) ? 'Approved' 
                                         : p.status === 3 ? 'Expired'
                                         : p.status === 2 ? 'Rejected' 
                                         : 'Verifying';
                        historyList.push(p);
                    } else {
                        upcomingList.push(p);
                    }
                }
            });

            setPayments({ upcoming: upcomingList, completed: historyList });
        } catch (error) { 
            console.error(error); 
        } finally { 
            setLoading(false); 
        }
    };

    useEffect(() => {
        if (isActive) {
            fetchPayments();
        }
        const handleRefresh = () => fetchPayments();
        window.addEventListener('refreshPayments', handleRefresh);
        return () => window.removeEventListener('refreshPayments', handleRefresh);
    }, [isActive]);

    // 🔥 Listen to Sampath IPG (Paycorp) complete event
    useEffect(() => {
        const handleMessage = async (event) => {
            if (event.data?.type === 'PAYCORP_COMPLETE') {
                setPaycorpIframeUrl(null);
                const { reqid, businessId } = event.data;
                const currentPay = activePayingModalRef.current;
                if (!currentPay) return;

                const toastId = toast.loading("Verifying payment with Sampath Bank...");
                try {
                    setIsSubmitting(true);
                    const res = await axios.post('/student/paycorp-complete', { reqid, businessId });
                    if (res.data?.success && res.data?.status === 'success') {
                        toast.success("Payment verified! Updating records...", { id: toastId });
                        await axios.post('/student/pay-due-online', {
                            paymentId: currentPay.id,
                            orderId: reqid,
                            method: 'Paycorp',
                            isVirtual: currentPay.id?.toString().startsWith('virtual_') ? 'true' : 'false',
                            businessId: currentPay.businessId,
                            batchId: currentPay.batchId,
                            groupId: currentPay.groupId,
                            amount: currentPay.amount,
                            subjects: typeof currentPay.subjects === 'string' ? currentPay.subjects : JSON.stringify(currentPay.subjects)
                        });
                        toast.success("Due payment completed successfully!");
                        setPayModal(null);
                        setSlipFiles([]);
                        setRemark('');
                        setPaymentMethod('slip');
                        setAgreedToTerms(false);
                        await fetchPayments();
                    } else {
                        toast.error("Payment failed or cancelled.", { id: toastId });
                    }
                } catch (e) {
                    console.error("Paycorp Due Verification Error:", e);
                    toast.error("Error verifying payment with server.", { id: toastId });
                } finally {
                    setIsSubmitting(false);
                    activePayingModalRef.current = null;
                }
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, []);

    const formatDate = (ds) => ds ? new Date(ds).toISOString().split('T')[0] : 'N/A';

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

    const removeFile = (indexToRemove) => {
        setSlipFiles(slipFiles.filter((_, index) => index !== indexToRemove));
    };

    const openSlipInstructions = () => setShowSlipInstructions(true);

    const confirmSlipInstructions = () => {
        const fileInput = document.getElementById('slip-upload-due');
        if (fileInput) fileInput.click();
        setShowSlipInstructions(false); 
    };

    const openSlipsInNewTab = (slips) => {
        if (!slips || slips.length === 0) return toast.error("No slips to view.");

        const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        const baseUrl = isLocalhost ? 'http://localhost:5000' : 'https://sm48pro.lk';

        const slipsHtml = slips.map((imgStr, index) => {
            const fileUrl = `${baseUrl}/api/storage/documents/${imgStr}`;
            const isPdf = imgStr.toLowerCase().endsWith('.pdf');
            if (isPdf) {
                return `
                <div class="slip-card">
                    <div class="title">Document ${index + 1} (PDF)</div>
                    <embed src="${fileUrl}" type="application/pdf" width="100%" height="600px" />
                    <a href="${fileUrl}" target="_blank" class="download-btn">Open PDF in New Tab</a>
                </div>`;
            } else {
                return `
                <div class="slip-card">
                    <div class="title">Image ${index + 1}</div>
                    <img src="${fileUrl}" alt="Slip ${index + 1}"/>
                    <a href="${fileUrl}" target="_blank" class="download-btn">View Full Image</a>
                </div>`;
            }
        }).join('');

        const htmlContent = `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>My Uploaded Slips</title>
            <style>
                body { background-color: #0f172a; color: white; font-family: system-ui, -apple-system, sans-serif; padding: 2rem; display: flex; flex-direction: column; align-items: center; gap: 2rem; margin: 0; }
                .header { text-align: center; margin-bottom: 1rem; }
                .header h2 { color: #10b981; margin: 0; font-size: 2rem; }
                .slip-card { background: #1e293b; border: 1px solid #334155; border-radius: 1rem; padding: 1.5rem; width: 100%; max-width: 800px; display: flex; flex-direction: column; align-items: center; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.5); }
                img { max-width: 100%; height: auto; border-radius: 0.5rem; border: 1px solid #334155; }
                embed { border-radius: 0.5rem; border: 1px solid #334155; background-color: white; }
                .title { width: 100%; text-align: left; margin-bottom: 1rem; font-size: 1rem; font-weight: bold; color: #cbd5e1; border-bottom: 1px solid #334155; padding-bottom: 0.5rem; }
                .download-btn { margin-top: 1rem; padding: 0.5rem 1rem; background-color: #3b82f6; color: white; text-decoration: none; border-radius: 0.5rem; font-size: 0.875rem; font-weight: bold; }
                .download-btn:hover { background-color: #2563eb; }
            </style>
        </head>
        <body>
            <div class="header">
                <h2>My Uploaded Slips</h2>
            </div>
            ${slipsHtml}
        </body>
        </html>
        `;

        const newWindow = window.open('', '_blank');
        if (newWindow) {
            newWindow.document.write(htmlContent);
            newWindow.document.close();
        } else {
            toast.error("Popup blocked! Please allow popups for this site.");
        }
    };

    const handlePayDue = async (e) => {
        e.preventDefault();

        if (paymentMethod === 'paycorp') {
            if (!agreedToTerms) {
                return toast.error("Please agree to the Terms & Conditions before proceeding.");
            }

            const amountToPay = parseFloat(payModal.amount);
            if (!amountToPay || isNaN(amountToPay) || amountToPay <= 0) {
                return toast.error("Invalid payment amount.");
            }

            setIsSubmitting(true);
            try {
                const targetBusinessId = payModal.businessId || localStorage.getItem('businessId');
                if (!targetBusinessId) {
                    toast.error("Business ID not found for payment.");
                    setIsSubmitting(false);
                    return;
                }

                const orderId = `DUE-${payModal.id}-${Date.now()}`;
                activePayingModalRef.current = payModal;

                const initRes = await axios.post('/student/paycorp-init', {
                    amount: amountToPay,
                    orderId: orderId,
                    businessId: targetBusinessId
                });

                if (initRes.data && initRes.data.success && initRes.data.paymentUrl) {
                    setPaycorpIframeUrl(initRes.data.paymentUrl);
                } else {
                    toast.error(initRes.data?.message || "Failed to initialize Sampath IPG.");
                    setIsSubmitting(false);
                    activePayingModalRef.current = null;
                }
            } catch (error) {
                console.error("Paycorp Dues Error:", error);
                toast.error(error.response?.data?.message || "Failed to initiate online payment.");
                setIsSubmitting(false);
                activePayingModalRef.current = null;
            }

        } else {
            // 🔥 SLIP PAYMENT
            if (slipFiles.length === 0) return toast.error("Please upload your bank slip(s).");
            
            setIsSubmitting(true);
            const formData = new FormData();
            formData.append('paymentId', payModal.id); 
            if (remark) formData.append('remark', remark);

            if (payModal.id && payModal.id.toString().startsWith('virtual_')) {
                formData.append('isVirtual', 'true');
                if (payModal.businessId) formData.append('businessId', payModal.businessId);
                if (payModal.batchId) formData.append('batchId', payModal.batchId);
                if (payModal.groupId) formData.append('groupId', payModal.groupId);
                if (payModal.amount) formData.append('amount', payModal.amount);
                if (payModal.subjects) formData.append('subjects', typeof payModal.subjects === 'string' ? payModal.subjects : JSON.stringify(payModal.subjects));
            }

            slipFiles.forEach(file => {
                formData.append('slipImages', file);
            });

            try {
                await axios.post('/student/upload-due-slip', formData, { headers: { 'Content-Type': 'multipart/form-data' }});
                toast.success("Slip uploaded successfully! Awaiting verification.");
                setPayModal(null);
                setSlipFiles([]);
                setRemark('');
                setAgreedToTerms(false);
                await fetchPayments();
            } catch (error) {
                toast.error("Failed to upload slip. Try again.");
            } finally {
                setIsSubmitting(false);
            }
        }
    };


    if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#F26B25]" size={40}/></div>;

    const money = (n) => `LKR ${Number(parseFloat(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const totalDue = payments.upcoming.reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
    const totalPaid = payments.completed.filter((p) => p.displayStatus === 'Approved').reduce((s, p) => s + (parseFloat(p.amount) || 0), 0);
    const verifying = payments.completed.filter((p) => p.displayStatus === 'Verifying').length;
    const statusTone = { Approved: 'teal', Expired: 'orange', Rejected: 'danger', Verifying: 'navy' };
    const closeModal = () => { setPayModal(null); setSlipFiles([]); setRemark(''); setPaymentMethod('slip'); setAgreedToTerms(false); };
    const ClassTag = ({ p }) => p.classType === 2 ? <Pill tone="orange">📝 Paper class</Pill> : <Pill tone="teal">📘 Theory class</Pill>;

    return (
        <div className="sr-page dark-preserve w-full pb-10">
            <PageHead eyebrow="Billing" title="My payments" subtitle="Pay upcoming fees and keep track of everything you've paid." />

            {/* Summary tiles */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <div className="dark-preserve rounded-[28px] p-6 text-white flex flex-col min-h-[140px]" style={{ background: payments.upcoming.length ? 'radial-gradient(380px 200px at 100% 0%, rgba(255,170,122,.5), transparent 60%), linear-gradient(135deg,#F26B25,#C9501A)' : 'linear-gradient(135deg,#1DBDB3,#13968E)' }}>
                    <span className="text-[12.5px] font-extrabold uppercase tracking-[0.08em] text-white/80">{payments.upcoming.length ? 'To pay now' : 'All settled'}</span>
                    <span className="mt-auto text-[30px] font-extrabold tracking-[-0.02em] leading-none">{payments.upcoming.length ? money(totalDue) : 'Nothing due 🎉'}</span>
                    <span className="text-[13px] text-white/80 font-semibold mt-1.5">{payments.upcoming.length} pending item{payments.upcoming.length === 1 ? '' : 's'}</span>
                </div>
                <div className="sr-card p-6 flex flex-col min-h-[140px]">
                    <span className="w-10 h-10 rounded-xl bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)] flex items-center justify-center"><ShieldCheck size={19} /></span>
                    <span className="mt-auto text-[24px] font-extrabold text-[var(--sr-text)] leading-none">{money(totalPaid)}</span>
                    <span className="text-[13px] font-bold text-[var(--sr-muted)] mt-1.5">Paid & approved</span>
                </div>
                <div className="sr-card p-6 flex flex-col min-h-[140px]">
                    <span className="w-10 h-10 rounded-xl bg-[var(--sr-navy-soft)] text-[var(--sr-navy-ink)] flex items-center justify-center"><Clock size={19} /></span>
                    <span className="mt-auto text-[24px] font-extrabold text-[var(--sr-text)] leading-none">{verifying}</span>
                    <span className="text-[13px] font-bold text-[var(--sr-muted)] mt-1.5">Slips being verified</span>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* UPCOMING / PENDING */}
                <Card className="xl:col-span-7">
                    <CardTitle icon={Wallet} title="Upcoming & pending" tone="orange" />
                    {payments.upcoming.length === 0 ? (
                        <Empty icon={CheckCircle} title="No pending payments" text="You're fully paid up. New monthly fees will appear here before they're due." />
                    ) : (
                        <div className="space-y-3">
                            {payments.upcoming.map((p, idx) => {
                                let isLate = p.dueDate ? new Date(p.dueDate) < new Date() : false;
                                if (p.status === 3) isLate = true;
                                const rejected = p.status === 2 || p.status === 5;
                                return (
                                    <div key={idx} className={`rounded-[22px] p-4 sm:p-5 ${isLate || rejected ? 'bg-[var(--sr-danger-soft)]' : 'bg-[var(--sr-card-2)]'}`}>
                                        <div className="flex flex-wrap items-center gap-1.5 mb-2">
                                            <ClassTag p={p} />
                                            {p.isInstallment && p.installmentNo && <Pill tone="navy">Phase {p.installmentNo}</Pill>}
                                            {rejected && <Pill tone="danger">Slip rejected · pay again</Pill>}
                                        </div>
                                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                                            <div className="min-w-0">
                                                <h4 className="m-0 text-[16.5px] font-extrabold text-[var(--sr-text)] leading-snug">{p.courseName}</h4>
                                                <p className={`m-0 mt-1 text-[12.5px] font-bold flex items-center gap-1.5 ${isLate ? 'text-[var(--sr-danger)]' : 'text-[var(--sr-muted)]'}`}>
                                                    <CalendarDays size={14} />
                                                    {p.dueDate ? `Due ${formatDate(p.dueDate)}` : `Generated ${formatDate(p.createdDate)}`}
                                                    {isLate && <><AlertTriangle size={14} /> Overdue</>}
                                                </p>
                                                <div className="mt-2 text-[24px] font-extrabold tracking-[-0.02em] text-[var(--sr-text)]">{money(p.amount)}</div>
                                            </div>
                                            <button type="button" onClick={() => setPayModal(p)} className="h-12 px-6 rounded-2xl bg-[var(--sr-orange)] text-white text-[14.5px] font-extrabold flex items-center justify-center gap-2 shadow-[0_12px_26px_-12px_rgba(242,107,37,0.85)] hover:brightness-110 cursor-pointer shrink-0">
                                                <CreditCard size={17} /> Pay now
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </Card>

                {/* HISTORY */}
                <Card className="xl:col-span-5">
                    <CardTitle icon={Receipt} title="Payment history" tone="teal" />
                    {payments.completed.length === 0 ? (
                        <Empty icon={Receipt} title="No history yet" />
                    ) : (
                        <div className="space-y-2 max-h-[70vh] overflow-y-auto sr-scroll pr-1">
                            {payments.completed.map((p, idx) => (
                                <div key={idx} className="rounded-[20px] bg-[var(--sr-card-2)] p-4">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap gap-1.5 mb-1.5">
                                                <ClassTag p={p} />
                                                {p.isInstallment && p.installmentNo && <Pill tone="ghost">Phase {p.installmentNo}</Pill>}
                                            </div>
                                            <h4 className="m-0 text-[14.5px] font-bold text-[var(--sr-text)] leading-snug">{p.courseName}</h4>
                                            <p className="m-0 mt-1 text-[12px] text-[var(--sr-muted)] flex items-center gap-1"><CalendarDays size={12} /> {formatDate(p.createdDate)}</p>
                                        </div>
                                        <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                                            <span className="text-[15.5px] font-extrabold text-[var(--sr-text)]">{money(p.amount)}</span>
                                            <Pill tone={statusTone[p.displayStatus] || 'ghost'}>{p.displayStatus}</Pill>
                                            {p.slips && p.slips.length > 0 && (
                                                <button type="button" onClick={() => openSlipsInNewTab(p.slips)} className="text-[12px] font-extrabold text-[var(--sr-orange)] hover:underline cursor-pointer">View slip</button>
                                            )}
                                        </div>
                                    </div>
                                    {(p.excessAmount > 0 || p.arrearsAmount > 0) && (
                                        <div className="mt-2.5 flex flex-wrap gap-1.5 justify-end">
                                            {p.excessAmount > 0 && <Pill tone="teal">Overpaid: +LKR {p.excessAmount} to wallet</Pill>}
                                            {p.arrearsAmount > 0 && <Pill tone="danger">Short: -LKR {p.arrearsAmount} in wallet</Pill>}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </Card>
            </div>

            {/* PAY DUE MODAL */}
            {payModal && createPortal(
                <div className="sr-portal dark-preserve fixed inset-0 z-[9999] bg-black/55 backdrop-blur-sm overflow-y-auto">
                    <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4 sm:py-10">
                        <div className="bg-[var(--sr-card)] text-[var(--sr-text)] rounded-t-[28px] sm:rounded-[28px] w-full max-w-md p-6 md:p-7 relative shadow-2xl">
                            <button type="button" onClick={closeModal} className="absolute top-5 right-5 w-10 h-10 rounded-xl bg-[var(--sr-card-2)] text-[var(--sr-text)] flex items-center justify-center cursor-pointer" aria-label="Close">
                                <X size={18} />
                            </button>

                            <h3 className="m-0 text-[22px] font-extrabold pr-12">Pay this fee</h3>
                            <p className="m-0 mt-1 text-[13px] text-[var(--sr-muted)]">Upload a bank slip or pay online with your card.</p>

                            <div className="dark-preserve mt-5 rounded-[22px] p-5 text-white" style={{ background: 'linear-gradient(135deg,#0B1226,#1A2547)' }}>
                                <p className="m-0 text-[11.5px] font-extrabold uppercase tracking-[0.1em] text-white/70">Amount due</p>
                                <p className="m-0 mt-1 text-[30px] font-extrabold tracking-[-0.02em] text-[#FFAA7A]">{money(payModal.amount)}</p>
                                <p className="m-0 mt-1 text-[13px] font-semibold text-white/80">{payModal.courseName}</p>
                            </div>

                            <div className="mt-5 grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[var(--sr-card-2)]">
                                {[['slip', 'Bank slip'], ['paycorp', 'Card (Sampath IPG)']].map(([k, label]) => (
                                    <button key={k} type="button" onClick={() => setPaymentMethod(k)} className={`h-11 rounded-xl text-[13px] font-extrabold transition-colors cursor-pointer ${paymentMethod === k ? 'bg-[var(--sr-card)] text-[var(--sr-text)] shadow-sm' : 'text-[var(--sr-muted)]'}`}>{label}</button>
                                ))}
                            </div>

                            <form onSubmit={handlePayDue} className="mt-5">
                                {paymentMethod === 'paycorp' ? (
                                    <div className="space-y-3 mb-4">
                                        <div className="rounded-[22px] p-5 bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)] flex items-center gap-3">
                                            <span className="bg-white p-1.5 rounded-full shrink-0"><img src="/sampath-logo.png" alt="Sampath" className="w-7 h-7 object-contain" onError={(e) => { e.target.style.display = 'none'; }} /></span>
                                            <span>
                                                <span className="block text-[16px] font-extrabold">Sampath Bank</span>
                                                <span className="block text-[12px] font-bold opacity-80">Visa · Mastercard · Amex</span>
                                            </span>
                                        </div>
                                        <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-[var(--sr-card-2)] cursor-pointer">
                                            <input type="checkbox" className="mt-0.5 w-4 h-4 accent-[#F26B25] cursor-pointer" checked={agreedToTerms} onChange={(e) => setAgreedToTerms(e.target.checked)} />
                                            <span className="text-[12.5px] text-[var(--sr-muted)] leading-snug">
                                                I agree to the <a href="/terms" target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-[var(--sr-orange)] font-bold hover:underline">Terms and Conditions</a>. Online payments are non-refundable.
                                            </span>
                                        </label>
                                    </div>
                                ) : (
                                    <>
                                        <input type="file" id="slip-upload-due" className="hidden" multiple accept="image/*,application/pdf" onChange={handleFileChange} />
                                        <input type="file" id="slip-upload-due-camera" className="hidden" accept="image/*" capture="environment" onChange={handleFileChange} />
                                        <div role="button" tabIndex={0} onClick={openSlipInstructions} onKeyDown={(e) => e.key === 'Enter' && openSlipInstructions()} className="rounded-[22px] border-2 border-dashed border-[var(--sr-line)] hover:border-[var(--sr-orange)] p-5 text-center cursor-pointer mb-3 relative transition-colors">
                                            <span className="absolute top-3 right-3 w-7 h-7 rounded-full bg-[var(--sr-navy-soft)] text-[var(--sr-navy-ink)] flex items-center justify-center"><Info size={14} /></span>
                                            <div className="flex justify-center gap-3 text-[var(--sr-orange)] mb-2"><UploadCloud size={28} /><Camera size={28} /></div>
                                            <div className="text-[14px] font-extrabold">{slipFiles.length > 0 ? `${slipFiles.length} file(s) selected` : 'Upload your slip'}</div>
                                            <div className="text-[12px] text-[var(--sr-muted)] mt-1 mb-3">Gallery, files or camera · up to 4 · PNG, JPG, PDF</div>
                                            <div className="flex justify-center gap-2" onClick={(e) => e.stopPropagation()}>
                                                <button type="button" onClick={() => document.getElementById('slip-upload-due')?.click()} className="h-9 px-3 rounded-xl bg-[var(--sr-card-2)] text-[12.5px] font-bold flex items-center gap-1.5 cursor-pointer"><UploadCloud size={14} /> Gallery / files</button>
                                                <button type="button" onClick={() => document.getElementById('slip-upload-due-camera')?.click()} className="h-9 px-3 rounded-xl bg-[var(--sr-card-2)] text-[12.5px] font-bold flex items-center gap-1.5 cursor-pointer"><Camera size={14} /> Camera</button>
                                            </div>
                                        </div>
                                        {slipFiles.length > 0 && (
                                            <div className="mb-3 p-3 rounded-2xl bg-[var(--sr-card-2)] space-y-1.5">
                                                {slipFiles.map((file, i) => (
                                                    <div key={i} className="flex justify-between items-center text-[12.5px]">
                                                        <span className="flex items-center gap-2 truncate pr-3"><Paperclip size={13} className="shrink-0 text-[var(--sr-muted)]" /><span className="truncate">{file.name}</span></span>
                                                        <span className="flex items-center gap-3 shrink-0 text-[var(--sr-muted)]">{(file.size / 1024 / 1024).toFixed(1)}MB
                                                            <button type="button" onClick={() => removeFile(i)} className="text-[var(--sr-danger)] cursor-pointer" aria-label="Remove"><X size={14} /></button>
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </>
                                )}

                                <label className="block mb-5">
                                    <span className="block text-[12px] font-extrabold text-[var(--sr-muted)] mb-1.5">Note (optional)</span>
                                    <textarea value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Anything we should know?" rows="2" className="sr-input !py-3 resize-none" />
                                </label>

                                <button type="submit" disabled={isSubmitting || (paymentMethod === 'slip' && slipFiles.length === 0) || (paymentMethod === 'paycorp' && !agreedToTerms)} className={`w-full h-13 min-h-[52px] rounded-2xl text-[15px] font-extrabold flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer ${paymentMethod === 'paycorp' ? 'bg-[#1DBDB3] text-[#0B1226]' : 'bg-[var(--sr-orange)] text-white'}`}>
                                    {isSubmitting ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />}
                                    {paymentMethod === 'paycorp' ? 'Pay with card' : 'Submit slip'}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* PAYCORP IFRAME */}
            {paycorpIframeUrl && createPortal(
                <div className="fixed inset-0 z-[999999] flex flex-col items-center justify-center bg-black/80 backdrop-blur-md p-2 md:p-8">
                    <div className="bg-white rounded-2xl w-full max-w-4xl h-[90vh] md:h-full relative overflow-hidden flex flex-col shadow-2xl">
                        <div className="bg-[#0B1226] text-white p-3 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-2"><Wallet size={18} className="text-[#1DBDB3]" /><h3 className="m-0 font-bold text-sm md:text-base">Sampath Bank secure payment</h3></div>
                            <button type="button" onClick={() => { setPaycorpIframeUrl(null); setIsSubmitting(false); activePayingModalRef.current = null; }} className="bg-[#F26B25] text-white p-1.5 rounded-lg cursor-pointer" title="Cancel payment"><X size={18} /></button>
                        </div>
                        <iframe src={paycorpIframeUrl} className="w-full flex-1 border-none bg-white" title="Sampath Payment Gateway" sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation" />
                    </div>
                </div>,
                document.body
            )}

            {/* SLIP INSTRUCTIONS */}
            {showSlipInstructions && createPortal(
                <div className="sr-portal dark-preserve fixed inset-0 z-[99999] flex items-center justify-center bg-black/70 p-4">
                    <div className="bg-[var(--sr-card)] text-[var(--sr-text)] p-5 md:p-7 rounded-[28px] max-w-2xl w-full shadow-2xl overflow-y-auto max-h-[90vh] sr-scroll">
                        <h3 className="m-0 text-[20px] md:text-[22px] font-extrabold mb-4">How to upload a good slip</h3>
                        <div className="space-y-4">
                            {[
                                { icon: Camera, title: 'Bank deposit / CDM slips', tips: ['Show all 4 corners of the slip.', 'Make sure the photo is clear, not blurry.', 'Reference number, date and time must be readable.'], ok: correctCdmImg, bad: wrongCdmImg },
                                { icon: MonitorPlay, title: 'Online transfers & e-receipts', tips: ['Reference number, date and time must be visible.', 'Upload the full screenshot — don’t crop details.'], ok: correctReceiptImg, bad: wrongReceiptImg },
                            ].map((b) => (
                                <div key={b.title} className="rounded-[22px] bg-[var(--sr-card-2)] p-4 md:p-5">
                                    <h4 className="m-0 mb-2 flex items-center gap-2 text-[15px] font-extrabold"><b.icon size={16} className="text-[var(--sr-orange)]" /> {b.title}</h4>
                                    <ul className="m-0 mb-3 pl-5 text-[13px] text-[var(--sr-muted)] space-y-1 leading-relaxed">{b.tips.map((t) => <li key={t}>{t}</li>)}</ul>
                                    <div className="flex gap-3">
                                        <div className="flex-1 rounded-2xl bg-[var(--sr-card)] p-2.5 text-center"><img src={b.ok} className="w-full h-24 md:h-28 object-contain rounded-lg mb-1.5" alt="Correct" /><span className="text-[11.5px] font-extrabold text-[var(--sr-teal-ink)] flex justify-center items-center gap-1"><CheckCircle size={12} /> Correct</span></div>
                                        <div className="flex-1 rounded-2xl bg-[var(--sr-card)] p-2.5 text-center"><img src={b.bad} className="w-full h-24 md:h-28 object-contain rounded-lg mb-1.5 opacity-60" alt="Wrong" /><span className="text-[11.5px] font-extrabold text-[var(--sr-danger)] flex justify-center items-center gap-1"><X size={12} /> Wrong</span></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                            <button type="button" onClick={() => setShowSlipInstructions(false)} className="h-11 px-5 rounded-2xl bg-[var(--sr-card-2)] text-[13.5px] font-bold cursor-pointer">Cancel</button>
                            <button type="button" onClick={() => { document.getElementById('slip-upload-due')?.click(); setShowSlipInstructions(false); }} className="h-11 px-5 rounded-2xl bg-[var(--sr-navy)] text-white dark:bg-white dark:text-[#0B1226] text-[13.5px] font-extrabold flex items-center gap-2 cursor-pointer"><UploadCloud size={16} /> Gallery / files</button>
                            <button type="button" onClick={() => { document.getElementById('slip-upload-due-camera')?.click(); setShowSlipInstructions(false); }} className="h-11 px-5 rounded-2xl bg-[var(--sr-orange)] text-white text-[13.5px] font-extrabold flex items-center gap-2 cursor-pointer"><Camera size={16} /> Take photo</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
