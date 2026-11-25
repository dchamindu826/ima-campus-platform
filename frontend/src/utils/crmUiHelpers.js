// Shared CRM UI Helpers for Free Seminar CRM

export const getAvatarColor = (nameOrPhone = '') => {
  const colors = [
    { bg: 'bg-gradient-to-br from-indigo-500 to-purple-600', text: 'text-white', border: 'border-indigo-400/30' },
    { bg: 'bg-gradient-to-br from-emerald-500 to-teal-600', text: 'text-white', border: 'border-emerald-400/30' },
    { bg: 'bg-gradient-to-br from-amber-500 to-orange-600', text: 'text-white', border: 'border-amber-400/30' },
    { bg: 'bg-gradient-to-br from-sky-500 to-blue-600', text: 'text-white', border: 'border-sky-400/30' },
    { bg: 'bg-gradient-to-br from-rose-500 to-pink-600', text: 'text-white', border: 'border-rose-400/30' },
    { bg: 'bg-gradient-to-br from-violet-500 to-fuchsia-600', text: 'text-white', border: 'border-violet-400/30' },
    { bg: 'bg-gradient-to-br from-teal-500 to-cyan-600', text: 'text-white', border: 'border-teal-400/30' },
    { bg: 'bg-gradient-to-br from-blue-500 to-indigo-700', text: 'text-white', border: 'border-blue-400/30' },
  ];
  let hash = 0;
  const str = String(nameOrPhone || '');
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};

export const getInitials = (name, phone) => {
  if (name && typeof name === 'string' && name.trim()) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  if (phone) {
    const clean = String(phone).replace(/[^0-9]/g, '');
    if (clean.length >= 2) {
      return clean.slice(-2);
    }
  }
  return 'U';
};

export const formatChatTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) {
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  }
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' });
};
