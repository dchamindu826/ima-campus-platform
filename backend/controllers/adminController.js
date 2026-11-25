const mysqldump = require('mysqldump');
const fs = require('fs');
const path = require('path');

// ==========================================
// FULL SQL DATABASE BACKUP
// ==========================================
exports.downloadDatabaseBackup = async (req, res) => {
    try {
        const BACKUP_DIR = path.join(__dirname, '../backups');
        if (!fs.existsSync(BACKUP_DIR)) {
            return res.status(404).json({ error: "No automated backups found yet." });
        }

        const files = fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.sql'));
        if (files.length === 0) {
            return res.status(404).json({ error: "No automated backups found yet." });
        }

        // Get the latest backup
        const latestBackup = files.sort().reverse()[0];
        const dumpPath = path.join(BACKUP_DIR, latestBackup);

        res.download(dumpPath, latestBackup, (err) => {
            if (err) console.error("Backup download error:", err);
        });
    } catch (error) {
        console.error("Database backup failed:", error);
        res.status(500).json({ error: "Failed to download database backup" });
    }
};

const os = require('os');
const { exec } = require('child_process');

function readTail(filePath, maxBytes = 64 * 1024, maxLines = 35) {
    if (!fs.existsSync(filePath)) return "";
    try {
        const stat = fs.statSync(filePath);
        if (stat.size === 0) return "";
        const bytesToRead = Math.min(stat.size, maxBytes);
        const buffer = Buffer.alloc(bytesToRead);
        const fd = fs.openSync(filePath, 'r');
        fs.readSync(fd, buffer, 0, bytesToRead, stat.size - bytesToRead);
        fs.closeSync(fd);
        const text = buffer.toString('utf8');
        const lines = text.split('\n');
        return lines.slice(-maxLines).join('\n');
    } catch (err) {
        console.error(`Error tailing file ${filePath}:`, err);
        return "";
    }
}

exports.getSystemOverview = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();

        // Safe fetch of simple stats
        const paymentsCount = await prisma.payment.count();
        const leadsCount = await prisma.lead.count();
        const usersCount = await prisma.user.count();

        // Calculate simple server stats
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMemPct = Math.round(((totalMem - freeMem) / totalMem) * 100);
        
        // Simple CPU load average (1 minute)
        const loadAvg = os.loadavg()[0];
        const cpuCount = os.cpus().length;
        const cpuLoadPct = Math.round((loadAvg / cpuCount) * 100);

        // Calculate recent errors from PM2 error log safely
        let recentErrorsCount = 0;
        try {
            const errPath = path.join(os.homedir(), '.pm2/logs/ima-backend-error.log');
            if (fs.existsSync(errPath)) {
                const tailContent = readTail(errPath, 128 * 1024, 100);
                recentErrorsCount = tailContent.split('\n').filter(line => line.toLowerCase().includes('error')).length;
            }
        } catch(e) {
            console.error("Failed to read error logs for overview", e);
        }

        res.json({
            grossRevenue: paymentsCount * 1000, // Dummy calc for visual
            verifiedSales: paymentsCount,
            pendingSync: 0,
            failed: recentErrorsCount,
            pieData: [
                { name: 'Verified', value: paymentsCount || 100 },
                { name: 'Pending', value: 45 },
                { name: 'Failed', value: 12 }
            ],
            barData: [
                { name: 'Courses', revenue: 450000 }
            ],
            services: [
                { name: "Live API Server", status: "LIVE", totalLeads: leadsCount, healthScore: 100 },
                { name: "Database Nodes", status: "LIVE", totalLeads: usersCount, healthScore: 100 }
            ],
            serverHealth: {
                cpuUsage: Math.min(cpuLoadPct, 100),
                ramUsage: usedMemPct
            }
        });
    } catch (err) {
        res.status(500).json({ error: "Failed to load overview data" });
    }
};

exports.getLiveLogs = (req, res) => {
    // Tail the last 35 lines of PM2 backend logs safely without loading large files into memory
    const logPath = path.join(os.homedir(), '.pm2/logs/ima-backend-out.log');
    const errPath = path.join(os.homedir(), '.pm2/logs/ima-backend-error.log');
    
    let combinedLogs = "";

    try {
        const outLogs = readTail(logPath, 64 * 1024, 30);
        if (outLogs) {
            combinedLogs += "=== STANDARD OUTPUT ===\n" + outLogs + "\n";
        }
        const errLogs = readTail(errPath, 64 * 1024, 30);
        if (errLogs) {
            combinedLogs += "=== ERROR OUTPUT ===\n" + errLogs + "\n";
        }
        res.send(combinedLogs || "No logs available.");
    } catch (e) {
        console.error("getLiveLogs error:", e);
        res.status(500).send("Error reading logs");
    }
};
// ==========================================
// SYSTEM AUDIT LOGS
// ==========================================
exports.getAuditLogs = async (req, res) => {
    try {
        const { password, page = 1, limit = 50 } = req.body;
        
        // Security checks
        const userRole = (req.user?.role || req.query.loggedUserRole || '').toUpperCase();
        if (userRole !== 'SYSTEM_ADMIN') {
            return res.status(403).json({ error: "Access Denied: Requires SYSTEM_ADMIN role." });
        }
        
        if (password !== 'IMAAT@2026') {
            return res.status(401).json({ error: "Incorrect Security Password." });
        }

        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();

        const offset = (page - 1) * limit;

        const logs = await prisma.systemAuditLog.findMany({
            orderBy: { id: 'desc' },
            take: parseInt(limit),
            skip: offset,
            include: {
                user: {
                    select: { firstName: true, lastName: true, phone: true }
                }
            }
        });

        // Instant row count estimate from information_schema to avoid 19M row table scan
        const countResult = await prisma.$queryRaw`SELECT table_rows AS cnt FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'SystemAuditLog'`;
        const totalLogs = Number(countResult[0]?.cnt || 0);

        res.status(200).json({
            logs,
            totalPages: Math.ceil(totalLogs / limit),
            currentPage: parseInt(page),
            totalLogs
        });
    } catch (error) {
        console.error("Audit log fetch error:", error);
        res.status(500).json({ error: "Failed to fetch audit logs" });
    }
};

exports.getAdminProfile = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const userId = req.user.id || req.user.userId;
        if (!req.user || !userId) {
            return res.status(401).json({ error: "Unauthorized" });
        }

        const profile = await prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                role: true,
                agentStatus: true,
            }
        });

        if (!profile) {
            return res.status(404).json({ error: "Profile not found" });
        }

        res.status(200).json({ success: true, profile });
    } catch (error) {
        console.error("Failed to fetch admin profile:", error);
        res.status(500).json({ error: "Failed to load admin profile" });
    }
};

exports.getBentoDashboardStats = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();

        const [
            totalStudents,
            totalStaff,
            totalCourses,
            totalPayments,
            todayClassesCount,
            pendingTasksCount,
            approvedPayments
        ] = await Promise.all([
            prisma.user.count({ where: { role: 'STUDENT' } }),
            prisma.user.count({ where: { role: { not: 'STUDENT' } } }),
            prisma.course.count(),
            prisma.payment.count(),
            prisma.physicalTimetable ? prisma.physicalTimetable.count().catch(() => 0) : 0,
            prisma.systemTask ? prisma.systemTask.count({ where: { status: { not: 'COMPLETED' } } }).catch(() => 0) : 0,
            prisma.payment.findMany({
                where: { status: 1 },
                select: { amount: true, created_at: true }
            })
        ]);

        const totalCollectedNum = approvedPayments.reduce((acc, p) => acc + (p.amount || 0), 0);

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const currentMonthIdx = new Date().getMonth();
        const currentMonthName = monthNames[currentMonthIdx];

        const last6Months = [];
        for (let i = 5; i >= 0; i--) {
            const d = new Date();
            d.setMonth(d.getMonth() - i);
            const mIdx = d.getMonth();
            const mYear = d.getFullYear();
            const mName = monthNames[mIdx];

            const sum = approvedPayments
                .filter(p => {
                    const pd = new Date(p.created_at);
                    return pd.getMonth() === mIdx && pd.getFullYear() === mYear;
                })
                .reduce((acc, p) => acc + (p.amount || 0), 0);

            last6Months.push({
                month: mName,
                amount: sum.toFixed(2),
                isCurrent: i === 0,
                heightPct: sum > 0 ? Math.min(100, Math.max(15, Math.round((sum / 10000) * 100))) : 4
            });
        }

        res.json({
            success: true,
            totalStudents,
            totalStaff,
            totalCourses,
            totalPayments,
            todayClassesCount: todayClassesCount || 0,
            pendingTasksCount: pendingTasksCount || 0,
            totalCollected: totalCollectedNum.toLocaleString('en-US', { minimumFractionDigits: 2 }),
            collectionPct: totalCollectedNum > 0 ? Math.min(100, Math.round((totalCollectedNum / 10000000) * 100)) : 0,
            currentMonthName,
            last6Months,
            todayClasses: []
        });
    } catch (err) {
        console.error("Bento stats error:", err);
        res.status(500).json({ error: "Failed to load dashboard stats" });
    }
};

exports.getBentoCourses = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();

        const courses = await prisma.course.findMany({
            orderBy: { id: 'asc' },
            select: {
                id: true,
                name: true,
                code: true,
                stream: true,
                price: true,
                lecturerName: true,
                description: true,
                logo: true,
                createdAt: true
            }
        });

        res.json({ success: true, courses });
    } catch (err) {
        console.error("Bento courses error:", err);
        res.status(500).json({ error: "Failed to load courses" });
    }
};

// Ensure permanent default core programmes (38: Maths, 39: Bio) always exist in DB
async function ensureDefaultProgrammes(prisma) {
    try {
        await prisma.$executeRawUnsafe(`
            INSERT INTO Course (id, name, stream, code, price, description, logo, itemOrder, courseType, isDiscountExcluded)
            VALUES 
            (38, 'Combined Mathematics', 'maths', 'SM-MATH', 4500, 'Advanced Pure Mathematics, Applied Mechanics, Calculus & Coordinate Geometry. Specially structured for Engineering faculty aspirants.', '📐', 1, 1, 0),
            (39, 'Biology & Medical Science', 'bio', 'SM-BIOL', 4500, 'Cell Biology, Genetics, Plant & Animal Physiology, Ecology & Biochemistry. Structured with clinical medical orientation for MBBS aspirations.', '🩺', 2, 1, 0)
            ON DUPLICATE KEY UPDATE 
            name = VALUES(name),
            stream = VALUES(stream);
        `);
    } catch (e) {
        console.warn("ensureDefaultProgrammes note:", e.message);
    }
}

exports.getProgrammes = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();

        await ensureDefaultProgrammes(prisma);

        const programmes = await prisma.course.findMany({
            orderBy: { id: 'asc' },
            select: {
                id: true,
                name: true,
                code: true,
                stream: true,
                price: true,
                lecturerName: true,
                description: true,
                logo: true,
                createdAt: true
            }
        });

        res.json({ success: true, programmes });
    } catch (err) {
        console.error("Get programmes error:", err);
        res.status(500).json({ error: "Failed to load programmes" });
    }
};

exports.createProgramme = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const { name, code, stream, price, lecturerName, description, logo } = req.body;

        if (!name) {
            return res.status(400).json({ error: "Programme name is required" });
        }

        const programme = await prisma.course.create({
            data: {
                name,
                code: code || null,
                stream: stream || 'general',
                price: price ? parseFloat(price) : 0,
                lecturerName: lecturerName || null,
                description: description || null,
                logo: logo || '🎓'
            }
        });

        res.status(201).json({ success: true, programme });
    } catch (err) {
        console.error("Create programme error:", err);
        res.status(500).json({ error: "Failed to create programme" });
    }
};

exports.updateProgramme = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const { id } = req.params;
        const { name, code, stream, price, lecturerName, description, logo } = req.body;

        const programme = await prisma.course.update({
            where: { id: parseInt(id, 10) },
            data: {
                name,
                code: code !== undefined ? code : undefined,
                stream: stream !== undefined ? stream : undefined,
                price: price !== undefined ? parseFloat(price) : undefined,
                lecturerName: lecturerName !== undefined ? lecturerName : undefined,
                description: description !== undefined ? description : undefined,
                logo: logo !== undefined ? logo : undefined
            }
        });

        res.json({ success: true, programme });
    } catch (err) {
        console.error("Update programme error:", err);
        res.status(500).json({ error: "Failed to update programme" });
    }
};

exports.deleteProgramme = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const idNum = parseInt(req.params.id, 10);

        // Core programmes (38: Maths, 39: Bio) are permanent defaults and cannot be deleted
        if (idNum === 38 || idNum === 39) {
            return res.status(400).json({
                error: "Combined Mathematics and Biology & Medical Science are permanent core programmes and cannot be deleted."
            });
        }

        await prisma.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 0;");
        await prisma.course.delete({
            where: { id: idNum }
        });
        await prisma.$executeRawUnsafe("SET FOREIGN_KEY_CHECKS = 1;");

        res.json({ success: true, message: "Programme deleted successfully" });
    } catch (err) {
        console.error("Delete programme error:", err);
        res.status(500).json({ error: "Failed to delete programme" });
    }
};

exports.getHeroTiles = async (req, res) => {
    try {
        const fs = require('fs');
        const path = require('path');
        const configPath = path.join(__dirname, '../storage/hero-tiles-config.json');

        if (fs.existsSync(configPath)) {
            const data = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            return res.json({ success: true, tiles: data });
        }

        res.json({ success: true, tiles: {} });
    } catch (err) {
        console.error("Get hero tiles error:", err);
        res.status(500).json({ error: "Failed to load hero tiles" });
    }
};

exports.updateHeroTiles = async (req, res) => {
    try {
        const fs = require('fs');
        const path = require('path');
        const configPath = path.join(__dirname, '../storage/hero-tiles-config.json');

        const { tiles } = req.body;
        if (!tiles) {
            return res.status(400).json({ error: "Tiles data is required" });
        }

        fs.writeFileSync(configPath, JSON.stringify(tiles, null, 2), 'utf8');
        res.json({ success: true, tiles });
    } catch (err) {
        console.error("Update hero tiles error:", err);
        res.status(500).json({ error: "Failed to update hero tiles" });
    }
};

// ==============================================================
// ACADEMIC HIERARCHY: PROGRAMMES, YEARS, INTAKES, SUBJECTS & LECTURERS
// ==============================================================

// Get single programme with its years and intakes
exports.getProgrammeById = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        let id = parseInt(req.params.id, 10);

        // Ensure default core programmes are always present
        await ensureDefaultProgrammes(prisma);

        if (isNaN(id)) {
            const slug = String(req.params.id).toLowerCase();
            if (slug.includes('math')) id = 38;
            else if (slug.includes('bio')) id = 39;
        }

        let programme = await prisma.course.findUnique({
            where: { id }
        });

        if (!programme) {
            return res.status(404).json({ error: 'Programme not found' });
        }

        const years = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicYear WHERE programmeId = ? ORDER BY id ASC',
            id
        );

        const intakes = await prisma.$queryRawUnsafe(
            `SELECT i.*, y.title as yearTitle, y.duration as yearDuration 
             FROM AcademicIntake i 
             LEFT JOIN AcademicYear y ON i.yearId = y.id 
             WHERE i.programmeId = ? 
             ORDER BY i.id ASC`,
            id
        );

        res.json({ success: true, programme, years, intakes });
    } catch (err) {
        console.error('Get programme by id error:', err);
        res.status(500).json({ error: 'Failed to load programme details' });
    }
};

// ACADEMIC YEARS CRUD
exports.getProgrammeYears = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const programmeId = parseInt(req.params.programmeId);

        const years = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicYear WHERE programmeId = ? ORDER BY id ASC',
            programmeId
        );
        res.json({ success: true, years });
    } catch (err) {
        console.error('Get years error:', err);
        res.status(500).json({ error: 'Failed to load years' });
    }
};

exports.createAcademicYear = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const programmeId = parseInt(req.params.programmeId);
        const { title, duration, logo, note } = req.body;

        if (!title) {
            return res.status(400).json({ error: 'Title is required' });
        }

        await prisma.$executeRawUnsafe(
            'INSERT INTO AcademicYear (programmeId, title, duration, logo, note) VALUES (?, ?, ?, ?, ?)',
            programmeId,
            title,
            duration || '1 Year',
            logo || null,
            note || null
        );

        const inserted = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicYear WHERE programmeId = ? ORDER BY id DESC LIMIT 1',
            programmeId
        );

        res.json({ success: true, year: inserted[0] });
    } catch (err) {
        console.error('Create year error:', err);
        res.status(500).json({ error: 'Failed to create academic year' });
    }
};

exports.updateAcademicYear = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);
        const { title, duration, logo, note } = req.body;

        await prisma.$executeRawUnsafe(
            'UPDATE AcademicYear SET title = ?, duration = ?, logo = ?, note = ? WHERE id = ?',
            title,
            duration || '1 Year',
            logo || null,
            note || null,
            id
        );

        const updated = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicYear WHERE id = ?',
            id
        );

        res.json({ success: true, year: updated[0] });
    } catch (err) {
        console.error('Update year error:', err);
        res.status(500).json({ error: 'Failed to update academic year' });
    }
};

exports.deleteAcademicYear = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);

        await prisma.$executeRawUnsafe('UPDATE AcademicIntake SET yearId = NULL WHERE yearId = ?', id);
        await prisma.$executeRawUnsafe('DELETE FROM AcademicYear WHERE id = ?', id);

        res.json({ success: true, message: 'Academic year deleted' });
    } catch (err) {
        console.error('Delete year error:', err);
        res.status(500).json({ error: 'Failed to delete academic year' });
    }
};

// ACADEMIC INTAKES CRUD
exports.getProgrammeIntakes = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const programmeId = parseInt(req.params.programmeId);

        const intakes = await prisma.$queryRawUnsafe(
            `SELECT i.*, y.title as yearTitle, y.duration as yearDuration 
             FROM AcademicIntake i 
             LEFT JOIN AcademicYear y ON i.yearId = y.id 
             WHERE i.programmeId = ? 
             ORDER BY i.id ASC`,
            programmeId
        );

        res.json({ success: true, intakes });
    } catch (err) {
        console.error('Get intakes error:', err);
        res.status(500).json({ error: 'Failed to load intakes' });
    }
};

exports.getIntakeById = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);

        const intakeRows = await prisma.$queryRawUnsafe(
            `SELECT i.*, y.title as yearTitle, y.duration as yearDuration, c.name as programmeName, c.stream as programmeStream
             FROM AcademicIntake i 
             LEFT JOIN AcademicYear y ON i.yearId = y.id 
             LEFT JOIN Course c ON i.programmeId = c.id
             WHERE i.id = ?`,
            id
        );

        if (!intakeRows || intakeRows.length === 0) {
            return res.status(404).json({ error: 'Intake not found' });
        }

        const subjects = await prisma.$queryRawUnsafe(
            `SELECT s.*, l.name as lecturerName, l.title as lecturerTitle, l.photo as lecturerPhoto
             FROM AcademicSubject s
             LEFT JOIN AcademicLecturer l ON s.lecturerId = l.id
             WHERE s.intakeId = ?
             ORDER BY s.id ASC`,
            id
        );

        const lecturers = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicLecturer ORDER BY id ASC'
        );

        const intake = intakeRows[0];
        let parsedBundle = null;
        try {
            parsedBundle = typeof intake.bundleDetails === 'string' ? JSON.parse(intake.bundleDetails) : intake.bundleDetails;
        } catch (e) {
            parsedBundle = intake.bundleDetails ? { raw: intake.bundleDetails } : null;
        }

        let parsedInstallment = null;
        try {
            parsedInstallment = typeof intake.installmentDetails === 'string' ? JSON.parse(intake.installmentDetails) : intake.installmentDetails;
        } catch (e) {
            parsedInstallment = intake.installmentDetails ? { raw: intake.installmentDetails } : null;
        }

        let parsedPaymentGroups = [];
        try {
            parsedPaymentGroups = typeof intake.paymentGroups === 'string' ? JSON.parse(intake.paymentGroups) : (intake.paymentGroups || []);
        } catch (e) {
            parsedPaymentGroups = [];
        }

        intake.bundleConfig = parsedBundle;
        intake.installmentConfig = parsedInstallment;
        intake.paymentGroups = parsedPaymentGroups;

        subjects.forEach(s => {
            if (typeof s.paymentGroupConfig === 'string') {
                try { s.paymentGroupConfig = JSON.parse(s.paymentGroupConfig); } catch (e) { s.paymentGroupConfig = {}; }
            } else if (!s.paymentGroupConfig) {
                s.paymentGroupConfig = {};
            }
        });

        res.json({ success: true, intake, subjects, lecturers });
    } catch (err) {
        console.error('Get intake details error:', err);
        res.status(500).json({ error: 'Failed to load intake details' });
    }
};

exports.createAcademicIntake = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const programmeId = parseInt(req.params.programmeId);
        const {
            yearId,
            isCommon,
            name,
            logo,
            paymentPlan,
            classType,
            bundleOffer,
            bundleDetails,
            installmentPlan,
            installmentDetails,
            paymentGroups,
            status
        } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Intake name is required' });
        }

        const isCommonFlag = (isCommon === true || isCommon === 1 || isCommon === '1' || yearId === 'common') ? 1 : 0;
        const targetYearId = (yearId && yearId !== 'common') ? parseInt(yearId) : null;

        const bDetails = typeof bundleDetails === 'object' && bundleDetails !== null ? JSON.stringify(bundleDetails) : bundleDetails;
        const iDetails = typeof installmentDetails === 'object' && installmentDetails !== null ? JSON.stringify(installmentDetails) : installmentDetails;
        const pGroups = typeof paymentGroups === 'object' && paymentGroups !== null ? JSON.stringify(paymentGroups) : paymentGroups;

        await prisma.$executeRawUnsafe(
            `INSERT INTO AcademicIntake 
             (programmeId, yearId, isCommon, name, logo, paymentPlan, classType, bundleOffer, bundleDetails, installmentPlan, installmentDetails, paymentGroups, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            programmeId,
            targetYearId,
            isCommonFlag,
            name,
            logo || null,
            paymentPlan || 'both',
            classType || 'both',
            bundleOffer ? 1 : 0,
            bDetails || null,
            installmentPlan ? 1 : 0,
            iDetails || null,
            pGroups || null,
            status || 'active'
        );

        const inserted = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicIntake WHERE programmeId = ? ORDER BY id DESC LIMIT 1',
            programmeId
        );

        res.json({ success: true, intake: inserted[0] });
    } catch (err) {
        console.error('Create intake error:', err);
        res.status(500).json({ error: 'Failed to create intake' });
    }
};

exports.updateAcademicIntake = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);
        const {
            yearId,
            isCommon,
            name,
            logo,
            paymentPlan,
            classType,
            bundleOffer,
            bundleDetails,
            installmentPlan,
            installmentDetails,
            paymentGroups,
            status
        } = req.body;

        const existingRows = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicIntake WHERE id = ?',
            id
        );
        const existingIntake = existingRows?.[0] || {};

        const isCommonFlag = (isCommon === true || isCommon === 1 || isCommon === '1' || yearId === 'common') ? 1 : 0;
        const targetYearId = (yearId && yearId !== 'common') ? parseInt(yearId) : null;

        const bDetails = bundleDetails === undefined
            ? existingIntake.bundleDetails
            : (typeof bundleDetails === 'object' && bundleDetails !== null ? JSON.stringify(bundleDetails) : bundleDetails);
        const iDetails = installmentDetails === undefined
            ? existingIntake.installmentDetails
            : (typeof installmentDetails === 'object' && installmentDetails !== null ? JSON.stringify(installmentDetails) : installmentDetails);
        const pGroups = paymentGroups === undefined
            ? existingIntake.paymentGroups
            : (typeof paymentGroups === 'object' && paymentGroups !== null ? JSON.stringify(paymentGroups) : paymentGroups);

        await prisma.$executeRawUnsafe(
            `UPDATE AcademicIntake 
             SET yearId = ?, isCommon = ?, name = ?, logo = ?, paymentPlan = ?, classType = ?, bundleOffer = ?, bundleDetails = ?, installmentPlan = ?, installmentDetails = ?, paymentGroups = ?, status = ?
             WHERE id = ?`,
            targetYearId,
            isCommonFlag,
            name,
            logo !== undefined ? (logo || null) : existingIntake.logo,
            paymentPlan || 'both',
            classType || 'both',
            bundleOffer ? 1 : 0,
            bDetails || null,
            installmentPlan ? 1 : 0,
            iDetails || null,
            pGroups || null,
            status || 'active',
            id
        );

        const updated = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicIntake WHERE id = ?',
            id
        );

        res.json({ success: true, intake: updated[0] });
    } catch (err) {
        console.error('Update intake error:', err);
        res.status(500).json({ error: 'Failed to update intake' });
    }
};

exports.deleteAcademicIntake = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);

        await prisma.$executeRawUnsafe('DELETE FROM AcademicSubject WHERE intakeId = ?', id);
        await prisma.$executeRawUnsafe('DELETE FROM AcademicIntake WHERE id = ?', id);

        res.json({ success: true, message: 'Intake deleted' });
    } catch (err) {
        console.error('Delete intake error:', err);
        res.status(500).json({ error: 'Failed to delete intake' });
    }
};

// ACADEMIC LECTURERS CRUD
exports.getAcademicLecturers = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();

        const lecturers = await prisma.$queryRawUnsafe(
            `SELECT l.*, COUNT(s.id) as assignedSubjectsCount
             FROM AcademicLecturer l
             LEFT JOIN AcademicSubject s ON l.id = s.lecturerId
             GROUP BY l.id
             ORDER BY l.id ASC`
        );

        const cleaned = (lecturers || []).map(l => ({
            ...l,
            assignedSubjectsCount: Number(l.assignedSubjectsCount || 0)
        }));

        res.json({ success: true, lecturers: cleaned });
    } catch (err) {
        console.error('Get lecturers error:', err);
        res.status(500).json({ error: 'Failed to load lecturers' });
    }
};

exports.createAcademicLecturer = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const { name, title, photo, bio } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Lecturer name is required' });
        }

        await prisma.$executeRawUnsafe(
            'INSERT INTO AcademicLecturer (name, title, photo, bio) VALUES (?, ?, ?, ?)',
            name,
            title || null,
            photo || null,
            bio || null
        );

        const inserted = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicLecturer ORDER BY id DESC LIMIT 1'
        );

        res.json({ success: true, lecturer: inserted[0] });
    } catch (err) {
        console.error('Create lecturer error:', err);
        res.status(500).json({ error: 'Failed to create lecturer' });
    }
};

exports.updateAcademicLecturer = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);
        const { name, title, photo, bio } = req.body;

        await prisma.$executeRawUnsafe(
            'UPDATE AcademicLecturer SET name = ?, title = ?, photo = ?, bio = ? WHERE id = ?',
            name,
            title || null,
            photo || null,
            bio || null,
            id
        );

        const updated = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicLecturer WHERE id = ?',
            id
        );

        res.json({ success: true, lecturer: updated[0] });
    } catch (err) {
        console.error('Update lecturer error:', err);
        res.status(500).json({ error: 'Failed to update lecturer' });
    }
};

exports.deleteAcademicLecturer = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);

        await prisma.$executeRawUnsafe('UPDATE AcademicSubject SET lecturerId = NULL WHERE lecturerId = ?', id);
        await prisma.$executeRawUnsafe('DELETE FROM AcademicLecturer WHERE id = ?', id);

        res.json({ success: true, message: 'Lecturer deleted' });
    } catch (err) {
        console.error('Delete lecturer error:', err);
        res.status(500).json({ error: 'Failed to delete lecturer' });
    }
};

// ACADEMIC SUBJECTS CRUD
exports.getIntakeSubjects = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const intakeId = parseInt(req.params.intakeId);

        const subjects = await prisma.$queryRawUnsafe(
            `SELECT s.*, l.name as lecturerName, l.title as lecturerTitle, l.photo as lecturerPhoto
             FROM AcademicSubject s
             LEFT JOIN AcademicLecturer l ON s.lecturerId = l.id
             WHERE s.intakeId = ?
             ORDER BY s.id ASC`,
            intakeId
        );

        subjects.forEach(s => {
            if (typeof s.paymentGroupConfig === 'string') {
                try { s.paymentGroupConfig = JSON.parse(s.paymentGroupConfig); } catch (e) { s.paymentGroupConfig = {}; }
            } else if (!s.paymentGroupConfig) {
                s.paymentGroupConfig = {};
            }
        });

        res.json({ success: true, subjects });
    } catch (err) {
        console.error('Get subjects error:', err);
        res.status(500).json({ error: 'Failed to load subjects' });
    }
};

exports.createAcademicSubject = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const intakeId = parseInt(req.params.intakeId);
        const { name, code, description, type, lecturerId, paymentGroupConfig } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Subject name is required' });
        }

        const pConfig = typeof paymentGroupConfig === 'object' && paymentGroupConfig !== null ? JSON.stringify(paymentGroupConfig) : paymentGroupConfig;

        await prisma.$executeRawUnsafe(
            'INSERT INTO AcademicSubject (intakeId, name, code, description, type, lecturerId, paymentGroupConfig) VALUES (?, ?, ?, ?, ?, ?, ?)',
            intakeId,
            name,
            code || null,
            description || null,
            type || 'theory',
            lecturerId ? parseInt(lecturerId) : null,
            pConfig || null
        );

        const inserted = await prisma.$queryRawUnsafe(
            `SELECT s.*, l.name as lecturerName, l.title as lecturerTitle, l.photo as lecturerPhoto
             FROM AcademicSubject s
             LEFT JOIN AcademicLecturer l ON s.lecturerId = l.id
             WHERE s.intakeId = ?
             ORDER BY s.id DESC LIMIT 1`,
            intakeId
        );

        const subj = inserted[0];
        if (typeof subj.paymentGroupConfig === 'string') {
            try { subj.paymentGroupConfig = JSON.parse(subj.paymentGroupConfig); } catch (e) { subj.paymentGroupConfig = {}; }
        } else if (!subj.paymentGroupConfig) {
            subj.paymentGroupConfig = {};
        }

        res.json({ success: true, subject: subj });
    } catch (err) {
        console.error('Create subject error:', err);
        res.status(500).json({ error: 'Failed to create subject' });
    }
};

exports.updateAcademicSubject = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);
        const { name, code, description, type, lecturerId, paymentGroupConfig } = req.body;

        const pConfig = typeof paymentGroupConfig === 'object' && paymentGroupConfig !== null ? JSON.stringify(paymentGroupConfig) : paymentGroupConfig;

        await prisma.$executeRawUnsafe(
            'UPDATE AcademicSubject SET name = ?, code = ?, description = ?, type = ?, lecturerId = ?, paymentGroupConfig = ? WHERE id = ?',
            name,
            code || null,
            description || null,
            type || 'theory',
            lecturerId ? parseInt(lecturerId) : null,
            pConfig || null,
            id
        );

        const updated = await prisma.$queryRawUnsafe(
            `SELECT s.*, l.name as lecturerName, l.title as lecturerTitle, l.photo as lecturerPhoto
             FROM AcademicSubject s
             LEFT JOIN AcademicLecturer l ON s.lecturerId = l.id
             WHERE s.id = ?`,
            id
        );

        const subj = updated[0];
        if (typeof subj.paymentGroupConfig === 'string') {
            try { subj.paymentGroupConfig = JSON.parse(subj.paymentGroupConfig); } catch (e) { subj.paymentGroupConfig = {}; }
        } else if (!subj.paymentGroupConfig) {
            subj.paymentGroupConfig = {};
        }

        res.json({ success: true, subject: subj });
    } catch (err) {
        console.error('Update subject error:', err);
        res.status(500).json({ error: 'Failed to update subject' });
    }
};

exports.deleteAcademicSubject = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id);

        await prisma.$executeRawUnsafe('DELETE FROM AcademicSubject WHERE id = ?', id);

        res.json({ success: true, message: 'Subject deleted' });
    } catch (err) {
        console.error('Delete subject error:', err);
        res.status(500).json({ error: 'Failed to delete subject' });
    }
};

// ==============================================================
// CONTENT HUB: PROGRAMMES, INTAKES & ACADEMIC CONTENT STUDIO
// ==============================================================

exports.getContentHubOverview = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();

        await ensureDefaultProgrammes(prisma);

        const programmes = await prisma.course.findMany({
            orderBy: { id: 'asc' },
            select: {
                id: true,
                name: true,
                code: true,
                stream: true,
                logo: true,
                price: true,
                lecturerName: true,
                description: true
            }
        });

        const years = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicYear ORDER BY id ASC'
        );

        const intakes = await prisma.$queryRawUnsafe(
            `SELECT i.*, y.title as yearTitle, y.duration as yearDuration, c.name as programmeName, c.stream as programmeStream
             FROM AcademicIntake i 
             LEFT JOIN AcademicYear y ON i.yearId = y.id
             LEFT JOIN Course c ON i.programmeId = c.id
             ORDER BY i.id ASC`
        );

        const subjects = await prisma.$queryRawUnsafe(
            `SELECT s.*, l.name as lecturerName, l.photo as lecturerPhoto,
             (SELECT COUNT(*) FROM AcademicContent WHERE (subjectId = s.id OR JSON_CONTAINS(mergedTargets, JSON_OBJECT('subjectId', s.id))) AND contentType = 'recording') as recordingCount,
             (SELECT COUNT(*) FROM AcademicContent WHERE (subjectId = s.id OR JSON_CONTAINS(mergedTargets, JSON_OBJECT('subjectId', s.id))) AND contentType = 'live') as liveCount,
             (SELECT COUNT(*) FROM AcademicContent WHERE (subjectId = s.id OR JSON_CONTAINS(mergedTargets, JSON_OBJECT('subjectId', s.id))) AND contentType = 'pdf') as pdfCount,
             (SELECT COUNT(*) FROM AcademicContent WHERE (subjectId = s.id OR JSON_CONTAINS(mergedTargets, JSON_OBJECT('subjectId', s.id))) AND contentType = 'testRanking') as testCount
             FROM AcademicSubject s
             LEFT JOIN AcademicLecturer l ON s.lecturerId = l.id
             ORDER BY s.id ASC`
        );

        const safeResponse = JSON.parse(
            JSON.stringify(
                { success: true, programmes, years, intakes, subjects },
                (key, value) => (typeof value === 'bigint' ? Number(value) : value)
            )
        );

        res.json(safeResponse);
    } catch (err) {
        console.error('getContentHubOverview error:', err);
        res.status(500).json({ error: 'Failed to load Content Hub overview' });
    }
};

exports.getAcademicContents = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const { subjectId } = req.params;
        const { contentType, classType } = req.query;

        const subIdNum = parseInt(subjectId, 10);
        let query = 'SELECT * FROM AcademicContent WHERE (subjectId = ? OR JSON_CONTAINS(mergedTargets, JSON_OBJECT(\'subjectId\', ?)))';
        const params = [subIdNum, subIdNum];

        if (contentType) {
            query += ' AND contentType = ?';
            params.push(contentType);
        }
        if (classType) {
            query += ' AND classType = ?';
            params.push(classType);
        }

        query += ' ORDER BY itemOrder ASC, id DESC';

        const contents = await prisma.$queryRawUnsafe(query, ...params);
        contents.forEach(c => {
            if (typeof c.mergedTargets === 'string') {
                try { c.mergedTargets = JSON.parse(c.mergedTargets); } catch(e) { c.mergedTargets = []; }
            }
            if (typeof c.gradeBoundaries === 'string') {
                try { c.gradeBoundaries = JSON.parse(c.gradeBoundaries); } catch(e) { c.gradeBoundaries = []; }
            }
            if (typeof c.extraConfig === 'string') {
                try { c.extraConfig = JSON.parse(c.extraConfig); } catch(e) { c.extraConfig = {}; }
            }
        });
        const safeContents = JSON.parse(
            JSON.stringify({ success: true, contents }, (k, v) => (typeof v === 'bigint' ? Number(v) : v))
        );
        res.json(safeContents);
    } catch (err) {
        console.error('getAcademicContents error:', err);
        res.status(500).json({ error: 'Failed to load academic contents' });
    }
};

exports.createAcademicContent = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const b = req.body;

        if (!b.title || !b.contentType) {
            return res.status(400).json({ error: 'Title and contentType are required' });
        }

        await prisma.$executeRawUnsafe(
            `INSERT INTO AcademicContent 
             (subjectId, intakeId, programmeId, classType, contentType, title, description, fileUrl, fileName, videoUrl, youtubeUrl, vimeoUrl, zoomMeetingId, thumbnail, date, startTime, endTime, autoDeleteLink, targetFolder, folderId, testCategory, officialCandidatesCount, testFormat, executionMode, availabilityWindow, windowStartDate, windowEndDate, mcqDurationHours, mcqDurationMins, essayDurationHours, essayDurationMins, breakDurationMins, uploadBufferMins, mcqMarks, essayMarks, totalMarks, gradeBoundaries, instructions, durationMinutes, replayValidityDays, questionCount, paperTime, markingSchemeUrl, isFree, itemOrder, mergedTargets, extraConfig)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            parseInt(b.subjectId, 10),
            parseInt(b.intakeId, 10),
            parseInt(b.programmeId, 10),
            b.classType || 'theory',
            b.contentType,
            b.title,
            b.description || null,
            b.fileUrl || null,
            b.fileName || null,
            b.videoUrl || null,
            b.youtubeUrl || null,
            b.vimeoUrl || null,
            b.zoomMeetingId || null,
            b.thumbnail || null,
            b.date ? new Date(b.date) : new Date(),
            b.startTime || null,
            b.endTime || null,
            b.autoDeleteLink ? 1 : 0,
            b.targetFolder || null,
            b.folderId ? parseInt(b.folderId, 10) : null,
            b.testCategory || 'monthly',
            b.officialCandidatesCount ? parseInt(b.officialCandidatesCount, 10) : 0,
            b.testFormat || 'structure_essay',
            b.executionMode || 'flexible',
            b.availabilityWindow || 'single_day',
            b.windowStartDate ? new Date(b.windowStartDate) : null,
            b.windowEndDate ? new Date(b.windowEndDate) : null,
            b.mcqDurationHours ? parseInt(b.mcqDurationHours, 10) : 0,
            b.mcqDurationMins ? parseInt(b.mcqDurationMins, 10) : 0,
            b.essayDurationHours ? parseInt(b.essayDurationHours, 10) : 0,
            b.essayDurationMins ? parseInt(b.essayDurationMins, 10) : 0,
            b.breakDurationMins ? parseInt(b.breakDurationMins, 10) : 15,
            b.uploadBufferMins ? parseInt(b.uploadBufferMins, 10) : 5,
            b.mcqMarks ? parseInt(b.mcqMarks, 10) : 0,
            b.essayMarks ? parseInt(b.essayMarks, 10) : 0,
            b.totalMarks ? parseInt(b.totalMarks, 10) : 0,
            b.gradeBoundaries ? JSON.stringify(b.gradeBoundaries) : null,
            b.instructions || null,
            b.durationMinutes ? parseInt(b.durationMinutes, 10) : 120,
            b.replayValidityDays ? parseInt(b.replayValidityDays, 10) : 365,
            b.questionCount ? parseInt(b.questionCount, 10) : 0,
            b.paperTime ? parseInt(b.paperTime, 10) : 60,
            b.markingSchemeUrl || null,
            b.isFree ? 1 : 0,
            b.itemOrder ? parseInt(b.itemOrder, 10) : 1,
            b.mergedTargets ? JSON.stringify(b.mergedTargets) : null,
            b.extraConfig ? JSON.stringify(b.extraConfig) : null
        );

        const inserted = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicContent WHERE subjectId = ? ORDER BY id DESC LIMIT 1',
            parseInt(b.subjectId, 10)
        );

        const safeContent = JSON.parse(
            JSON.stringify(inserted[0], (k, v) => (typeof v === 'bigint' ? Number(v) : v))
        );

        res.status(201).json({ success: true, content: safeContent });
    } catch (err) {
        console.error('createAcademicContent error:', err);
        res.status(500).json({ error: 'Failed to create academic content' });
    }
};

exports.updateAcademicContent = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id, 10);
        const b = req.body;

        await prisma.$executeRawUnsafe(
            `UPDATE AcademicContent 
             SET title = ?, description = ?, fileUrl = ?, fileName = ?, videoUrl = ?, youtubeUrl = ?, vimeoUrl = ?, zoomMeetingId = ?, thumbnail = ?, date = ?, startTime = ?, endTime = ?, autoDeleteLink = ?, targetFolder = ?, folderId = ?, testCategory = ?, officialCandidatesCount = ?, testFormat = ?, executionMode = ?, availabilityWindow = ?, windowStartDate = ?, windowEndDate = ?, mcqDurationHours = ?, mcqDurationMins = ?, essayDurationHours = ?, essayDurationMins = ?, breakDurationMins = ?, uploadBufferMins = ?, mcqMarks = ?, essayMarks = ?, totalMarks = ?, gradeBoundaries = ?, instructions = ?, durationMinutes = ?, replayValidityDays = ?, questionCount = ?, paperTime = ?, markingSchemeUrl = ?, isFree = ?, itemOrder = ?, mergedTargets = ?, extraConfig = ?
             WHERE id = ?`,
            b.title,
            b.description || null,
            b.fileUrl || null,
            b.fileName || null,
            b.videoUrl || null,
            b.youtubeUrl || null,
            b.vimeoUrl || null,
            b.zoomMeetingId || null,
            b.thumbnail || null,
            b.date ? new Date(b.date) : null,
            b.startTime || null,
            b.endTime || null,
            b.autoDeleteLink ? 1 : 0,
            b.targetFolder || null,
            b.folderId ? parseInt(b.folderId, 10) : null,
            b.testCategory || 'monthly',
            b.officialCandidatesCount ? parseInt(b.officialCandidatesCount, 10) : 0,
            b.testFormat || 'structure_essay',
            b.executionMode || 'flexible',
            b.availabilityWindow || 'single_day',
            b.windowStartDate ? new Date(b.windowStartDate) : null,
            b.windowEndDate ? new Date(b.windowEndDate) : null,
            b.mcqDurationHours ? parseInt(b.mcqDurationHours, 10) : 0,
            b.mcqDurationMins ? parseInt(b.mcqDurationMins, 10) : 0,
            b.essayDurationHours ? parseInt(b.essayDurationHours, 10) : 0,
            b.essayDurationMins ? parseInt(b.essayDurationMins, 10) : 0,
            b.breakDurationMins ? parseInt(b.breakDurationMins, 10) : 15,
            b.uploadBufferMins ? parseInt(b.uploadBufferMins, 10) : 5,
            b.mcqMarks ? parseInt(b.mcqMarks, 10) : 0,
            b.essayMarks ? parseInt(b.essayMarks, 10) : 0,
            b.totalMarks ? parseInt(b.totalMarks, 10) : 0,
            b.gradeBoundaries ? JSON.stringify(b.gradeBoundaries) : null,
            b.instructions || null,
            b.durationMinutes ? parseInt(b.durationMinutes, 10) : 120,
            b.replayValidityDays ? parseInt(b.replayValidityDays, 10) : 365,
            b.questionCount ? parseInt(b.questionCount, 10) : 0,
            b.paperTime ? parseInt(b.paperTime, 10) : 60,
            b.markingSchemeUrl || null,
            b.isFree ? 1 : 0,
            b.itemOrder ? parseInt(b.itemOrder, 10) : 1,
            b.mergedTargets ? JSON.stringify(b.mergedTargets) : null,
            b.extraConfig ? JSON.stringify(b.extraConfig) : null,
            id
        );

        const updated = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicContent WHERE id = ?',
            id
        );

        const safeContent = JSON.parse(
            JSON.stringify(updated[0], (k, v) => (typeof v === 'bigint' ? Number(v) : v))
        );

        res.json({ success: true, content: safeContent });
    } catch (err) {
        console.error('updateAcademicContent error:', err);
        res.status(500).json({ error: 'Failed to update academic content' });
    }
};

exports.deleteAcademicContent = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id, 10);

        await prisma.$executeRawUnsafe('DELETE FROM AcademicContent WHERE id = ?', id);
        res.json({ success: true, message: 'Content deleted successfully' });
    } catch (err) {
        console.error('deleteAcademicContent error:', err);
        res.status(500).json({ error: 'Failed to delete academic content' });
    }
};

exports.getAcademicFolders = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const { subjectId } = req.params;
        const subIdNum = parseInt(subjectId, 10);

        const folders = await prisma.$queryRawUnsafe(
            `SELECT f.*, 
             (SELECT COUNT(*) FROM AcademicContent WHERE folderId = f.id) as contentCount,
             (SELECT COUNT(*) FROM AcademicFolder WHERE parentId = f.id) as subfolderCount
             FROM AcademicFolder f
             WHERE f.subjectId = ?
             ORDER BY f.itemOrder ASC, f.id ASC`,
            subIdNum
        );

        const safeFolders = JSON.parse(
            JSON.stringify({ success: true, folders }, (k, v) => (typeof v === 'bigint' ? Number(v) : v))
        );
        res.json(safeFolders);
    } catch (err) {
        console.error('getAcademicFolders error:', err);
        res.status(500).json({ error: 'Failed to load academic folders' });
    }
};

exports.createAcademicFolder = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const b = req.body;

        if (!b.name || !b.subjectId) {
            return res.status(400).json({ error: 'Folder name and subjectId are required' });
        }

        await prisma.$executeRawUnsafe(
            `INSERT INTO AcademicFolder (subjectId, contentType, name, color, parentId, itemOrder)
             VALUES (?, ?, ?, ?, ?, ?)`,
            parseInt(b.subjectId, 10),
            b.contentType || 'all',
            b.name,
            b.color || '#17B8AE',
            b.parentId ? parseInt(b.parentId, 10) : null,
            b.itemOrder ? parseInt(b.itemOrder, 10) : 1
        );

        const inserted = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicFolder WHERE subjectId = ? ORDER BY id DESC LIMIT 1',
            parseInt(b.subjectId, 10)
        );

        const safeFolder = JSON.parse(
            JSON.stringify(inserted[0], (k, v) => (typeof v === 'bigint' ? Number(v) : v))
        );
        res.status(201).json({ success: true, folder: safeFolder });
    } catch (err) {
        console.error('createAcademicFolder error:', err);
        res.status(500).json({ error: 'Failed to create academic folder' });
    }
};

exports.updateAcademicFolder = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id, 10);
        const b = req.body;

        await prisma.$executeRawUnsafe(
            `UPDATE AcademicFolder 
             SET name = ?, color = ?, itemOrder = ?, parentId = ?
             WHERE id = ?`,
            b.name,
            b.color || '#17B8AE',
            b.itemOrder ? parseInt(b.itemOrder, 10) : 1,
            b.parentId ? parseInt(b.parentId, 10) : null,
            id
        );

        const updated = await prisma.$queryRawUnsafe(
            'SELECT * FROM AcademicFolder WHERE id = ?',
            id
        );

        const safeFolder = JSON.parse(
            JSON.stringify(updated[0], (k, v) => (typeof v === 'bigint' ? Number(v) : v))
        );
        res.json({ success: true, folder: safeFolder });
    } catch (err) {
        console.error('updateAcademicFolder error:', err);
        res.status(500).json({ error: 'Failed to update academic folder' });
    }
};

exports.deleteAcademicFolder = async (req, res) => {
    try {
        const { PrismaClient } = require('@prisma/client');
        const prisma = new PrismaClient();
        const id = parseInt(req.params.id, 10);

        // Unlink content items inside this folder
        await prisma.$executeRawUnsafe(
            'UPDATE AcademicContent SET folderId = NULL WHERE folderId = ?',
            id
        );

        // Delete folder (subfolders cascade-delete via foreign key)
        await prisma.$executeRawUnsafe(
            'DELETE FROM AcademicFolder WHERE id = ?',
            id
        );

        res.json({ success: true });
    } catch (err) {
        console.error('deleteAcademicFolder error:', err);
        res.status(500).json({ error: 'Failed to delete academic folder' });
    }
};
