import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Truck, Package, CheckCircle, AlertTriangle, XCircle, Clock, Image as ImageIcon, Loader2, Copy, Globe, X, PackageCheck, BadgeCheck } from 'lucide-react';
import axios from "../../../api/axios";
import toast from 'react-hot-toast';
import { PageHead, Pill, Empty } from './sunrise/ui';

export default function DeliveryHub() {
    const [deliveries, setDeliveries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [trackingModalOpen, setTrackingModalOpen] = useState(false);
    const COURIER_URL = "https://www.fdedomestic.com/";

    useEffect(() => { fetchDeliveries(); }, []);

    const fetchDeliveries = async () => {
        try {
            const res = await axios.get('/student/deliveries');
            setDeliveries(res.data || []);
        } catch (error) {
            toast.error("Failed to load delivery details.");
        } finally {
            setLoading(false);
        }
    };

    const handleStatusConfirm = async (deliveryId, status) => {
        try {
            await axios.post('/student/deliveries/confirm', { deliveryId, status });
            toast.success(`Marked as ${status}`);
            fetchDeliveries();
        } catch (error) {
            toast.error("Failed to update status.");
        }
    };

    if (loading) return <div className="flex justify-center py-20"><Loader2 className="animate-spin text-[#F26B25]" size={40}/></div>;

    return (
        <div className="sr-page dark-preserve w-full pb-10">
            <PageHead eyebrow="Tute delivery" title="My deliveries" subtitle="Follow your tutes and books from our store to your door." />

            {deliveries.length === 0 ? (
                <div className="sr-card"><Empty icon={Package} title="No deliveries yet" text="After your payment is approved, your tute dispatch details will appear here." /></div>
            ) : (
                <div className="space-y-5">
                    {deliveries.map(delivery => (
                        <DeliveryCard key={delivery.id} delivery={delivery} onConfirm={handleStatusConfirm} onOpenTracking={() => setTrackingModalOpen(true)} />
                    ))}
                </div>
            )}

            {trackingModalOpen && createPortal(
                <div className="sr-portal dark-preserve fixed inset-0 z-[99999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-6">
                    <div className="bg-[var(--sr-card)] rounded-[28px] w-full max-w-5xl h-[90vh] sm:h-[85vh] flex flex-col shadow-2xl overflow-hidden">
                        <div className="p-4 sm:p-5 flex justify-between items-center shrink-0">
                            <div>
                                <h3 className="m-0 text-[var(--sr-text)] font-extrabold text-[18px] flex items-center gap-2"><Globe className="text-[var(--sr-orange)]" size={22}/> Courier tracking</h3>
                                <p className="m-0 text-[12.5px] text-[var(--sr-muted)] mt-0.5">Paste the tracking number you copied into the courier site.</p>
                            </div>
                            <button type="button" onClick={() => setTrackingModalOpen(false)} className="w-10 h-10 rounded-xl bg-[var(--sr-card-2)] text-[var(--sr-text)] flex items-center justify-center cursor-pointer" aria-label="Close"><X size={20}/></button>
                        </div>
                        <div className="flex-1 w-full bg-white relative">
                            <div className="absolute inset-0 flex items-center justify-center z-0 flex-col gap-3">
                                <Loader2 size={30} className="animate-spin text-[#F26B25]"/>
                                <span className="text-sm font-bold text-slate-500">Loading courier site…</span>
                            </div>
                            <iframe src={COURIER_URL} className="w-full h-full relative z-10 border-0" title="Courier Tracking" />
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}

// ---------------- Smart Tute Cover Image Component ----------------
function TuteCoverImage({ coverName, altText = "tute" }) {
    const [imgSrc, setImgSrc] = useState(null);
    const [errorStage, setErrorStage] = useState(0);

    const getBaseUrl = () => {
        const raw = axios.defaults.baseURL || '';
        return raw.replace(/\/api\/?$/, '');
    };

    useEffect(() => {
        if (!coverName || coverName === 'default-tute.png' || coverName === 'null' || coverName === 'undefined') {
            setImgSrc(null);
            return;
        }
        if (coverName.startsWith('http://') || coverName.startsWith('https://')) {
            setImgSrc(coverName);
            return;
        }

        const baseUrl = getBaseUrl();
        setImgSrc(`${baseUrl}/storage/documents/${coverName}`);
        setErrorStage(0);
    }, [coverName]);

    const handleError = () => {
        const baseUrl = getBaseUrl();
        if (errorStage === 0 && coverName) {
            setImgSrc(`${baseUrl}/storage/icons/${coverName}`);
            setErrorStage(1);
        } else if (errorStage === 1 && coverName) {
            setImgSrc(`${baseUrl}/storage/images/${coverName}`);
            setErrorStage(2);
        } else {
            setImgSrc(null);
        }
    };

    if (!imgSrc) {
        return (
            <div className="w-16 h-20 rounded-xl bg-[var(--sr-card)] flex flex-col items-center justify-center text-[var(--sr-muted)] shrink-0">
                <ImageIcon size={20} className="mb-1" />
                <span className="text-[9px] font-extrabold uppercase tracking-wider">Book</span>
            </div>
        );
    }

    return (
        <img
            src={imgSrc}
            onError={handleError}
            className="w-16 h-20 rounded-xl object-cover bg-[var(--sr-card)] shrink-0 transition-transform duration-200 hover:scale-105"
            alt={altText}
        />
    );
}

// ---------------- Delivery Card Component ----------------
function DeliveryCard({ delivery, onConfirm, onOpenTracking }) {
    const isHold = delivery.status === 'Hold';
    const isNotReceived = delivery.status === 'Not Received';
    const isDelivered = delivery.status === 'Received';
    const isOnTheWay = delivery.status === 'On the way' || isDelivered || isNotReceived;
    const isPacked = delivery.status === 'Packed' || isOnTheWay || isHold;

    const copyToClipboard = (text) => {
        if (!text) return;
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => toast.success(`Copied: ${text}`));
        } else {
            try {
                const textArea = document.createElement("textarea");
                textArea.value = text;
                textArea.style.position = "fixed";
                textArea.style.opacity = "0";
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                if (document.execCommand('copy')) toast.success(`Copied: ${text}`);
                document.body.removeChild(textArea);
            } catch (err) {
                toast.error("Copy failed");
            }
        }
    };

    const steps = [
        { label: 'Order confirmed', sub: 'Payment verified', done: true, icon: BadgeCheck },
        { label: 'Packed', sub: 'Ready for courier', done: isPacked && !isHold, icon: PackageCheck },
        { label: 'On the way', sub: 'With the courier', done: isOnTheWay && !isHold, icon: Truck },
        { label: 'Delivered', sub: 'You got it', done: isDelivered, icon: CheckCircle },
    ];
    const doneCount = steps.filter((s) => s.done).length;
    const statusTone = isDelivered ? 'teal' : isHold || isNotReceived ? 'danger' : 'orange';

    return (
        <section className="sr-card overflow-hidden">
            {isHold && (
                <div className="bg-[var(--sr-danger-soft)] text-[var(--sr-danger)] px-5 sm:px-6 py-4 flex items-start gap-3">
                    <AlertTriangle className="shrink-0 mt-0.5" size={20}/>
                    <div>
                        <h4 className="m-0 font-extrabold text-[14px]">Delivery on hold</h4>
                        <p className="m-0 text-[13px] mt-0.5">Reason: <b>{delivery.holdReason}</b></p>
                        {delivery.holdRemark && <p className="m-0 text-[12.5px] italic mt-1 opacity-90">"{delivery.holdRemark}"</p>}
                    </div>
                </div>
            )}
            {isNotReceived && (
                <div className="bg-[var(--sr-danger-soft)] text-[var(--sr-danger)] px-5 sm:px-6 py-4 flex items-center gap-3">
                    <XCircle className="shrink-0" size={20}/>
                    <p className="m-0 font-bold text-[13.5px]">You reported this as not received. Our team will contact you shortly.</p>
                </div>
            )}

            <div className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center gap-2 mb-5">
                    <span className="h-8 px-3 rounded-xl bg-[var(--sr-navy)] text-white dark:bg-white dark:text-[#0B1226] text-[13px] font-extrabold flex items-center">ORD-{delivery.id}</span>
                    <Pill tone={statusTone}>{delivery.status || 'Processing'}</Pill>
                    <span className="text-[12.5px] font-bold text-[var(--sr-muted)] flex items-center gap-1.5 ml-auto"><Clock size={14}/> {new Date(delivery.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>

                {/* Horizontal tracker */}
                <div className="relative mb-6">
                    <div className="absolute left-[22px] right-[22px] top-[22px] h-1.5 rounded-full bg-[var(--sr-card-2)]" />
                    <div className="absolute left-[22px] top-[22px] h-1.5 rounded-full bg-[var(--sr-orange)] transition-all duration-700" style={{ width: `calc((100% - 44px) * ${(Math.max(1, doneCount) - 1) / (steps.length - 1)})` }} />
                    <ol className="relative m-0 p-0 list-none grid grid-cols-4 gap-2">
                        {steps.map((s) => (
                            <li key={s.label} className="flex flex-col items-center text-center gap-2">
                                <span className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${s.done ? 'bg-[var(--sr-orange)] text-white' : 'bg-[var(--sr-card-2)] text-[var(--sr-muted)]'}`}><s.icon size={19}/></span>
                                <span className={`text-[12.5px] font-extrabold leading-tight ${s.done ? 'text-[var(--sr-text)]' : 'text-[var(--sr-muted)]'}`}>{s.label}</span>
                                <span className="hidden sm:block text-[11px] text-[var(--sr-muted)] -mt-1">{s.sub}</span>
                            </li>
                        ))}
                    </ol>
                </div>

                <div className="grid gap-5 lg:grid-cols-12">
                    <div className="lg:col-span-7 space-y-4">
                        {delivery.packRemark && (
                            <div className="rounded-2xl bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)] p-4 flex items-start gap-3">
                                <AlertTriangle className="shrink-0 mt-0.5" size={18}/>
                                <div><h4 className="m-0 font-extrabold text-[12.5px] uppercase tracking-wider">Packer's note</h4><p className="m-0 mt-1 text-[13.5px] italic">"{delivery.packRemark}"</p></div>
                            </div>
                        )}

                        <div>
                            <h4 className="m-0 mb-3 text-[13px] font-extrabold text-[var(--sr-muted)]">In this parcel</h4>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {delivery.items?.map((item, idx) => {
                                    const covers = item.tuteCovers?.length > 0 ? item.tuteCovers : (item.tuteImage || item.tuteCover ? [item.tuteImage || item.tuteCover] : []);
                                    return (
                                        <div key={idx} className="flex items-center gap-3 rounded-2xl bg-[var(--sr-card-2)] p-3">
                                            <div className="flex gap-1.5 overflow-x-auto sr-scroll shrink-0 max-w-[140px]">
                                                {covers.length > 0 ? covers.map((c, i) => <TuteCoverImage key={i} coverName={c} altText={item.tuteName || "tute"} />) : <TuteCoverImage coverName={null} />}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="m-0 text-[14px] font-bold text-[var(--sr-text)] line-clamp-2">{item.tuteName}</p>
                                                <Pill tone="teal" className="mt-1.5">Qty {item.quantity}</Pill>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-5 space-y-3">
                        {delivery.trackingNumber && (
                            <div className="dark-preserve rounded-[22px] p-5 text-white" style={{ background: 'linear-gradient(135deg,#0B1226,#1A2547)' }}>
                                <h4 className="m-0 text-[12px] font-extrabold uppercase tracking-[0.1em] text-white/70 flex items-center gap-2"><Truck size={15}/> Tracking number</h4>
                                <div className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-white/10 px-4 py-3">
                                    <span className="font-extrabold text-[18px] tracking-[0.08em] break-all">{delivery.trackingNumber}</span>
                                    <button type="button" onClick={() => copyToClipboard(delivery.trackingNumber)} className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 text-[12.5px] font-bold flex items-center gap-1.5 cursor-pointer shrink-0" title="Copy"><Copy size={14}/> Copy</button>
                                </div>
                                <button type="button" onClick={onOpenTracking} className="mt-3 w-full h-11 rounded-2xl bg-[#F26B25] text-white font-extrabold text-[14px] flex items-center justify-center gap-2 cursor-pointer hover:brightness-110"><Globe size={17}/> Track package</button>
                                <p className="m-0 mt-2.5 text-[12px] text-white/65">Copy the number, tap Track package, then paste it on the courier site.</p>
                            </div>
                        )}

                        {delivery.status === 'On the way' && (
                            <div className="rounded-[22px] bg-[var(--sr-teal-soft)] p-4">
                                <p className="m-0 text-[14px] text-center text-[var(--sr-teal-ink)] font-extrabold mb-3">Did you receive the package?</p>
                                <div className="grid grid-cols-2 gap-2">
                                    <button type="button" onClick={() => onConfirm(delivery.id, 'Received')} className="h-11 rounded-2xl bg-[#1DBDB3] text-[#0B1226] text-[13.5px] font-extrabold flex justify-center items-center gap-1.5 cursor-pointer"><CheckCircle size={16}/> Yes, got it</button>
                                    <button type="button" onClick={() => onConfirm(delivery.id, 'Not Received')} className="h-11 rounded-2xl bg-[var(--sr-card)] text-[var(--sr-text)] text-[13.5px] font-bold cursor-pointer">Not yet</button>
                                </div>
                            </div>
                        )}

                        {isDelivered && (
                            <div className="rounded-[22px] bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)] p-4 flex items-center justify-center gap-2 font-extrabold text-[14px]"><CheckCircle size={18}/> Delivered successfully</div>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}
