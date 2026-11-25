import React, { useCallback, useEffect, useRef, useState } from 'react';
import axios from '../../../../api/axios';
import toast from 'react-hot-toast';
import { MessageSquareHeart, Pin, ExternalLink, SmilePlus, Loader2 } from 'lucide-react';
import { Card, CardTitle, Pill, Empty, Skeleton, timeAgo, mediaUrl } from './ui';

const DEFAULT_REACTIONS = ['👍', '❤️', '😂', '😮', '🔥', '🙏'];
const backendBase = () => String(axios.defaults.baseURL || '').replace(/\/api\/?$/, '');

const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'SM';

/** Optimistically apply a reaction change to a post. */
function applyReaction(post, emoji) {
  const counts = new Map((post.reactions || []).map((r) => [r.emoji, r.count]));
  const prev = post.myReaction;
  const next = prev === emoji ? null : emoji;
  if (prev) counts.set(prev, Math.max(0, (counts.get(prev) || 0) - 1));
  if (next) counts.set(next, (counts.get(next) || 0) + 1);
  const reactions = [...counts.entries()].filter(([, c]) => c > 0).map(([e, c]) => ({ emoji: e, count: c })).sort((a, b) => b.count - a.count);
  return { ...post, myReaction: next, reactions, reactionTotal: reactions.reduce((s, r) => s + r.count, 0) };
}

function PostCard({ post, reactionsList, onReact }) {
  const [picker, setPicker] = useState(false);
  const pickerRef = useRef(null);
  useEffect(() => {
    if (!picker) return undefined;
    const close = (e) => { if (pickerRef.current && !pickerRef.current.contains(e.target)) setPicker(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [picker]);

  const img = mediaUrl(backendBase(), 'posts', post.image);
  const top = (post.reactions || []).slice(0, 3);
  const isStaff = post.authorRole && post.authorRole !== 'student';

  return (
    <article className="rounded-[24px] bg-[var(--sr-card-2)] p-4 sm:p-5">
      <header className="flex items-start gap-3">
        <span className="w-11 h-11 rounded-2xl bg-[var(--sr-navy)] text-white flex items-center justify-center text-[13px] font-extrabold shrink-0">
          {initials(post.authorName)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <strong className="text-[14.5px] text-[var(--sr-text)]">{post.authorName || 'SM48 Team'}</strong>
            {isStaff && <Pill tone="teal">Staff</Pill>}
            {post.isPinned && <Pill tone="orange"><Pin size={11} /> Pinned</Pill>}
          </div>
          <div className="text-[12px] text-[var(--sr-muted)] mt-0.5">
            {[post.batchName, post.businessName].filter(Boolean).join(' · ') || 'All students'} · {timeAgo(post.createdAt)}
          </div>
        </div>
      </header>

      {post.body && <p className="m-0 mt-3.5 text-[14.5px] leading-[1.65] text-[var(--sr-text)] whitespace-pre-line break-words">{post.body}</p>}

      {img && (
        <a href={img} target="_blank" rel="noreferrer" className="block mt-3.5 rounded-2xl overflow-hidden bg-[var(--sr-card)]">
          <img src={img} alt="" loading="lazy" className="w-full max-h-[420px] object-cover" />
        </a>
      )}

      {post.linkUrl && (
        <a href={post.linkUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[var(--sr-card)] text-[13px] font-bold text-[var(--sr-teal-ink)] break-all hover:underline">
          <ExternalLink size={15} className="shrink-0" /> {post.linkUrl}
        </a>
      )}

      <footer className="mt-3.5 flex flex-wrap items-center gap-2">
        {top.map((r) => (
          <button
            key={r.emoji}
            type="button"
            onClick={() => onReact(post, r.emoji)}
            className={`h-9 px-3 rounded-full text-[13px] font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${post.myReaction === r.emoji ? 'bg-[var(--sr-orange)] text-white' : 'bg-[var(--sr-card)] text-[var(--sr-text)] hover:brightness-95'}`}
          >
            <span className="text-[16px] leading-none">{r.emoji}</span>{r.count}
          </button>
        ))}

        <div className="relative" ref={pickerRef}>
          <button
            type="button"
            onClick={() => setPicker((v) => !v)}
            className="h-9 px-3 rounded-full bg-[var(--sr-card)] text-[var(--sr-muted)] text-[13px] font-bold flex items-center gap-1.5 hover:text-[var(--sr-orange)] cursor-pointer"
            aria-label="React"
          >
            <SmilePlus size={16} /> {post.myReaction ? 'Change' : 'React'}
          </button>
          {picker && (
            <div className="absolute z-20 bottom-11 left-0 flex gap-1 p-1.5 rounded-full bg-[var(--sr-card)] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.35)]">
              {reactionsList.map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => { onReact(post, e); setPicker(false); }}
                  className={`w-10 h-10 rounded-full text-[22px] leading-none flex items-center justify-center transition-transform hover:scale-125 cursor-pointer ${post.myReaction === e ? 'bg-[var(--sr-orange-soft)]' : ''}`}
                >{e}</button>
              ))}
            </div>
          )}
        </div>

        {post.reactionTotal > 0 && (
          <span className="ml-auto text-[12px] text-[var(--sr-muted)] font-semibold">
            {post.reactionTotal} reaction{post.reactionTotal === 1 ? '' : 's'}
          </span>
        )}
      </footer>
    </article>
  );
}

/** Facebook-style class wall: staff post, students react. */
export default function ClassWall({ compact = false }) {
  const [posts, setPosts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [reactionsList, setReactionsList] = useState(DEFAULT_REACTIONS);
  const [batchId, setBatchId] = useState('');
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);

  const load = useCallback(async (reset = true) => {
    try {
      reset ? setLoading(true) : setMore(true);
      const { data } = await axios.get('/student/wall', { params: { batchId: batchId || undefined, cursor: reset ? undefined : cursor, limit: compact ? 6 : 10 } });
      setPosts((prev) => (reset ? data.posts || [] : [...prev, ...(data.posts || [])]));
      setCursor(data.nextCursor || null);
      if (Array.isArray(data.batches)) setBatches(data.batches);
      if (Array.isArray(data.reactions) && data.reactions.length) setReactionsList(data.reactions);
    } catch {
      if (reset) setPosts([]);
    } finally {
      setLoading(false);
      setMore(false);
    }
  }, [batchId, cursor, compact]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(true); }, [batchId]);

  const react = async (post, emoji) => {
    const before = post;
    setPosts((list) => list.map((p) => (p.id === post.id ? applyReaction(p, emoji) : p)));
    try {
      const { data } = await axios.post(`/student/wall/${post.id}/react`, { emoji: post.myReaction === emoji ? '' : emoji });
      if (data?.id) setPosts((list) => list.map((p) => (p.id === post.id ? { ...p, ...data } : p)));
    } catch {
      setPosts((list) => list.map((p) => (p.id === post.id ? before : p)));
      toast.error('Could not save your reaction');
    }
  };

  return (
    <Card>
      <CardTitle
        icon={MessageSquareHeart}
        title="Class wall"
        tone="orange"
        action={batches.length > 1 ? (
          <select value={batchId} onChange={(e) => setBatchId(e.target.value)} className="sr-input !min-h-[38px] !w-auto !py-0 !text-[13px] font-bold cursor-pointer">
            <option value="">All my classes</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        ) : null}
      />

      {loading ? (
        <div className="space-y-3"><Skeleton className="h-40 !bg-[var(--sr-card-2)]" /><Skeleton className="h-28 !bg-[var(--sr-card-2)]" /></div>
      ) : posts.length === 0 ? (
        <Empty icon={MessageSquareHeart} title="Nothing on the wall yet" text="When your teachers share notes, photos or reminders for your class, they'll show up here and you can react to them." />
      ) : (
        <div className="space-y-3">
          {posts.map((p) => <PostCard key={p.id} post={p} reactionsList={reactionsList} onReact={react} />)}
          {cursor && (
            <button type="button" onClick={() => load(false)} disabled={more} className="w-full h-11 rounded-2xl bg-[var(--sr-card-2)] text-[13.5px] font-extrabold text-[var(--sr-text)] flex items-center justify-center gap-2 cursor-pointer hover:brightness-95">
              {more ? <Loader2 size={16} className="animate-spin" /> : null} Load more posts
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
