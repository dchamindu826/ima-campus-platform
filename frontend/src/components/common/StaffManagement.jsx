import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Users, Edit3, Trash2, Shield, UserPlus, X, Loader2, Search,
  Briefcase, Layers, Ghost, RefreshCw, Phone, Copy, Check,
  Truck, Wallet, Award, GraduationCap, FileCheck, CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';

// Strict Allowed Roles & Departments per system requirements
export const ALLOWED_ROLES = [
  'System Admin',
  'Director',
  'Manager',
  'Ass Manager',
  'Staff',
  'Coordinator',
  'Lecturer',
  'Paper Guider',
  'Guider'
];

export const ALLOWED_DEPTS = [
  'Class Coordination',
  'Finance',
  'Delivery'
];

// Helper to normalize legacy role names to one of the 9 allowed roles
export const normalizeRole = (r) => {
  if (!r) return 'Staff';
  const s = String(r).trim();
  const up = s.toUpperCase().replace(/[\s_-]+/g, '_');
  if (up === 'SYSTEM_ADMIN' || up === 'SUPER_ADMIN') return 'System Admin';
  if (up === 'DIRECTOR') return 'Director';
  if (up === 'MANAGER') return 'Manager';
  if (up === 'ASS_MANAGER' || up === 'ASSISTANT_MANAGER') return 'Ass Manager';
  if (up === 'COORDINATOR') return 'Coordinator';
  if (up === 'LECTURER' || up === 'LECTURE') return 'Lecturer';
  if (up === 'PAPER_GUIDER') return 'Paper Guider';
  if (up === 'GUIDER') return 'Guider';
  if (up === 'STAFF') return 'Staff';
  return s;
};

// Helper to normalize legacy department names
export const normalizeDept = (d) => {
  if (!d) return '';
  const s = String(d).trim();
  const up = s.toUpperCase().replace(/[\s_-]+/g, ' ');
  if (up === 'CLASS COORDINATION' || up === 'COORDINATION') return 'Class Coordination';
  if (up === 'FINANCE') return 'Finance';
  if (up === 'DELIVERY') return 'Delivery';
  return s;
};

export default function StaffManagement({ loggedInUser }) {
  const [searchParams] = useSearchParams();
  const urlDept = searchParams.get('dept');

  const [staffList, setStaffList] = useState([]);
  const [businesses, setBusinesses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [editId, setEditId] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState(
    urlDept && ALLOWED_DEPTS.includes(urlDept) ? urlDept : 'All'
  );
  const [roleFilter, setRoleFilter] = useState('All');
  const [bizFilter, setBizFilter] = useState('All');
  const [copiedId, setCopiedId] = useState(null);

  const userRole = loggedInUser?.role || '';
  const isTopRole = (r) => {
    if (!r) return false;
    const norm = String(r).toUpperCase().replace(/[\s_-]+/g, '_');
    return norm === 'SYSTEM_ADMIN' || norm === 'DIRECTOR';
  };
  const isAdmin = isTopRole(userRole);
  const isManager = userRole === 'Manager' || userRole === 'Ass Manager';
  const canManageStaff = isAdmin || isManager;

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    phone: '',
    nic: '',
    password: '',
    role: 'Coordinator',
    department: 'Class Coordination',
    businessType: ''
  });

  const fetchStaff = async (quiet = false) => {
    if (quiet) setRefreshing(true);
    else setLoading(true);
    try {
      const res = await api.get('/admin/staff');
      const list = Array.isArray(res.data) ? res.data : [];
      setStaffList(list);
    } catch {
      toast.error('Failed to load staff list');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const fetchBusinesses = async () => {
    try {
      const res = await api.get('/admin/staff/businesses');
      const list = Array.isArray(res.data) ? res.data : [];
      setBusinesses(list);
    } catch {
      console.error('Error fetching businesses');
    }
  };

  useEffect(() => {
    fetchStaff();
    fetchBusinesses();
  }, []);

  const handleGhostLogin = async (staffMember) => {
    if (!window.confirm(`Switch session and log in as ${staffMember.firstName} ${staffMember.lastName}?`)) return;
    try {
      const toastId = toast.loading('Switching to Ghost Mode...');
      const res = await api.post(`/auth/ghost-login/${staffMember.id}`);

      if (res.data.token && res.data.user) {
        localStorage.setItem('admin_token', localStorage.getItem('token') || '');
        localStorage.setItem('admin_user', localStorage.getItem('user') || '');

        const { password: _p, ...safeUser } = res.data.user;
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('user', JSON.stringify(safeUser));

        toast.success(`Switched to ${staffMember.firstName}!`, { id: toastId });
        window.location.href = '/login';
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Ghost login failed.');
    }
  };

  const handleCopyPhone = (phone, id) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setCopiedId(id);
    toast.success(`Copied: ${phone}`, { duration: 1500 });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleBusinessToggle = (bizName) => {
    const safeBiz = bizName.trim();
    let current = formData.businessType
      ? String(formData.businessType).split(',').map((b) => b.trim()).filter(Boolean)
      : [];
    if (current.includes(safeBiz)) {
      current = current.filter((b) => b !== safeBiz);
    } else {
      if (current.length >= 10) {
        toast.error('Maximum 10 businesses can be allocated.');
        return;
      }
      current.push(safeBiz);
    }
    setFormData({ ...formData, businessType: current.join(', ') });
  };

  const resetForm = () => {
    setEditMode(false);
    setEditId(null);
    setFormData({
      firstName: '',
      lastName: '',
      phone: '',
      nic: '',
      password: '',
      role: 'Coordinator',
      department: 'Class Coordination',
      businessType: ''
    });
  };

  const openAddModal = () => {
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (staff) => {
    setEditMode(true);
    setEditId(staff.id);
    setFormData({
      firstName: staff.firstName || '',
      lastName: staff.lastName || '',
      phone: staff.phone || '',
      nic: staff.nic || '',
      password: '',
      role: normalizeRole(staff.role) || 'Staff',
      department: normalizeDept(staff.department) || 'Class Coordination',
      businessType: staff.businessType || ''
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        phone: formData.phone.trim(),
        nic: formData.nic.trim(),
        role: formData.role,
        department: formData.department,
        businessType: formData.businessType.trim(),
      };
      if (formData.password && formData.password.trim()) {
        payload.password = formData.password.trim();
      }

      if (editMode) {
        await api.put(`/admin/staff/${editId}`, payload);
        toast.success('Staff profile updated successfully!');
      } else {
        if (!payload.password) {
          toast.error('Password is required for new staff');
          setSaving(false);
          return;
        }
        await api.post('/admin/staff', payload);
        toast.success('New staff member added successfully!');
      }
      setShowModal(false);
      fetchStaff(true);
    } catch (error) {
      toast.error(error.response?.data?.error || 'Action failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to permanently remove ${name}?`)) return;
    try {
      await api.delete(`/admin/staff/${id}`);
      toast.success('Staff member removed!');
      fetchStaff(true);
    } catch {
      toast.error('Failed to remove staff member.');
    }
  };

  // Filtered staff list
  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      const fullName = `${s.firstName || ''} ${s.lastName || ''}`.toLowerCase();
      const phone = (s.phone || '').toLowerCase();
      const nic = (s.nic || '').toLowerCase();
      const query = searchQuery.trim().toLowerCase();

      if (query && !fullName.includes(query) && !phone.includes(query) && !nic.includes(query)) {
        return false;
      }

      const normalizedStaffDept = normalizeDept(s.department);
      if (deptFilter !== 'All') {
        if (normalizedStaffDept !== deptFilter) return false;
      }

      const normalizedStaffRole = normalizeRole(s.role);
      if (roleFilter !== 'All') {
        if (normalizedStaffRole !== roleFilter) return false;
      }

      if (bizFilter !== 'All') {
        const staffBizs = (s.businessType || '').split(',').map((b) => b.trim().toLowerCase());
        if (!staffBizs.includes(bizFilter.toLowerCase())) return false;
      }

      return true;
    });
  }, [staffList, searchQuery, deptFilter, roleFilter, bizFilter]);

  // High-level KPI Stats
  const stats = useMemo(() => {
    const total = staffList.length;
    const classCoordCount = staffList.filter((s) => normalizeDept(s.department) === 'Class Coordination').length;
    const financeCount = staffList.filter((s) => normalizeDept(s.department) === 'Finance').length;
    const deliveryCount = staffList.filter((s) => normalizeDept(s.department) === 'Delivery').length;
    return {
      total,
      classCoordCount,
      financeCount,
      deliveryCount,
    };
  }, [staffList]);

  // Role Badges config (vibrant, high contrast)
  const getRoleBadgeStyle = (roleName) => {
    const r = normalizeRole(roleName);
    switch (r) {
      case 'System Admin':
        return 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30';
      case 'Director':
        return 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30';
      case 'Manager':
        return 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30';
      case 'Ass Manager':
        return 'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/30';
      case 'Coordinator':
        return 'bg-[#FFF0E6] text-[#D9521A] border-[#FDBA74] dark:bg-orange-500/20 dark:text-orange-300 dark:border-orange-500/30';
      case 'Lecturer':
        return 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30';
      case 'Paper Guider':
        return 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30';
      case 'Guider':
        return 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300 dark:bg-fuchsia-500/20 dark:text-fuchsia-300 dark:border-fuchsia-500/30';
      case 'Staff':
      default:
        return 'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-700/40 dark:text-slate-300 dark:border-slate-600';
    }
  };

  // Department Badges config
  const getDeptBadge = (deptName) => {
    const d = normalizeDept(deptName);
    switch (d) {
      case 'Class Coordination':
        return {
          icon: <Layers size={13} className="text-blue-500 shrink-0" />,
          style: 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/30',
          label: 'Class Coordination'
        };
      case 'Finance':
        return {
          icon: <Wallet size={13} className="text-emerald-500 shrink-0" />,
          style: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/30',
          label: 'Finance'
        };
      case 'Delivery':
        return {
          icon: <Truck size={13} className="text-amber-500 shrink-0" />,
          style: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/30',
          label: 'Delivery'
        };
      default:
        return {
          icon: <Briefcase size={13} className="text-slate-400 shrink-0" />,
          style: 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
          label: d || 'General'
        };
    }
  };

  const getRoleIcon = (roleName) => {
    const r = normalizeRole(roleName);
    switch (r) {
      case 'System Admin':
      case 'Director':
        return <Shield size={12} className="shrink-0" />;
      case 'Manager':
      case 'Ass Manager':
        return <Award size={12} className="shrink-0" />;
      case 'Lecturer':
        return <GraduationCap size={12} className="shrink-0" />;
      case 'Paper Guider':
      case 'Guider':
        return <FileCheck size={12} className="shrink-0" />;
      default:
        return null;
    }
  };

  const hasActiveFilters = deptFilter !== 'All' || roleFilter !== 'All' || bizFilter !== 'All' || searchQuery.trim() !== '';

  return (
    <div
      className="w-full pb-16"
      style={{
        color: 'var(--text)',
        fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
      }}
    >
      {/* Bento Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <div className="text-[12px] font-extrabold tracking-[0.14em] uppercase text-[var(--orangeText)] flex items-center gap-1.5">
            <Users size={14} className="text-[var(--orange)]" /> Organization & Teams
          </div>
          <h1
            className="m-0 mt-1 text-[30px] font-extrabold tracking-[-0.02em] leading-tight"
            style={{ color: 'var(--text)' }}
          >
            Staff Management
          </h1>
          <p
            className="m-0 mt-1.5 text-[13.5px]"
            style={{ color: 'var(--muted)' }}
          >
            Manage directory, roles, and business allocations across Class Coordination, Finance, and Delivery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canManageStaff && (
            <button
              type="button"
              onClick={openAddModal}
              className="h-11 px-5 rounded-2xl bg-gradient-to-r from-[#F26B25] to-[#E35D18] hover:from-[#E35D18] hover:to-[#D9521A] text-white text-[13.5px] font-extrabold flex items-center gap-2 shadow-md shadow-orange-500/25 transition-all duration-200 active:scale-95 cursor-pointer"
            >
              <UserPlus size={16} /> Add Staff
            </button>
          )}
          <button
            type="button"
            onClick={() => fetchStaff(true)}
            className="w-11 h-11 rounded-2xl bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] flex items-center justify-center hover:border-[#F26B25]/50 transition cursor-pointer"
            style={{ color: 'var(--text)' }}
            title="Refresh Directory"
          >
            <RefreshCw size={16} className={refreshing ? 'animate-spin text-[var(--orange)]' : ''} />
          </button>
        </div>
      </div>

      {/* Bento Stat KPI Tiles Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {/* Total Members */}
        <div
          onClick={() => setDeptFilter('All')}
          className={`p-5 rounded-[24px] bg-[var(--card)] border transition-all duration-200 cursor-pointer shadow-[var(--tile-shadow)] ${
            deptFilter === 'All' ? 'border-[#F26B25] ring-2 ring-[#F26B25]/20' : 'border-[var(--line)] hover:border-[#F26B25]/40'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11.5px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              Total Staff
            </span>
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-[#F26B25] flex items-center justify-center">
              <Users size={18} />
            </div>
          </div>
          <div className="text-[28px] font-black tracking-tight leading-none" style={{ color: 'var(--text)' }}>
            {stats.total}
          </div>
          <div className="text-[12px] font-medium mt-1.5" style={{ color: 'var(--muted)' }}>
            Across 3 departments
          </div>
        </div>

        {/* Class Coordination */}
        <div
          onClick={() => setDeptFilter('Class Coordination')}
          className={`p-5 rounded-[24px] bg-[var(--card)] border transition-all duration-200 cursor-pointer shadow-[var(--tile-shadow)] ${
            deptFilter === 'Class Coordination' ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-[var(--line)] hover:border-blue-500/40'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11.5px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              Class Coordination
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Layers size={18} />
            </div>
          </div>
          <div className="text-[28px] font-black tracking-tight leading-none" style={{ color: 'var(--text)' }}>
            {stats.classCoordCount}
          </div>
          <div className="text-[12px] font-medium mt-1.5" style={{ color: 'var(--muted)' }}>
            Coordinators & Guiders
          </div>
        </div>

        {/* Finance */}
        <div
          onClick={() => setDeptFilter('Finance')}
          className={`p-5 rounded-[24px] bg-[var(--card)] border transition-all duration-200 cursor-pointer shadow-[var(--tile-shadow)] ${
            deptFilter === 'Finance' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-[var(--line)] hover:border-emerald-500/40'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11.5px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              Finance
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Wallet size={18} />
            </div>
          </div>
          <div className="text-[28px] font-black tracking-tight leading-none" style={{ color: 'var(--text)' }}>
            {stats.financeCount}
          </div>
          <div className="text-[12px] font-medium mt-1.5" style={{ color: 'var(--muted)' }}>
            Payments & Accounts
          </div>
        </div>

        {/* Delivery */}
        <div
          onClick={() => setDeptFilter('Delivery')}
          className={`p-5 rounded-[24px] bg-[var(--card)] border transition-all duration-200 cursor-pointer shadow-[var(--tile-shadow)] ${
            deptFilter === 'Delivery' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-[var(--line)] hover:border-amber-500/40'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11.5px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
              Delivery
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Truck size={18} />
            </div>
          </div>
          <div className="text-[28px] font-black tracking-tight leading-none" style={{ color: 'var(--text)' }}>
            {stats.deliveryCount}
          </div>
          <div className="text-[12px] font-medium mt-1.5" style={{ color: 'var(--muted)' }}>
            Tute & Material Logistics
          </div>
        </div>
      </div>

      {/* Bento Filters & Controls Bar */}
      <div className="p-3.5 mb-7 rounded-[24px] bg-[var(--card)] border border-[var(--line)] shadow-[var(--tile-shadow)] flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        {/* Department Pills / Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 custom-scrollbar">
          <button
            type="button"
            onClick={() => setDeptFilter('All')}
            className={`h-9 px-3.5 rounded-xl text-[12.5px] font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              deptFilter === 'All'
                ? 'bg-[#F26B25] text-white shadow-sm shadow-orange-500/25'
                : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--line)]/40'
            }`}
          >
            All Staff ({stats.total})
          </button>
          {ALLOWED_DEPTS.map((dept) => {
            const count = staffList.filter((s) => normalizeDept(s.department) === dept).length;
            const active = deptFilter === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setDeptFilter(dept)}
                className={`h-9 px-3.5 rounded-xl text-[12.5px] font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-[#F26B25] text-white shadow-sm shadow-orange-500/25'
                    : 'text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--line)]/40'
                }`}
              >
                {dept} ({count})
              </button>
            );
          })}
        </div>

        {/* Search & Dropdown Filters */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          {/* Search Box */}
          <div className="relative flex-1 sm:w-56">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--muted)' }} />
            <input
              type="text"
              placeholder="Search by name, phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13px] font-semibold outline-none focus:border-[#F26B25] transition"
              style={{ color: 'var(--text)' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 hover:text-[var(--text)]"
                style={{ color: 'var(--muted)' }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Role Filter (Strict 9 Allowed Roles) */}
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[12.5px] font-extrabold outline-none focus:border-[#F26B25] transition cursor-pointer"
            style={{ color: 'var(--text)' }}
          >
            <option value="All">All Roles</option>
            {ALLOWED_ROLES.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>

          {/* Business Filter */}
          <select
            value={bizFilter}
            onChange={(e) => setBizFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[12.5px] font-extrabold outline-none focus:border-[#F26B25] transition cursor-pointer"
            style={{ color: 'var(--text)' }}
          >
            <option value="All">All Businesses</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.name}>{b.name}</option>
            ))}
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setDeptFilter('All');
                setRoleFilter('All');
                setBizFilter('All');
                setSearchQuery('');
              }}
              className="h-10 px-3 rounded-xl text-[12px] font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 transition cursor-pointer whitespace-nowrap"
              title="Reset all filters"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Staff Bento Cards Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 size={36} className="animate-spin text-[var(--orange)] mb-3" />
          <p className="text-[13.5px] font-bold" style={{ color: 'var(--muted)' }}>
            Loading staff directory...
          </p>
        </div>
      ) : filteredStaff.length === 0 ? (
        <div className="py-20 text-center rounded-[28px] bg-[var(--card)] border border-[var(--line)] p-8 shadow-[var(--tile-shadow)]">
          <div className="w-14 h-14 mx-auto mb-3 rounded-2xl bg-orange-500/10 text-[var(--orange)] flex items-center justify-center">
            <Users size={28} />
          </div>
          <h3 className="text-[17px] font-extrabold mb-1" style={{ color: 'var(--text)' }}>
            No staff members found
          </h3>
          <p className="text-[13px] max-w-sm mx-auto" style={{ color: 'var(--muted)' }}>
            {hasActiveFilters
              ? 'No staff members match the selected filters. Try clearing your search query or department filter.'
              : 'No staff members have been added to this department yet.'}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setDeptFilter('All');
                setRoleFilter('All');
                setBizFilter('All');
                setSearchQuery('');
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[12.5px] font-bold hover:border-[#F26B25] transition"
              style={{ color: 'var(--text)' }}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredStaff.map((staff) => {
            const roleName = normalizeRole(staff.role);
            const deptMeta = getDeptBadge(staff.department);
            const roleStyle = getRoleBadgeStyle(staff.role);
            const roleIcon = getRoleIcon(staff.role);
            const bizList = (staff.businessType || '')
              .split(',')
              .map((b) => b.trim())
              .filter(Boolean);

            const initials = `${(staff.firstName || '').charAt(0)}${(staff.lastName || '').charAt(0)}`.toUpperCase() || 'ST';

            return (
              <div
                key={staff.id}
                className="group relative rounded-[24px] bg-[var(--card)] border border-[var(--line)] p-5 shadow-[var(--tile-shadow)] hover:border-[#F26B25]/50 transition-all duration-200 flex flex-col justify-between"
              >
                {/* Top Row: Avatar + Name + Role Badge */}
                <div>
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Initials Avatar - styled with inline background to guarantee vibrant appearance */}
                      <div
                        style={{
                          background: 'linear-gradient(135deg, #F26B25, #D9521A)',
                          color: '#FFFFFF'
                        }}
                        className="w-11 h-11 rounded-2xl font-black text-[14px] flex items-center justify-center shrink-0 shadow-md shadow-orange-500/25 select-none"
                      >
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <h3
                          className="text-[15px] font-extrabold tracking-tight truncate leading-tight"
                          style={{ color: 'var(--text)' }}
                        >
                          {staff.firstName} {staff.lastName}
                        </h3>
                        {/* Phone with one-click copy */}
                        <button
                          type="button"
                          onClick={() => handleCopyPhone(staff.phone, staff.id)}
                          className="mt-1 flex items-center gap-1.5 text-[12px] font-mono font-semibold transition group/copy"
                          style={{ color: 'var(--muted)' }}
                          title="Click to copy phone number"
                        >
                          <Phone size={12} className="group-hover/copy:text-[var(--orange)]" />
                          <span>{staff.phone || 'No phone'}</span>
                          {copiedId === staff.id ? (
                            <Check size={11} className="text-emerald-500 ml-0.5" />
                          ) : (
                            <Copy size={11} className="opacity-0 group-hover/copy:opacity-100 transition ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Role Chip */}
                    <span
                      className={`px-2.5 py-1 rounded-xl text-[10.5px] font-black uppercase tracking-wider border shrink-0 flex items-center gap-1 shadow-sm ${roleStyle}`}
                    >
                      {roleIcon}
                      {roleName}
                    </span>
                  </div>

                  {/* Metadata Row: Department + NIC */}
                  <div className="flex flex-wrap items-center gap-2 mb-3.5">
                    {/* Department Badge */}
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11.5px] font-bold border ${deptMeta.style}`}
                    >
                      {deptMeta.icon}
                      <span>{deptMeta.label}</span>
                    </span>

                    {/* NIC badge if exists */}
                    {staff.nic && (
                      <span
                        className="px-2 py-0.5 rounded-lg bg-[var(--card2)] border border-[var(--line)] text-[11px] font-mono font-semibold"
                        style={{ color: 'var(--muted)' }}
                      >
                        NIC: {staff.nic}
                      </span>
                    )}
                  </div>

                  {/* Business Allocations */}
                  <div className="mb-4">
                    <div
                      className="text-[10px] font-extrabold uppercase tracking-widest mb-1.5"
                      style={{ color: 'var(--muted)' }}
                    >
                      Business Allocations
                    </div>
                    {bizList.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {bizList.map((b, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-[var(--card2)] border border-[var(--line)]"
                            style={{ color: 'var(--text)' }}
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[11.5px] italic" style={{ color: 'var(--muted)' }}>
                        No specific business allocated
                      </span>
                    )}
                  </div>
                </div>

                {/* Bottom Action Bar */}
                <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between gap-2 mt-auto">
                  {/* Ghost Login */}
                  <button
                    type="button"
                    onClick={() => handleGhostLogin(staff)}
                    className="h-8 px-3 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-purple-700 dark:text-purple-300 border border-purple-500/25 text-[11.5px] font-extrabold flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
                    title={`Login as ${staff.firstName}`}
                  >
                    <Ghost size={13} className="text-purple-600 dark:text-purple-300" />
                    <span>Ghost</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {/* Edit */}
                    {canManageStaff && (
                      <button
                        type="button"
                        onClick={() => openEditModal(staff)}
                        className="h-8 px-2.5 rounded-xl bg-[var(--card2)] hover:bg-[var(--line)]/50 border border-[var(--line)] text-[11.5px] font-bold flex items-center gap-1 transition cursor-pointer"
                        style={{ color: 'var(--text)' }}
                        title="Edit Staff Member"
                      >
                        <Edit3 size={13} />
                        <span>Edit</span>
                      </button>
                    )}

                    {/* Delete */}
                    {canManageStaff && (
                      <button
                        type="button"
                        onClick={() => handleDelete(staff.id, `${staff.firstName} ${staff.lastName}`)}
                        className="h-8 w-8 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-600 dark:text-rose-400 border border-rose-500/25 flex items-center justify-center transition cursor-pointer"
                        title="Remove Staff Member"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bento Add / Edit Staff Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-md p-4 animate-fade-in">
          <div
            className="w-full max-w-xl rounded-[28px] bg-[var(--card)] border border-[var(--line)] p-7 shadow-2xl overflow-y-auto max-h-[92vh] custom-scrollbar"
            style={{ color: 'var(--text)' }}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[var(--line)] mb-5">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--orangeText)]">
                  {editMode ? 'Modify Member' : 'New Directory Entry'}
                </span>
                <h3
                  className="text-[20px] font-black tracking-tight mt-0.5"
                  style={{ color: 'var(--text)' }}
                >
                  {editMode ? 'Edit Staff Profile' : 'Add New Staff Member'}
                </h3>
              </div>
              <button
                type="button"
                id="staff-modal-close-btn"
                onClick={() => setShowModal(false)}
                className="w-9 h-9 rounded-xl bg-[var(--card2)] border border-[var(--line)] hover:text-[var(--text)] flex items-center justify-center transition cursor-pointer"
                style={{ color: 'var(--muted)' }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Names */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    className="text-[11.5px] font-extrabold mb-1.5 block uppercase tracking-wider"
                    style={{ color: 'var(--muted)' }}
                  >
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Nimal"
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13.5px] font-semibold outline-none focus:border-[#F26B25] transition"
                    style={{ color: 'var(--text)' }}
                  />
                </div>
                <div>
                  <label
                    className="text-[11.5px] font-extrabold mb-1.5 block uppercase tracking-wider"
                    style={{ color: 'var(--muted)' }}
                  >
                    Last Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Perera"
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13.5px] font-semibold outline-none focus:border-[#F26B25] transition"
                    style={{ color: 'var(--text)' }}
                  />
                </div>
              </div>

              {/* Phone & NIC */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    className="text-[11.5px] font-extrabold mb-1.5 block uppercase tracking-wider"
                    style={{ color: 'var(--muted)' }}
                  >
                    Phone Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="07XXXXXXXX"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13.5px] font-mono font-semibold outline-none focus:border-[#F26B25] transition"
                    style={{ color: 'var(--text)' }}
                  />
                </div>
                <div>
                  <label
                    className="text-[11.5px] font-extrabold mb-1.5 block uppercase tracking-wider"
                    style={{ color: 'var(--muted)' }}
                  >
                    NIC Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 2000XXXXXXXX"
                    value={formData.nic}
                    onChange={(e) => setFormData({ ...formData, nic: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13.5px] font-mono font-semibold outline-none focus:border-[#F26B25] transition"
                    style={{ color: 'var(--text)' }}
                  />
                </div>
              </div>

              {/* Role & Department (Strictly Allowed Options) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--line)]">
                <div>
                  <label
                    className="text-[11.5px] font-extrabold mb-1.5 block uppercase tracking-wider"
                    style={{ color: 'var(--muted)' }}
                  >
                    System Role <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13.5px] font-bold outline-none focus:border-[#F26B25] transition cursor-pointer"
                    style={{ color: 'var(--text)' }}
                  >
                    {ALLOWED_ROLES.map((role) => (
                      <option key={role} value={role}>{role}</option>
                    ))}
                  </select>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>
                    Only the 9 approved organizational roles.
                  </p>
                </div>

                <div>
                  <label
                    className="text-[11.5px] font-extrabold mb-1.5 block uppercase tracking-wider"
                    style={{ color: 'var(--muted)' }}
                  >
                    Department <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full h-11 px-3 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13.5px] font-bold outline-none focus:border-[#F26B25] transition cursor-pointer"
                    style={{ color: 'var(--text)' }}
                  >
                    {ALLOWED_DEPTS.map((dept) => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--muted)' }}>
                    Restricted to the 3 active operational departments.
                  </p>
                </div>
              </div>

              {/* Business Assignment Pills */}
              <div className="pt-2 border-t border-[var(--line)]">
                <label
                  className="text-[11.5px] font-extrabold mb-2 block uppercase tracking-wider"
                  style={{ color: 'var(--muted)' }}
                >
                  Business Allocations (Click to Toggle)
                </label>
                <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto custom-scrollbar p-1">
                  {businesses.length > 0 ? (
                    businesses.map((b) => {
                      const selected = (formData.businessType || '')
                        .split(',')
                        .map((x) => x.trim())
                        .includes(b.name.trim());
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => handleBusinessToggle(b.name)}
                          className={`px-3 py-1.5 rounded-xl text-[12px] font-bold transition-all border cursor-pointer flex items-center gap-1.5 ${
                            selected
                              ? 'bg-gradient-to-r from-[#F26B25] to-[#E35D18] text-white border-transparent shadow-sm'
                              : 'bg-[var(--card2)] border-[var(--line)] hover:border-[#F26B25]/40'
                          }`}
                          style={selected ? {} : { color: 'var(--text)' }}
                        >
                          {selected && <CheckCircle2 size={13} className="shrink-0" />}
                          <span>{b.name}</span>
                        </button>
                      );
                    })
                  ) : (
                    <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
                      No businesses available
                    </span>
                  )}
                </div>
              </div>

              {/* Password */}
              <div className="pt-2 border-t border-[var(--line)]">
                <label className="text-[11.5px] font-extrabold mb-1.5 flex justify-between uppercase tracking-wider" style={{ color: 'var(--muted)' }}>
                  <span>Password {editMode ? '(Optional)' : '*'}</span>
                  {editMode && (
                    <span className="text-[var(--orangeText)] font-semibold lowercase tracking-normal">
                      Leave blank to keep unchanged
                    </span>
                  )}
                </label>
                <input
                  type="password"
                  required={!editMode}
                  placeholder={editMode ? '••••••••' : 'Enter a secure password'}
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13.5px] font-semibold outline-none focus:border-[#F26B25] transition"
                  style={{ color: 'var(--text)' }}
                />
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-[var(--line)] flex items-center justify-end gap-3">
                <button
                  type="button"
                  id="staff-modal-cancel-btn"
                  onClick={() => setShowModal(false)}
                  className="h-11 px-5 rounded-xl bg-[var(--card2)] border border-[var(--line)] text-[13px] font-bold hover:bg-[var(--line)]/50 transition cursor-pointer"
                  style={{ color: 'var(--text)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-11 px-6 rounded-xl bg-gradient-to-r from-[#F26B25] to-[#E35D18] hover:from-[#E35D18] hover:to-[#D9521A] text-white text-[13px] font-extrabold flex items-center gap-2 shadow-md shadow-orange-500/25 disabled:opacity-50 transition cursor-pointer"
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : editMode ? (
                    'Save Changes'
                  ) : (
                    'Create Staff'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
