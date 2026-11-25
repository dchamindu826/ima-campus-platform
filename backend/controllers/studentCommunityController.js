// ==========================================================================
// STUDENT COMMUNITY & PROGRESS
// --------------------------------------------------------------------------
//  • Class Wall      — staff post updates to a class (batch); students react
//  • Announcements   — the existing Post table (AnnouncementsManager), filtered
//  • Live attendance — clicking "Join live class" records attendance
//  • Progress        — attendance, paper marks and things to do
// Tables used: ClassPost, ClassPostReaction, LiveAttendance (new),
//              Post, Payment, Content, Timetable, Paper, PaperSubmission (existing)
// ==========================================================================
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const studentController = require('./studentController');
const { getStudentOverdueInstallmentBatchIds } = studentController;
const { getScopedBusinessId } = require('../utils/scopeUtils');

const ALLOWED_REACTIONS = ['👍', '❤️', '😂', '😮', '🔥', '🙏'];
const LIVE_EARLY_MINUTES = 30;   // attendance counts from 30 min before start
const LIVE_LATE_MINUTES = 30;    // …until 30 min after the class ends
const SL_OFFSET_MIN = 330;       // Asia/Colombo = UTC+05:30

const safeJson = (data) => JSON.parse(JSON.stringify(data, (k, v) => (typeof v === 'bigint' ? v.toString() : v)));
const normStr = (s) => String(s || '').toLowerCase().replace(/[\s\-_]+/g, ' ').trim();
const studentIdOf = (req) => parseInt(req.user?.userId || req.user?.id, 10);

const parseSubjectIds = (subjects) => {
    if (!subjects) return [];
    try {
        const raw = typeof subjects === 'string' ? JSON.parse(subjects) : subjects;
        const arr = Array.isArray(raw) ? raw : [raw];
        return arr.map(x => parseInt(typeof x === 'object' && x ? (x.id ?? x.courseId) : x, 10)).filter(n => !isNaN(n));
    } catch (e) {
        return String(subjects).split(',').map(x => parseInt(x, 10)).filter(n => !isNaN(n));
    }
};

/** Same access rules as the dashboard: approved payments, minus locked (overdue) installment batches. */
const getStudentAccess = async (studentId) => {
    const overdue = await getStudentOverdueInstallmentBatchIds(studentId).catch(() => new Set());
    const all = await prisma.payment.findMany({
        where: { studentId, status: { in: [1, 4] } },
        select: { id: true, batchId: true, businessId: true, payment_type: true, status: true, subjects: true }
    });
    const valid = all.filter(p => {
        if (p.payment_type === 2 && overdue.has(p.batchId)) {
            return all.some(o => o.id !== p.id && o.batchId === p.batchId && [1, 3].includes(o.payment_type) && o.status === 1);
        }
        return true;
    });
    const batchIds = [...new Set(valid.map(p => p.batchId).filter(Boolean).map(Number))];
    const businessIds = [...new Set(valid.map(p => p.businessId).filter(Boolean).map(Number))];
    const courseIds = [...new Set(valid.flatMap(p => parseSubjectIds(p.subjects)))];
    return { batchIds, businessIds, courseIds };
};

/** Run the existing dashboard handler and capture its JSON (re-uses its live-class access rules exactly). */
const captureDashboard = (req) => new Promise((resolve, reject) => {
    const fakeRes = {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(data) { if (this.statusCode >= 400) reject(new Error(data?.error || 'dashboard failed')); else resolve(data); }
    };
    Promise.resolve(studentController.getStudentDashboard(req, fakeRes)).catch(reject);
});

/** Build a Date for a class from its stored date + "HH:mm" (Sri Lanka time). */
const classStartEnd = (date, startTime, endTime) => {
    if (!date) return { start: null, end: null };
    const d = new Date(date);
    // the calendar day as seen in Sri Lanka
    const sl = new Date(d.getTime() + SL_OFFSET_MIN * 60000);
    const y = sl.getUTCFullYear(), m = sl.getUTCMonth(), day = sl.getUTCDate();
    const at = (hhmm) => {
        const mt = String(hhmm || '').match(/(\d{1,2})[:.](\d{2})\s*(am|pm)?/i);
        if (!mt) return null;
        let h = parseInt(mt[1], 10);
        const min = parseInt(mt[2], 10);
        if (mt[3]) { const pm = mt[3].toLowerCase() === 'pm'; if (pm && h < 12) h += 12; if (!pm && h === 12) h = 0; }
        return new Date(Date.UTC(y, m, day, h, min) - SL_OFFSET_MIN * 60000);
    };
    const start = at(startTime);
    let end = at(endTime);
    if (start && end && end <= start) end = new Date(end.getTime() + 24 * 3600000);
    if (start && !end) end = new Date(start.getTime() + 2 * 3600000);
    return { start, end };
};

const liveRef = (live) => {
    const id = String(live.id);
    if (id.startsWith('tt_')) return { sourceType: 'timetable', sourceId: parseInt(id.slice(3), 10) };
    return { sourceType: 'content', sourceId: parseInt(id, 10) };
};

// ==========================================================================
// LIVE CLASSES + ATTENDANCE
// ==========================================================================

/** GET /student/live/next — live classes now / later today, with my attendance status (sidebar button). */
exports.getNextLive = async (req, res) => {
    try {
        const studentId = studentIdOf(req);
        const dash = await captureDashboard(req);
        const now = Date.now();
        const lives = (dash.upcomingLives || []).map(l => {
            const { start, end } = classStartEnd(l.date, l.startTime, l.endTime);
            return { ...l, startAt: start, endAt: end };
        }).filter(l => !l.endAt || l.endAt.getTime() + LIVE_LATE_MINUTES * 60000 >= now);

        const refs = lives.map(liveRef);
        const attended = refs.length ? await prisma.liveAttendance.findMany({
            where: { studentId, OR: refs.map(r => ({ sourceType: r.sourceType, sourceId: r.sourceId })) }
        }) : [];

        const out = lives.slice(0, 5).map(l => {
            const r = liveRef(l);
            const startMs = l.startAt ? l.startAt.getTime() : null;
            const endMs = l.endAt ? l.endAt.getTime() : null;
            const isLive = startMs !== null && now >= startMs - LIVE_EARLY_MINUTES * 60000 && (!endMs || now <= endMs + LIVE_LATE_MINUTES * 60000);
            return {
                id: String(l.id), title: l.title, courseName: l.courseName, date: l.date, startTime: l.startTime, endTime: l.endTime,
                startAt: l.startAt, endAt: l.endAt, isLive,
                attended: attended.some(a => a.sourceType === r.sourceType && a.sourceId === r.sourceId)
            };
        });
        res.status(200).json(safeJson({ lives: out, serverTime: new Date() }));
    } catch (error) {
        console.error('getNextLive error:', error);
        res.status(500).json({ error: 'Could not load live classes' });
    }
};

/** POST /student/live/join { liveId } — returns the Zoom link and marks attendance when the class is on. */
exports.joinLive = async (req, res) => {
    try {
        const studentId = studentIdOf(req);
        const liveId = String(req.body?.liveId || '');
        if (!liveId) return res.status(400).json({ error: 'liveId is required' });

        const dash = await captureDashboard(req);
        const live = (dash.upcomingLives || []).find(l => String(l.id) === liveId);
        if (!live) return res.status(404).json({ error: 'This live class is not available for your enrollment.' });
        if (!live.link) return res.status(409).json({ error: 'The class link is not published yet.' });

        const { start, end } = classStartEnd(live.date, live.startTime, live.endTime);
        const now = Date.now();
        const inWindow = !start || (now >= start.getTime() - LIVE_EARLY_MINUTES * 60000 && (!end || now <= end.getTime() + LIVE_LATE_MINUTES * 60000));

        let attendance = null;
        if (inWindow) {
            const r = liveRef(live);
            attendance = await prisma.liveAttendance.upsert({
                where: { studentId_sourceType_sourceId: { studentId, sourceType: r.sourceType, sourceId: r.sourceId } },
                update: { joinCount: { increment: 1 }, lastJoinAt: new Date() },
                create: {
                    studentId, sourceType: r.sourceType, sourceId: r.sourceId,
                    batchId: live.batchId ? parseInt(live.batchId, 10) : null,
                    title: live.title || null, courseName: live.courseName || null,
                    classDate: live.date ? new Date(live.date) : null, startTime: live.startTime || null
                }
            });
        }

        res.status(200).json(safeJson({
            link: live.link,
            attendanceMarked: Boolean(attendance),
            message: attendance
                ? 'Attendance marked. Enjoy the class!'
                : `Attendance opens ${LIVE_EARLY_MINUTES} minutes before the class starts.`
        }));
    } catch (error) {
        console.error('joinLive error:', error);
        res.status(500).json({ error: 'Could not join the live class' });
    }
};

// ==========================================================================
// CLASS WALL
// ==========================================================================
const wallWhereForStudent = (access) => ({
    isHidden: false,
    OR: [
        { batchId: null, businessId: null },
        ...(access.businessIds.length ? [{ batchId: null, businessId: { in: access.businessIds } }] : []),
        ...(access.batchIds.length ? [{ batchId: { in: access.batchIds } }] : [])
    ]
});

const shapePost = (p, userId, names) => {
    const counts = {};
    let mine = null;
    (p.reactions || []).forEach(r => {
        counts[r.emoji] = (counts[r.emoji] || 0) + 1;
        if (r.userId === userId) mine = r.emoji;
    });
    return {
        id: p.id, body: p.body, image: p.image, linkUrl: p.linkUrl, isPinned: p.isPinned,
        authorName: p.authorName || 'SM48', authorRole: p.authorRole || 'Staff',
        batchId: p.batchId, businessId: p.businessId,
        batchName: p.batchId ? names.batches[p.batchId] || null : null,
        businessName: p.businessId ? names.businesses[p.businessId] || null : null,
        createdAt: p.createdAt,
        reactions: Object.entries(counts).map(([emoji, count]) => ({ emoji, count })).sort((a, b) => b.count - a.count),
        reactionTotal: (p.reactions || []).length,
        myReaction: mine
    };
};

const lookupNames = async (posts) => {
    const batchIds = [...new Set(posts.map(p => p.batchId).filter(Boolean))];
    const bizIds = [...new Set(posts.map(p => p.businessId).filter(Boolean))];
    const [batches, businesses] = await Promise.all([
        batchIds.length ? prisma.batch.findMany({ where: { id: { in: batchIds } }, select: { id: true, name: true } }) : [],
        bizIds.length ? prisma.business.findMany({ where: { id: { in: bizIds } }, select: { id: true, name: true } }) : []
    ]);
    return {
        batches: Object.fromEntries(batches.map(b => [b.id, b.name])),
        businesses: Object.fromEntries(businesses.map(b => [Number(b.id), b.name]))
    };
};

/** GET /student/wall?batchId=&cursor=&limit= */
exports.getWall = async (req, res) => {
    try {
        const studentId = studentIdOf(req);
        const access = await getStudentAccess(studentId);
        const limit = Math.min(30, Math.max(1, parseInt(req.query.limit, 10) || 15));
        const cursor = parseInt(req.query.cursor, 10) || null;
        const where = wallWhereForStudent(access);
        if (req.query.batchId) {
            const b = parseInt(req.query.batchId, 10);
            if (!access.batchIds.includes(b)) return res.status(200).json({ posts: [], nextCursor: null, batches: [] });
            where.OR = [{ batchId: b }];
        }
        const posts = await prisma.classPost.findMany({
            // page 1: pinned first; later pages: only unpinned, older than the cursor
            where: { ...where, ...(cursor ? { id: { lt: cursor }, isPinned: false } : {}) },
            include: { reactions: { select: { userId: true, emoji: true } } },
            orderBy: [{ isPinned: 'desc' }, { id: 'desc' }],
            take: limit + 1
        });
        const page = posts.slice(0, limit);
        const names = await lookupNames(page);
        const batches = access.batchIds.length
            ? await prisma.batch.findMany({ where: { id: { in: access.batchIds } }, select: { id: true, name: true } })
            : [];
        res.status(200).json(safeJson({
            posts: page.map(p => shapePost(p, studentId, names)),
            nextCursor: posts.length > limit ? (page.filter(p => !p.isPinned).pop()?.id || null) : null,
            batches,
            reactions: ALLOWED_REACTIONS
        }));
    } catch (error) {
        console.error('getWall error:', error);
        res.status(500).json({ error: 'Could not load the class wall' });
    }
};

/** POST /student/wall/:id/react { emoji } — same emoji again (or empty) removes it */
exports.reactToPost = async (req, res) => {
    try {
        const studentId = studentIdOf(req);
        const postId = parseInt(req.params.id, 10);
        const emoji = String(req.body?.emoji || '');
        if (emoji && !ALLOWED_REACTIONS.includes(emoji)) return res.status(400).json({ error: 'Reaction not allowed' });

        const access = await getStudentAccess(studentId);
        const post = await prisma.classPost.findFirst({ where: { id: postId, ...wallWhereForStudent(access) } });
        if (!post) return res.status(404).json({ error: 'Post not found' });

        const existing = await prisma.classPostReaction.findUnique({ where: { postId_userId: { postId, userId: studentId } } });
        if (!emoji || (existing && existing.emoji === emoji)) {
            if (existing) await prisma.classPostReaction.delete({ where: { id: existing.id } });
        } else {
            await prisma.classPostReaction.upsert({
                where: { postId_userId: { postId, userId: studentId } },
                update: { emoji },
                create: { postId, userId: studentId, emoji }
            });
        }
        const fresh = await prisma.classPost.findUnique({ where: { id: postId }, include: { reactions: { select: { userId: true, emoji: true } } } });
        const names = await lookupNames([fresh]);
        res.status(200).json(safeJson(shapePost(fresh, studentId, names)));
    } catch (error) {
        console.error('reactToPost error:', error);
        res.status(500).json({ error: 'Could not save your reaction' });
    }
};

// ---------- Staff: manage class wall ----------
const staffName = (user) => `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'SM48';

/** GET /student/wall-admin/posts?businessId=&batchId= */
exports.adminListWall = async (req, res) => {
    try {
        const scoped = await getScopedBusinessId(req.user, req.query.businessId);
        const where = {};
        if (scoped) where.businessId = Number(scoped);
        if (req.query.batchId && req.query.batchId !== 'all') where.batchId = parseInt(req.query.batchId, 10);
        const posts = await prisma.classPost.findMany({
            where,
            include: { reactions: { select: { userId: true, emoji: true } } },
            orderBy: [{ isPinned: 'desc' }, { id: 'desc' }],
            take: 100
        });
        const names = await lookupNames(posts);
        res.status(200).json(safeJson(posts.map(p => ({ ...shapePost(p, -1, names), isHidden: p.isHidden }))));
    } catch (error) {
        console.error('adminListWall error:', error);
        res.status(500).json({ error: 'Could not load posts' });
    }
};

/** POST /student/wall-admin/posts (multipart: body, batchId, businessId, linkUrl, isPinned, image) */
exports.adminCreatePost = async (req, res) => {
    try {
        const body = String(req.body?.body || '').trim();
        if (!body && !req.file) return res.status(400).json({ error: 'Write something or add a photo' });

        let businessId = req.body.businessId && req.body.businessId !== 'all' ? parseInt(req.body.businessId, 10) : null;
        const batchId = req.body.batchId && req.body.batchId !== 'all' ? parseInt(req.body.batchId, 10) : null;
        if (batchId) {
            const batch = await prisma.batch.findUnique({ where: { id: batchId }, select: { businessId: true } });
            if (!batch) return res.status(400).json({ error: 'Batch not found' });
            businessId = Number(batch.businessId);
        }
        const scoped = await getScopedBusinessId(req.user, businessId);
        if (scoped && businessId && Number(scoped) !== Number(businessId)) {
            return res.status(403).json({ error: 'You cannot post to this business' });
        }
        if (scoped && !businessId) businessId = Number(scoped);

        const post = await prisma.classPost.create({
            data: {
                body,
                image: req.file ? req.file.filename : null,
                linkUrl: req.body.linkUrl ? String(req.body.linkUrl).trim() : null,
                isPinned: req.body.isPinned === 'true' || req.body.isPinned === true,
                businessId, batchId,
                authorId: req.user?.id || req.user?.userId || null,
                authorName: staffName(req.user),
                authorRole: req.body.authorRole || req.user?.role || 'Staff'
            }
        });
        res.status(201).json(safeJson(post));
    } catch (error) {
        console.error('adminCreatePost error:', error);
        res.status(500).json({ error: 'Could not create the post' });
    }
};

/** PATCH /student/wall-admin/posts/:id { isPinned?, isHidden?, body? } */
exports.adminUpdatePost = async (req, res) => {
    try {
        const id = parseInt(req.params.id, 10);
        const data = {};
        if (typeof req.body.isPinned === 'boolean') data.isPinned = req.body.isPinned;
        if (typeof req.body.isHidden === 'boolean') data.isHidden = req.body.isHidden;
        if (typeof req.body.body === 'string') data.body = req.body.body;
        const post = await prisma.classPost.update({ where: { id }, data });
        res.status(200).json(safeJson(post));
    } catch (error) {
        res.status(500).json({ error: 'Could not update the post' });
    }
};

/** DELETE /student/wall-admin/posts/:id */
exports.adminDeletePost = async (req, res) => {
    try {
        await prisma.classPost.delete({ where: { id: parseInt(req.params.id, 10) } });
        res.status(200).json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Could not delete the post' });
    }
};

// ==========================================================================
// ANNOUNCEMENTS (existing Post table, written from AnnouncementsManager)
// ==========================================================================
/** GET /student/announcements */
exports.getAnnouncements = async (req, res) => {
    try {
        const access = await getStudentAccess(studentIdOf(req));
        const bizIds = access.businessIds.map(id => BigInt(id));
        const batchIds = access.batchIds.map(id => BigInt(id));
        const posts = await prisma.post.findMany({
            where: {
                OR: [
                    { business_id: null },
                    ...(bizIds.length ? [{ business_id: { in: bizIds }, batch_id: null }] : []),
                    ...(bizIds.length && batchIds.length ? [{ business_id: { in: bizIds }, batch_id: { in: batchIds } }] : [])
                ]
            },
            orderBy: { created_at: 'desc' },
            take: 60
        });
        const businesses = await prisma.business.findMany({ select: { id: true, name: true } });
        res.status(200).json(safeJson(posts.map(p => ({
            id: p.id, title: p.title, body: p.caption,
            image: p.image && p.image !== 'default.png' ? p.image : null,
            businessName: businesses.find(b => String(b.id) === String(p.business_id))?.name || (p.business_id ? null : 'SM48'),
            isBatchOnly: Boolean(p.batch_id),
            createdAt: p.created_at
        }))));
    } catch (error) {
        console.error('getAnnouncements error:', error);
        res.status(500).json({ error: 'Could not load announcements' });
    }
};

// ==========================================================================
// PROGRESS — attendance, marks, things to do
// ==========================================================================
/** GET /student/progress */
exports.getProgress = async (req, res) => {
    try {
        const studentId = studentIdOf(req);
        const access = await getStudentAccess(studentId);
        const now = new Date();
        const since = new Date(now.getTime() - 60 * 24 * 3600000);

        // ---- courses the student pays for (names used to match timetable rows)
        const courses = access.courseIds.length
            ? await prisma.course.findMany({ where: { id: { in: access.courseIds } }, select: { id: true, name: true } })
            : [];
        const courseNames = courses.map(c => normStr(c.name)).filter(Boolean);
        const matchesMySubject = (name) => {
            const n = normStr(name);
            if (!n || courseNames.length === 0) return true;
            return courseNames.some(cn => n.includes(cn) || cn.includes(n));
        };

        // ---- live classes held in the last 60 days for my batches
        const batchOr = access.batchIds.flatMap(b => [{ batchId: b }, { additionalBatchIds: { contains: String(b) } }]);
        const [contentLives, ttLives, myAttendance] = await Promise.all([
            batchOr.length ? prisma.content.findMany({
                where: { contentType: { in: ['live', '1'] }, date: { gte: since, lte: now }, OR: batchOr },
                select: { id: true, title: true, date: true, startTime: true, endTime: true, batchId: true }
            }) : [],
            batchOr.length ? prisma.timetable.findMany({
                where: { date: { gte: since, lte: now }, liveLink: { not: null }, OR: batchOr },
                select: { id: true, title: true, subjectName: true, date: true, startTime: true, endTime: true, batchId: true }
            }) : [],
            prisma.liveAttendance.findMany({ where: { studentId, firstJoinAt: { gte: since } }, orderBy: { firstJoinAt: 'desc' } })
        ]);

        // content lives linked to courses: keep only those linked to my courses (or not linked at all)
        const links = contentLives.length
            ? await prisma.contentCourse.findMany({ where: { content_id: { in: contentLives.map(c => c.id) } }, select: { content_id: true, course_id: true } })
            : [];
        const myCourseSet = new Set(access.courseIds.map(String));
        const held = [];
        contentLives.forEach(c => {
            const l = links.filter(x => x.content_id === c.id);
            if (l.length > 0 && !l.some(x => myCourseSet.has(String(x.course_id)))) return;
            const { start } = classStartEnd(c.date, c.startTime, c.endTime);
            if (start && start > now) return;
            held.push({ sourceType: 'content', sourceId: c.id, title: c.title, subject: null, start: start || c.date });
        });
        ttLives.forEach(t => {
            if (!matchesMySubject(t.subjectName)) return;
            const { start } = classStartEnd(t.date, t.startTime, t.endTime);
            if (start && start > now) return;
            held.push({ sourceType: 'timetable', sourceId: t.id, title: t.title, subject: t.subjectName, start: start || t.date });
        });
        const attendedKey = new Set(myAttendance.map(a => `${a.sourceType}:${a.sourceId}`));
        held.sort((a, b) => new Date(b.start) - new Date(a.start));
        const heldWithStatus = held.map(h => ({ ...h, attended: attendedKey.has(`${h.sourceType}:${h.sourceId}`) }));
        const attendedCount = heldWithStatus.filter(h => h.attended).length;

        const bySubject = {};
        heldWithStatus.forEach(h => {
            const key = h.subject || 'Live classes';
            bySubject[key] = bySubject[key] || { subject: key, held: 0, attended: 0 };
            bySubject[key].held += 1;
            if (h.attended) bySubject[key].attended += 1;
        });

        // ---- papers
        const submissions = await prisma.paperSubmission.findMany({
            where: { studentId },
            include: { paper: { select: { id: true, totalMarks: true, passMarks: true, category: true, content: { select: { id: true, title: true, date: true, batchId: true } } } } },
            orderBy: { createdAt: 'desc' },
            take: 30
        });
        const papers = submissions.map(s => {
            const total = s.paper?.totalMarks || 100;
            const graded = s.status === 'GRADED' || (s.status === 'SUBMITTED' && s.paper && s.score !== null);
            const pct = graded && total ? Math.round(((s.score || 0) / total) * 1000) / 10 : null;
            return {
                id: s.id, paperId: s.paperId, title: s.paper?.content?.title || 'Paper',
                category: s.paper?.category || null, status: s.status,
                score: graded ? s.score : null, totalMarks: total, percent: pct,
                passed: pct !== null ? (s.score || 0) >= (s.paper?.passMarks || 0) : null,
                submittedAt: s.submittedAt || s.updatedAt
            };
        });
        const gradedPcts = papers.filter(p => p.percent !== null).map(p => p.percent);

        // ---- things to do
        const submittedPaperIds = new Set(submissions.map(s => s.paperId));
        const openPapers = access.batchIds.length ? await prisma.paper.findMany({
            where: {
                content: { OR: batchOr, createdAt: { gte: new Date(now.getTime() - 45 * 24 * 3600000) } },
                id: { notIn: [...submittedPaperIds] }
            },
            select: { id: true, durationMinutes: true, scheduledStartTime: true, content: { select: { id: true, title: true, date: true } } },
            orderBy: { id: 'desc' },
            take: 8
        }) : [];

        const dues = await prisma.payment.findMany({
            where: { studentId, status: { in: [0, 2, 5] }, due_date: { not: null } },
            select: { id: true, amount: true, due_date: true, batch: { select: { name: true } } },
            orderBy: { due_date: 'asc' },
            take: 5
        }).catch(() => []);

        const tasks = [
            ...openPapers.map(p => ({ type: 'PAPER', id: `paper_${p.id}`, title: p.content?.title || 'Paper', due: p.scheduledStartTime || p.content?.date || null, meta: `${p.durationMinutes} min paper` })),
            ...dues.map(d => ({ type: 'PAYMENT', id: `pay_${d.id}`, title: `Payment · ${d.batch?.name || 'Course fee'}`, due: d.due_date, meta: d.amount ? `LKR ${Number(d.amount).toLocaleString('en-US')}` : null }))
        ].sort((a, b) => new Date(a.due || '2999-01-01') - new Date(b.due || '2999-01-01'));

        res.status(200).json(safeJson({
            attendance: {
                held: heldWithStatus.length,
                attended: attendedCount,
                rate: heldWithStatus.length ? Math.round((attendedCount / heldWithStatus.length) * 100) : null,
                bySubject: Object.values(bySubject),
                recent: heldWithStatus.slice(0, 12)
            },
            papers: {
                items: papers,
                average: gradedPcts.length ? Math.round((gradedPcts.reduce((a, b) => a + b, 0) / gradedPcts.length) * 10) / 10 : null,
                best: gradedPcts.length ? Math.max(...gradedPcts) : null,
                count: papers.length
            },
            tasks
        }));
    } catch (error) {
        console.error('getProgress error:', error);
        res.status(500).json({ error: 'Could not load progress' });
    }
};
