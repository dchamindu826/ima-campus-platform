import React, { useEffect, useState } from 'react';

/**
 * Animated time-of-day card (Asia/Colombo). Changes on its own:
 *   morning 5–12 · afternoon 12–17 · evening 17–19 · night 19–5
 * Pure CSS animation: drifting clouds, glowing sun, sunset, moon + twinkling stars.
 */
const CSS = `
@keyframes skcDrift { 0%{transform:translateX(-14px)} 50%{transform:translateX(18px)} 100%{transform:translateX(-14px)} }
@keyframes skcDrift2 { 0%{transform:translateX(12px)} 50%{transform:translateX(-16px)} 100%{transform:translateX(12px)} }
@keyframes skcGlow { 0%,100%{transform:scale(1);opacity:.55} 50%{transform:scale(1.18);opacity:.85} }
@keyframes skcRise { 0%,100%{transform:translateY(2px)} 50%{transform:translateY(-4px)} }
@keyframes skcTwinkle { 0%,100%{opacity:.2;transform:scale(.8)} 50%{opacity:1;transform:scale(1.15)} }
@keyframes skcShoot { 0%{transform:translate(0,0);opacity:0} 6%{opacity:1} 14%{transform:translate(-90px,40px);opacity:0} 100%{opacity:0} }
@keyframes skcWave { 0%,100%{transform:translateX(0)} 50%{transform:translateX(-10px)} }
@media (prefers-reduced-motion: reduce){ .skc *{animation:none!important} }
`;

const PHASES = {
  morning: {
    label: 'Morning', greet: 'Good morning',
    sky: 'linear-gradient(180deg,#FFB98A 0%,#FFD8B8 45%,#FFF1E2 100%)', ink: '#5A2A10', sub: '#8A4A22',
    sun: { color: '#F26B25', glow: 'rgba(242,107,37,.45)', top: 16, left: 22, size: 30 }
  },
  afternoon: {
    label: 'Afternoon', greet: 'Good afternoon',
    sky: 'linear-gradient(180deg,#5ED3CB 0%,#A8EAE4 55%,#E9FBF8 100%)', ink: '#06403C', sub: '#0B6660',
    sun: { color: '#FFC25C', glow: 'rgba(255,194,92,.55)', top: 14, left: 150, size: 30 }
  },
  evening: {
    label: 'Evening', greet: 'Good evening',
    sky: 'linear-gradient(180deg,#0B1226 0%,#7A2E3B 48%,#F26B25 88%,#FFB070 100%)', ink: '#FFFFFF', sub: '#FFD9C2',
    sun: { color: '#FF8A3D', glow: 'rgba(255,138,61,.55)', top: 26, left: 176, size: 36 }
  },
  night: {
    label: 'Night', greet: 'Good night',
    sky: 'linear-gradient(180deg,#050816 0%,#0B1226 55%,#13284A 100%)', ink: '#FFFFFF', sub: '#9FB4D6',
    sun: null
  }
};

const colombo = (d) => {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Colombo', hour: 'numeric', minute: '2-digit', hour12: false });
  const parts = Object.fromEntries(f.formatToParts(d).map((p) => [p.type, p.value]));
  const hour = Number(parts.hour) % 24;
  return {
    hour,
    time: d.toLocaleTimeString('en-US', { timeZone: 'Asia/Colombo', hour: 'numeric', minute: '2-digit', second: '2-digit' }),
    date: d.toLocaleDateString('en-GB', { timeZone: 'Asia/Colombo', weekday: 'short', day: 'numeric', month: 'short' })
  };
};

const STARS = [[18, 14, 2], [46, 30, 1.5], [70, 12, 2], [104, 24, 1.5], [132, 10, 2.5], [160, 32, 1.5], [188, 16, 2], [36, 52, 1.5], [150, 56, 1.5], [206, 44, 2]];

export default function SkyClock({ name = 'Student' }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);

  const forced = typeof window !== 'undefined' && typeof window.__SM48_FORCE_HOUR === 'number' ? window.__SM48_FORCE_HOUR : null;
  const { hour: realHour, time, date } = colombo(now);
  const hour = forced ?? realHour;
  const phase = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 17 ? 'afternoon' : hour >= 17 && hour < 19 ? 'evening' : 'night';
  const p = PHASES[phase];

  return (
    <div className="skc dark-preserve" style={{ position: 'relative', height: 132, borderRadius: 22, overflow: 'hidden', background: p.sky, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)' }} aria-label={`${p.label}, ${time}`}>
      <style>{CSS}</style>

      {phase === 'night' && (
        <>
          {STARS.map(([x, y, s], i) => (
            <span key={i} style={{ position: 'absolute', left: x, top: y, width: s, height: s, borderRadius: 9, background: '#fff', animation: `skcTwinkle ${2 + (i % 4) * 0.7}s ease-in-out ${i * 0.3}s infinite` }} />
          ))}
          <span style={{ position: 'absolute', left: 200, top: 10, width: 60, height: 2, background: 'linear-gradient(90deg,#fff,transparent)', borderRadius: 2, animation: 'skcShoot 9s ease-in 2s infinite' }} />
          <span style={{ position: 'absolute', right: 22, top: 18, width: 30, height: 30, borderRadius: '50%', background: '#F4F1E8', boxShadow: '0 0 24px rgba(244,241,232,.55)', animation: 'skcRise 6s ease-in-out infinite' }} />
          <span style={{ position: 'absolute', right: 15, top: 14, width: 26, height: 26, borderRadius: '50%', background: '#0B1226' }} />
        </>
      )}

      {p.sun && (
        <>
          <span style={{ position: 'absolute', left: p.sun.left - 14, top: p.sun.top - 14, width: p.sun.size + 28, height: p.sun.size + 28, borderRadius: '50%', background: `radial-gradient(circle, ${p.sun.glow} 0%, transparent 70%)`, animation: 'skcGlow 4s ease-in-out infinite' }} />
          <span style={{ position: 'absolute', left: p.sun.left, top: p.sun.top, width: p.sun.size, height: p.sun.size, borderRadius: '50%', background: p.sun.color, animation: 'skcRise 5s ease-in-out infinite' }} />
        </>
      )}

      {(phase === 'morning' || phase === 'afternoon') && (
        <>
          <span style={{ position: 'absolute', left: 70, top: 22, width: 54, height: 16, borderRadius: 20, background: 'rgba(255,255,255,.85)', animation: 'skcDrift 9s ease-in-out infinite' }} />
          <span style={{ position: 'absolute', left: 84, top: 14, width: 26, height: 18, borderRadius: 20, background: 'rgba(255,255,255,.85)', animation: 'skcDrift 9s ease-in-out infinite' }} />
          <span style={{ position: 'absolute', right: 26, top: 40, width: 44, height: 13, borderRadius: 20, background: 'rgba(255,255,255,.7)', animation: 'skcDrift2 11s ease-in-out infinite' }} />
        </>
      )}

      {phase === 'evening' && (
        <span style={{ position: 'absolute', left: -10, right: -10, bottom: 0, height: 26, background: 'linear-gradient(180deg, rgba(11,18,38,.0), rgba(11,18,38,.55))', animation: 'skcWave 7s ease-in-out infinite' }} />
      )}

      <div style={{ position: 'absolute', left: 14, right: 14, bottom: 11, minWidth: 0 }}>
        <div style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: '.12em', textTransform: 'uppercase', color: p.sub }}>{p.label} · {date}</div>
        <div style={{ fontSize: 24, lineHeight: 1.05, fontWeight: 800, letterSpacing: '-.02em', color: p.ink, fontVariantNumeric: 'tabular-nums', margin: '3px 0 2px' }}>{time}</div>
        <div style={{ fontSize: 12.5, fontWeight: 700, color: p.ink, opacity: .85, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.greet}, {name}</div>
      </div>
    </div>
  );
}
