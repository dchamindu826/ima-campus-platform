import React from 'react';

/**
 * Bento page header for the Student LMS.
 * Light mode: warm peach → white gradient tile with an orange icon chip.
 * Dark mode: deep navy tile with soft orange / teal glows.
 */
export default function LmsPageHeader({ icon: Icon, eyebrow, title, subtitle, tone = 'orange', children }) {
  const tones = { orange: 'lms-chip', teal: 'lms-chip lms-chip--teal', blue: 'lms-chip lms-chip--blue', rose: 'lms-chip lms-chip--rose' };
  return (
    <div className="lms-page-header dark-preserve relative overflow-hidden rounded-[28px] mb-6 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
      <div className="lms-page-header__glow" aria-hidden="true" />
      <div className={`relative z-[1] w-14 h-14 sm:w-16 sm:h-16 rounded-2xl ${tones[tone] || tones.orange} flex items-center justify-center shrink-0`}>
        {Icon && <Icon size={28} color="#fff" strokeWidth={2.2} />}
      </div>
      <div className="relative z-[1] min-w-0 flex-1">
        {eyebrow && <div className="lms-page-header__eyebrow">{eyebrow}</div>}
        <h2 className="lms-page-header__title">{title}</h2>
        {subtitle && <p className="lms-page-header__sub">{subtitle}</p>}
      </div>
      {children && <div className="relative z-[1] flex items-center gap-2 flex-wrap">{children}</div>}
    </div>
  );
}
