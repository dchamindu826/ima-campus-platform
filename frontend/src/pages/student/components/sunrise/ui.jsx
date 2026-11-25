import React from 'react';

/** Small building blocks for the Sunrise student pages. */

export function PageHead({ eyebrow, title, subtitle, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-5">
      <div className="min-w-0">
        {eyebrow && <div className="text-[12px] font-extrabold tracking-[0.12em] uppercase text-[var(--sr-orange)]">{eyebrow}</div>}
        <h1 className="m-0 mt-1 text-[28px] sm:text-[34px] font-extrabold tracking-[-0.02em] leading-[1.1] text-[var(--sr-text)]">{title}</h1>
        {subtitle && <p className="m-0 mt-1.5 text-[14px] text-[var(--sr-muted)] max-w-xl">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Card({ className = '', children, as: Tag = 'section', ...rest }) {
  return <Tag className={`sr-card p-5 sm:p-6 ${className}`} {...rest}>{children}</Tag>;
}

export function CardTitle({ icon: Icon, title, action, tone = 'orange' }) {
  const tones = {
    orange: 'bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)]',
    teal: 'bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)]',
    navy: 'bg-[var(--sr-navy-soft)] text-[var(--sr-navy-ink)]',
  };
  return (
    <div className="flex items-center justify-between gap-3 mb-4">
      <h2 className="m-0 flex items-center gap-2.5 text-[17px] font-extrabold text-[var(--sr-text)]">
        {Icon && <span className={`w-9 h-9 rounded-xl flex items-center justify-center ${tones[tone]}`}><Icon size={18} strokeWidth={2.3} /></span>}
        {title}
      </h2>
      {action}
    </div>
  );
}

export function Pill({ tone = 'orange', children, className = '' }) {
  const tones = {
    orange: 'bg-[var(--sr-orange-soft)] text-[var(--sr-orange-ink)]',
    teal: 'bg-[var(--sr-teal-soft)] text-[var(--sr-teal-ink)]',
    navy: 'bg-[var(--sr-navy-soft)] text-[var(--sr-navy-ink)]',
    danger: 'bg-[var(--sr-danger-soft)] text-[var(--sr-danger)]',
    solid: 'bg-[var(--sr-orange)] text-white',
    ghost: 'bg-[var(--sr-card-2)] text-[var(--sr-muted)]',
  };
  return <span className={`inline-flex items-center gap-1.5 text-[11.5px] font-extrabold px-2.5 py-1 rounded-full whitespace-nowrap ${tones[tone]} ${className}`}>{children}</span>;
}

export function Button({ variant = 'primary', className = '', children, ...rest }) {
  const v = {
    primary: 'bg-[var(--sr-orange)] text-white hover:brightness-110 shadow-[0_12px_26px_-12px_rgba(242,107,37,0.85)]',
    dark: 'bg-[var(--sr-navy)] text-white hover:brightness-125 dark:bg-white dark:text-[#0B1226]',
    soft: 'bg-[var(--sr-card-2)] text-[var(--sr-text)] hover:brightness-95 dark:hover:brightness-125',
    teal: 'bg-[var(--sr-teal)] text-[#0B1226] hover:brightness-110',
  };
  return (
    <button type="button" className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-2xl text-[14px] font-extrabold transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${v[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center text-center gap-2.5 py-10 px-4">
      {Icon && <span className="w-14 h-14 rounded-2xl bg-[var(--sr-card-2)] text-[var(--sr-muted)] flex items-center justify-center"><Icon size={24} /></span>}
      <strong className="text-[15px] text-[var(--sr-text)]">{title}</strong>
      {text && <span className="text-[13px] text-[var(--sr-muted)] max-w-sm leading-relaxed">{text}</span>}
      {action}
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`rounded-3xl bg-[var(--sr-card)] animate-pulse ${className}`} />;
}

export function Bar({ value = 0, tone = 'orange' }) {
  const c = tone === 'teal' ? 'var(--sr-teal)' : tone === 'navy' ? 'var(--sr-navy-ink)' : 'var(--sr-orange)';
  return (
    <div className="h-2 rounded-full bg-[var(--sr-card-2)] overflow-hidden">
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: c }} />
    </div>
  );
}

export const lkr = (n) => `LKR ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export const timeAgo = (iso) => {
  const d = new Date(iso);
  const s = (Date.now() - d.getTime()) / 1000;
  if (Number.isNaN(s)) return '';
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const mediaUrl = (base, folder, file) => {
  if (!file) return null;
  if (/^https?:|^data:|^blob:/.test(file)) return file;
  const root = String(base || '').replace(/\/$/, '');
  return `${root}/storage/${folder}/${file}`;
};
