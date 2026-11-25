import React, { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { MessageSquareHeart, ImagePlus, Link2, Pin, PinOff, Eye, EyeOff, Trash2, Loader2, Send, X } from 'lucide-react';
import api from '../../api/axios';

/**
 * Staff tool for the student "Class wall" (Facebook-style feed in the LMS overview).
 * Staff post to a batch (or a whole business); students can only react.
 * API: /student/wall-admin/posts (requireStaff, scoped to the staff member's business).
 */
const backendBase = () => String(api.defaults.baseURL || '').replace(/\/api\/?$/, '');

export default function ClassWallManager() {
  const [businesses, setBusinesses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [bizId, setBizId] = useState('');
  const [batchId, setBatchId] = useState('all');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [body, setBody] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [pinned, setPinned] = useState(false);
  const [file, setFile] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    api.get('/admin/businesses').then((res) => {
      const list = res.data?.businesses || res.data?.data || res.data || [];
      const valid = Array.isArray(list) ? list : [];
      setBusinesses(valid);
      if (valid.length && !bizId) setBizId(String(valid[0].id));
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!bizId) return;
    api.get(`/admin/batches/${bizId}`).then((res) => {
      const list = res.data?.batches || res.data || [];
      setBatches(Array.isArray(list) ? list : []);
    }).catch(() => setBatches([]));
    setBatchId('all');
  }, [bizId]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/student/wall-admin/posts', { params: { businessId: bizId || undefined, batchId } });
      setPosts(Array.isArray(res.data) ? res.data : []);
    } catch {
      toast.error('Could not load class wall posts');
    } finally {
      setLoading(false);
    }
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (bizId) load(); }, [bizId, batchId]);

  const submit = async (e) => {
    e.preventDefault();
    if (!body.trim() && !file) return toast.error('Write something or add a photo');
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('body', body.trim());
      if (bizId) fd.append('businessId', bizId);
      if (batchId !== 'all') fd.append('batchId', batchId);
      if (linkUrl.trim()) fd.append('linkUrl', linkUrl.trim());
      fd.append('isPinned', pinned ? 'true' : 'false');
      if (file) fd.append('image', file);
      await api.post('/student/wall-admin/posts', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Posted to the class wall');
      setBody(''); setLinkUrl(''); setPinned(false); setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not post');
    } finally {
      setSaving(false);
    }
  };

  const patch = async (post, data) => {
    try {
      await api.patch(`/student/wall-admin/posts/${post.id}`, data);
      setPosts((list) => list.map((p) => (p.id === post.id ? { ...p, ...data } : p)));
    } catch { toast.error('Update failed'); }
  };

  const remove = async (post) => {
    if (!window.confirm('Delete this post for all students?')) return;
    try {
      await api.delete(`/student/wall-admin/posts/${post.id}`);
      setPosts((list) => list.filter((p) => p.id !== post.id));
      toast.success('Deleted');
    } catch { toast.error('Delete failed'); }
  };

  const input = 'w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white outline-none focus:border-[#F26B25]';

  return (
    <div className="max-w-6xl mx-auto p-4 md:p-6 space-y-6">
      <header className="flex items-center gap-3">
        <span className="w-12 h-12 rounded-2xl bg-[#F26B25] text-white flex items-center justify-center"><MessageSquareHeart size={22} /></span>
        <div>
          <h1 className="m-0 text-2xl font-extrabold text-slate-900 dark:text-white">Class wall</h1>
          <p className="m-0 text-sm text-slate-500 dark:text-slate-400">Post updates, photos and links to a batch. Students see them on their LMS overview and can react.</p>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={submit} className="lg:col-span-2 rounded-3xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-white/10 p-5 space-y-3.5 h-max">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Business
              <select value={bizId} onChange={(e) => setBizId(e.target.value)} className={`${input} mt-1`}>
                {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
            <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Batch
              <select value={batchId} onChange={(e) => setBatchId(e.target.value)} className={`${input} mt-1`}>
                <option value="all">All batches</option>
                {batches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
          </div>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={6} placeholder="Write something for your students…" className={`${input} resize-y`} />
          <label className="flex items-center gap-2"><Link2 size={16} className="text-slate-400 shrink-0" /><input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="Link (optional)" className={input} /></label>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => fileRef.current?.click()} className="h-10 px-3.5 rounded-xl bg-slate-100 dark:bg-white/10 text-sm font-bold text-slate-700 dark:text-slate-200 flex items-center gap-2"><ImagePlus size={16} /> {file ? 'Change photo' : 'Add photo'}</button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] || null)} />
            {file && <span className="text-xs text-slate-500 flex items-center gap-1 truncate max-w-[160px]">{file.name}<button type="button" onClick={() => { setFile(null); if (fileRef.current) fileRef.current.value = ''; }}><X size={13} /></button></span>}
            <label className="ml-auto flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 cursor-pointer"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} className="accent-[#F26B25]" /> Pin to top</label>
          </div>
          <button type="submit" disabled={saving} className="w-full h-11 rounded-xl bg-[#F26B25] text-white font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-60">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />} Post to {batchId === 'all' ? 'all batches' : (batches.find((b) => String(b.id) === String(batchId))?.name || 'batch')}
          </button>
        </form>

        <section className="lg:col-span-3 space-y-3">
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="animate-spin text-[#F26B25]" size={30} /></div>
          ) : posts.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 p-10 text-center text-sm text-slate-500">No posts yet for this selection.</div>
          ) : posts.map((p) => (
            <article key={p.id} className={`rounded-3xl bg-white dark:bg-[#121826] border border-slate-200 dark:border-white/10 p-4 ${p.isHidden ? 'opacity-60' : ''}`}>
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {p.authorName || 'Staff'} · {[p.batchName || 'All batches', p.businessName].filter(Boolean).join(' · ')} · {new Date(p.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
                    {p.isPinned && <span className="ml-2 text-[#F26B25]">📌 Pinned</span>}
                    {p.isHidden && <span className="ml-2 text-rose-500">Hidden</span>}
                  </div>
                  {p.body && <p className="m-0 mt-2 text-sm text-slate-800 dark:text-slate-100 whitespace-pre-line break-words">{p.body}</p>}
                  {p.image && <img src={`${backendBase()}/storage/posts/${p.image}`} alt="" className="mt-2 max-h-56 rounded-2xl object-cover" />}
                  {p.linkUrl && <a href={p.linkUrl} target="_blank" rel="noreferrer" className="mt-2 block text-sm font-bold text-[#0B6660] dark:text-[#6FE3D9] break-all">{p.linkUrl}</a>}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {(p.reactions || []).map((r) => <span key={r.emoji} className="h-7 px-2.5 rounded-full bg-slate-100 dark:bg-white/10 text-xs font-bold flex items-center gap-1">{r.emoji} {r.count}</span>)}
                    {!p.reactionTotal && <span className="text-xs text-slate-400">No reactions yet</span>}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  <button type="button" title={p.isPinned ? 'Unpin' : 'Pin'} onClick={() => patch(p, { isPinned: !p.isPinned })} className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center">{p.isPinned ? <PinOff size={16} /> : <Pin size={16} />}</button>
                  <button type="button" title={p.isHidden ? 'Show to students' : 'Hide from students'} onClick={() => patch(p, { isHidden: !p.isHidden })} className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center">{p.isHidden ? <Eye size={16} /> : <EyeOff size={16} />}</button>
                  <button type="button" title="Delete" onClick={() => remove(p)} className="w-9 h-9 rounded-xl bg-rose-50 dark:bg-rose-500/10 text-rose-600 flex items-center justify-center"><Trash2 size={16} /></button>
                </div>
              </div>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
