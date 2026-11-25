import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import axios from '../../../../api/axios';

/**
 * Live classes for the logged-in student (now / later today) + "Join" that marks attendance.
 * Shared by the sidebar, overview and classroom so a join is recorded wherever it happens.
 */
let cache = { at: 0, data: null };
const listeners = new Set();

export function useLiveClasses(pollMs = 60000) {
  const [lives, setLives] = useState(cache.data?.lives || []);
  const [loading, setLoading] = useState(!cache.data);

  const load = useCallback(async (force = false) => {
    if (!force && cache.data && Date.now() - cache.at < 20000) {
      setLives(cache.data.lives || []);
      setLoading(false);
      return;
    }
    try {
      const res = await axios.get('/student/live/next');
      cache = { at: Date.now(), data: res.data };
      listeners.forEach((fn) => fn(res.data.lives || []));
    } catch {
      // keep the last known list
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const fn = (l) => setLives(l);
    listeners.add(fn);
    load();
    const t = setInterval(() => load(true), pollMs);
    return () => { listeners.delete(fn); clearInterval(t); };
  }, [load, pollMs]);

  const liveNow = lives.find((l) => l.isLive) || null;
  const next = lives.find((l) => !l.isLive) || null;

  return { lives, liveNow, next, loading, reload: () => load(true) };
}

/** Join a live class: records attendance on the server, then opens Zoom. */
export async function joinLiveClass(live, onDone) {
  if (!live?.id) return;
  // open the tab synchronously so pop-up blockers allow it
  const win = window.open('', '_blank');
  try {
    const res = await axios.post('/student/live/join', { liveId: String(live.id) });
    if (res.data?.attendanceMarked) toast.success(res.data.message || 'Attendance marked');
    else if (res.data?.message) toast(res.data.message, { icon: '⏰' });
    if (win) win.location.href = res.data.link;
    else window.location.href = res.data.link;
    cache.at = 0;
    onDone?.();
  } catch (e) {
    if (win) win.close();
    toast.error(e.response?.data?.error || 'Could not open the live class');
  }
}

export function liveTimeLabel(live) {
  if (!live) return '';
  const d = live.startAt ? new Date(live.startAt) : null;
  if (!d || Number.isNaN(d.getTime())) return live.startTime || '';
  const sameDay = new Date().toDateString() === d.toDateString();
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Colombo' });
  if (sameDay) return `Today ${time}`;
  return `${d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Colombo' })} · ${time}`;
}
