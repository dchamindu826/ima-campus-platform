import React, { useState } from 'react';
import axios from '../../../api/axios';
import { User, Lock, Save, Loader2, Camera, MapPin, Phone, IdCard } from 'lucide-react';
import { PageHead, Card, CardTitle } from './sunrise/ui';
import toast from 'react-hot-toast';
import { resolveAvatarUrl } from '../../../utils/avatarUtils';

function Field({ label, children }) {
    return (
        <label className="block">
            <span className="block text-[12.5px] font-extrabold text-[var(--sr-muted)] mb-1.5">{label}</span>
            {children}
        </label>
    );
}

export default function ProfileSettings() {
    const user = JSON.parse(localStorage.getItem('user') || '{}') || {};
    const [loading, setLoading] = useState(false);
    const [passLoading, setPassLoading] = useState(false);

    const districts = ["Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo", "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara", "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", "Mannar", "Matale", "Matara", "Monaragala", "Mullaitivu", "Nuwara Eliya", "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya"];

    // User Details Form State
    const [details, setDetails] = useState({
        addressHouseNo: user.addressHouseNo || '',
        addressStreet: user.addressStreet || '',
        city: user.city || '',
        district: user.district || ''
    });

    const [passwords, setPasswords] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    
    const [dpFile, setDpFile] = useState(null);

    // ==========================================
    // 🔥 DEBUGGING & DYNAMIC URL LOGIC START 🔥
    // ==========================================

    // මෙතනින් Localhost ද Live ද කියලා Auto අඳුරගන්නවා
    const BACKEND_URL = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:5000' 
    : 'https://sm48pro.lk/api'; // 🔥 මෙන්න මෙතනට /api කෑල්ල දැම්මා!
    
    

    // Image URL එක හදනවා
    const generatedImageUrl = resolveAvatarUrl(user.image, user.phone || user.whatsapp, axios.defaults?.baseURL);

    const [previewUrl, setPreviewUrl] = useState(generatedImageUrl);

    // ==========================================
    // 🔥 DEBUGGING & DYNAMIC URL LOGIC END 🔥
    // ==========================================

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setDpFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleDetailsChange = (e) => {
        setDetails({ ...details, [e.target.name]: e.target.value });
    };

    // 🔥 Update Profile Picture & Address Details 🔥
    const handleSaveDetails = async (e) => {
        e.preventDefault();
        
        setLoading(true);
        try {
            const formData = new FormData();
            if (dpFile) formData.append('image', dpFile);
            formData.append('addressHouseNo', details.addressHouseNo);
            formData.append('addressStreet', details.addressStreet);
            formData.append('city', details.city);
            formData.append('district', details.district);

            const res = await axios.post('/student/profile/update', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            // Update LocalStorage carefully
            const updatedUser = { ...user, ...details };
            // 🔥 FIX: Capture new image name from backend
            if (res.data.image) updatedUser.image = res.data.image; 
            
            localStorage.setItem('user', JSON.stringify(updatedUser));
            window.dispatchEvent(new Event('user-updated'));
            toast.success("Profile updated successfully!");
            
            // Reload window to update the sidebar image instantly
            setTimeout(() => window.location.reload(), 1000);
            
        } catch (error) {
            toast.error(error.response?.data?.message || "Failed to update profile.");
        } finally {
            setLoading(false);
        }
    };

    // 🔥 Update Password 🔥
    const handleSavePassword = async (e) => {
        e.preventDefault();
        if (passwords.newPassword !== passwords.confirmPassword) {
            return toast.error("New passwords do not match!");
        }

        setPassLoading(true);
        try {
            await axios.post('/student/profile/password', {
                currentPassword: passwords.currentPassword,
                newPassword: passwords.newPassword
            });

            toast.success("Password changed successfully!");
            setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error) {
            toast.error(error.response?.data?.error || "Failed to change password.");
        } finally {
            setPassLoading(false);
        }
    };

    const fullName = `${user.fName || user.firstName || ''} ${user.lName || user.lastName || ''}`.trim() || 'Student';
    const ro = 'sr-input !bg-[var(--sr-card-2)] !border-transparent cursor-not-allowed opacity-90';

    return (
        <div className="sr-page dark-preserve w-full pb-10">
            <PageHead eyebrow="Account" title="My profile" subtitle="Update your photo and delivery address, or change your password." />

            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* Identity card */}
                <section className="dark-preserve xl:col-span-4 rounded-[32px] p-6 sm:p-7 text-white flex flex-col items-center text-center"
                    style={{ background: 'radial-gradient(420px 240px at 100% 0%, rgba(242,107,37,.5), transparent 60%), radial-gradient(320px 220px at 0% 100%, rgba(29,189,179,.35), transparent 60%), linear-gradient(160deg,#0B1226,#1A2547)' }}>
                    <label className="relative cursor-pointer group" title="Change photo">
                        <img
                            src={previewUrl || resolveAvatarUrl(null, user.phone || user.whatsapp, axios.defaults?.baseURL)}
                            onError={(e) => { e.target.onerror = null; e.target.src = resolveAvatarUrl(null, user.phone || user.whatsapp, axios.defaults?.baseURL); }}
                            alt="Profile"
                            className="w-32 h-32 rounded-[32px] object-cover ring-4 ring-white/15"
                        />
                        <span className="absolute -bottom-2 -right-2 w-11 h-11 rounded-2xl bg-[#F26B25] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform"><Camera size={19} /></span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                    </label>
                    <h2 className="m-0 mt-5 text-[24px] font-extrabold tracking-[-0.02em]">{fullName}</h2>
                    <p className="m-0 mt-1 text-[13px] text-white/70 font-semibold">{[details.city, details.district].filter(Boolean).join(', ') || 'SM48 student'}</p>
                    {dpFile && <p className="m-0 mt-3 text-[12.5px] font-bold text-[#FFAA7A]">New photo selected — press Save changes.</p>}
                    <div className="w-full mt-6 grid gap-2 text-left">
                        <div className="rounded-2xl bg-white/10 px-4 py-3 flex items-center gap-3"><Phone size={16} className="text-[#6FE3D9]" /><span className="text-[13.5px] font-bold">{user.phone || '—'}</span></div>
                        <div className="rounded-2xl bg-white/10 px-4 py-3 flex items-center gap-3"><IdCard size={16} className="text-[#6FE3D9]" /><span className="text-[13.5px] font-bold">{user.nic || 'NIC not added'}</span></div>
                    </div>
                </section>

                <div className="xl:col-span-8 space-y-5">
                    <Card>
                        <form onSubmit={handleSaveDetails}>
                            <CardTitle icon={User} title="Personal details" tone="orange" />
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Field label="First name"><input type="text" value={user.fName || user.firstName || ''} disabled className={ro} /></Field>
                                <Field label="Last name"><input type="text" value={user.lName || user.lastName || ''} disabled className={ro} /></Field>
                                <Field label="Phone"><input type="text" value={user.phone || ''} disabled className={ro} /></Field>
                                <Field label="NIC"><input type="text" value={user.nic || ''} disabled className={ro} /></Field>
                            </div>
                            <p className="m-0 mt-2 text-[12px] text-[var(--sr-muted)]">Need to change your name, phone or NIC? Contact the class coordinator.</p>

                            <div className="mt-6 mb-4 flex items-center gap-2.5 text-[15px] font-extrabold text-[var(--sr-text)]">
                                <span className="w-9 h-9 rounded-xl bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)] flex items-center justify-center"><MapPin size={17} /></span>
                                Delivery address
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <Field label="House no."><input type="text" name="addressHouseNo" value={details.addressHouseNo} onChange={handleDetailsChange} placeholder="e.g. 123/A" className="sr-input" /></Field>
                                <Field label="Street"><input type="text" name="addressStreet" value={details.addressStreet} onChange={handleDetailsChange} placeholder="Main Street" className="sr-input" /></Field>
                                <Field label="City"><input type="text" name="city" value={details.city} onChange={handleDetailsChange} placeholder="Your city" className="sr-input" /></Field>
                                <Field label="District">
                                    <select name="district" value={details.district} onChange={handleDetailsChange} className="sr-input cursor-pointer">
                                        <option value="">Select district</option>
                                        {districts.map((d) => <option key={d} value={d}>{d}</option>)}
                                    </select>
                                </Field>
                            </div>
                            <div className="mt-6 flex justify-end">
                                <button type="submit" disabled={loading} className="h-12 px-6 rounded-2xl bg-[var(--sr-orange)] text-white text-[14.5px] font-extrabold flex items-center gap-2 shadow-[0_12px_26px_-12px_rgba(242,107,37,0.85)] disabled:opacity-60 cursor-pointer">
                                    {loading ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} Save changes
                                </button>
                            </div>
                        </form>
                    </Card>

                    <Card>
                        <form onSubmit={handleSavePassword}>
                            <CardTitle icon={Lock} title="Change password" tone="navy" />
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <Field label="Current password"><input type="password" required value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} className="sr-input" autoComplete="current-password" /></Field>
                                <Field label="New password"><input type="password" required value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} className="sr-input" autoComplete="new-password" /></Field>
                                <Field label="Confirm new password"><input type="password" required value={passwords.confirmPassword} onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })} className="sr-input" autoComplete="new-password" /></Field>
                            </div>
                            <div className="mt-5 flex justify-end">
                                <button type="submit" disabled={passLoading} className="h-12 px-6 rounded-2xl bg-[var(--sr-navy)] text-white dark:bg-white dark:text-[#0B1226] text-[14.5px] font-extrabold flex items-center gap-2 disabled:opacity-60 cursor-pointer">
                                    {passLoading ? <Loader2 size={18} className="animate-spin" /> : <Lock size={18} />} Update password
                                </button>
                            </div>
                        </form>
                    </Card>
                </div>
            </div>
        </div>
    );
}
