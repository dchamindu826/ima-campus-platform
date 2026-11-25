const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const studentController = require('../controllers/studentController');
const adminController = require('../controllers/adminController'); 
const databaseController = require('../controllers/databaseController');
const managerDashboardController = require('../controllers/managerDashboardController');
const leadDataCenterController = require('../controllers/leadDataCenterController');
const adminAnalyticsController = require('../controllers/adminAnalyticsController');
const { verifyToken, requireAdmin, requireStaff, requireStudentDeleteAccess } = require('../middlewares/authMiddleware');

// Setup secure image upload directory for Academic Logos & Artwork
const academicUploadDir = path.join(__dirname, '../public/uploads/academic');
if (!fs.existsSync(academicUploadDir)) {
    fs.mkdirSync(academicUploadDir, { recursive: true });
}

const academicStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, academicUploadDir),
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname) || '.png';
        cb(null, 'academic-' + uniqueSuffix + ext);
    }
});
const uploadAcademic = multer({
    storage: academicStorage,
    limits: { fileSize: 15 * 1024 * 1024 } // 15MB limit
});

// 🔒 All routes under /api/admin strictly require at least staff privileges
router.use(verifyToken);
router.use(requireStaff);

// Image Upload Endpoint (For Hero Tiles, Programme Logos, Intake Logos, Lecturer Photos)
router.post('/upload-image', uploadAcademic.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ error: 'No image file uploaded' });
    }
    const publicUrl = '/uploads/academic/' + req.file.filename;
    res.json({ success: true, url: publicUrl, filename: req.file.filename });
});

// Executive All-in-One Analytics Hub
router.get('/all-in-one-analytics', adminAnalyticsController.getExecutiveAnalytics);

// Admin Profile
router.get('/profile', adminController.getAdminProfile);

// Admin Overview
router.get('/overview', adminController.getSystemOverview);
router.get('/bento-stats', adminController.getBentoDashboardStats);
router.get('/bento-courses', adminController.getBentoCourses);

// Programmes (Courses) & Hero Tiles CRUD
router.get('/programmes', adminController.getProgrammes);
router.get('/programmes/:id', adminController.getProgrammeById);
router.post('/programmes', adminController.createProgramme);
router.put('/programmes/:id', adminController.updateProgramme);
router.delete('/programmes/:id', adminController.deleteProgramme);
router.get('/hero-tiles', adminController.getHeroTiles);
router.put('/hero-tiles', adminController.updateHeroTiles);

// Academic Years CRUD
router.get('/programmes/:programmeId/years', adminController.getProgrammeYears);
router.post('/programmes/:programmeId/years', adminController.createAcademicYear);
router.put('/years/:id', adminController.updateAcademicYear);
router.delete('/years/:id', adminController.deleteAcademicYear);

// Academic Intakes CRUD
router.get('/programmes/:programmeId/intakes', adminController.getProgrammeIntakes);
router.get('/intakes/:id', adminController.getIntakeById);
router.post('/programmes/:programmeId/intakes', adminController.createAcademicIntake);
router.put('/intakes/:id', adminController.updateAcademicIntake);
router.delete('/intakes/:id', adminController.deleteAcademicIntake);

// Academic Lecturers CRUD
router.get('/academic/lecturers', adminController.getAcademicLecturers);
router.post('/academic/lecturers', adminController.createAcademicLecturer);
router.put('/academic/lecturers/:id', adminController.updateAcademicLecturer);
router.delete('/academic/lecturers/:id', adminController.deleteAcademicLecturer);

// Academic Subjects CRUD
router.get('/intakes/:intakeId/subjects', adminController.getIntakeSubjects);
router.post('/intakes/:intakeId/subjects', adminController.createAcademicSubject);
router.put('/subjects/:id', adminController.updateAcademicSubject);
router.delete('/subjects/:id', adminController.deleteAcademicSubject);

// Academic Content Hub
router.get('/academic/content-hub/overview', adminController.getContentHubOverview);
router.get('/academic/content-hub/contents/:subjectId', adminController.getAcademicContents);
router.post('/academic/content-hub/contents', adminController.createAcademicContent);
router.put('/academic/content-hub/contents/:id', adminController.updateAcademicContent);
router.delete('/academic/content-hub/contents/:id', adminController.deleteAcademicContent);

// Academic Content Hub Folders & Subfolders
router.get('/academic/content-hub/folders/:subjectId', adminController.getAcademicFolders);
router.post('/academic/content-hub/folders', adminController.createAcademicFolder);
router.put('/academic/content-hub/folders/:id', adminController.updateAcademicFolder);
router.delete('/academic/content-hub/folders/:id', adminController.deleteAcademicFolder);

router.get('/logs', adminController.getLiveLogs);
router.post('/audit-logs', adminController.getAuditLogs);

// Lead Data Center
router.get('/lead-data-center', leadDataCenterController.getLeadDataCenterRecords);

// Manager Overview
router.get('/manager/overview', verifyToken, async (req, res) => {
  try {
      const userId = req.user?.userId || req.user?.id;
      const userRole = req.user?.role;
      const businessType = req.user?.businessType;

      const roleUpper = userRole ? userRole.toUpperCase().replace(/ /g, '_') : '';
      const isAdmin = ['SYSTEM_ADMIN', 'DIRECTOR'].includes(roleUpper);

      let matchedBusiness = null;

      if (!isAdmin) {
          const allBiz = await prisma.business.findMany();
          const userBizList = businessType ? String(businessType).split(',').map(s => s.trim().toLowerCase()).filter(Boolean) : [];

          const myBizs = allBiz.filter(biz => {
              const isManagerOf = (biz.head_manager_id && String(biz.head_manager_id) === String(userId)) ||
                                  (biz.ass_manager_id && String(biz.ass_manager_id) === String(userId));
              const matchesBizType = userBizList.some(b => 
                  b === String(biz.id) ||
                  b === biz.name.toLowerCase().trim() ||
                  biz.name.toLowerCase().trim().includes(b) ||
                  b.includes(biz.name.toLowerCase().trim())
              );
              return isManagerOf || matchesBizType;
          });

          if (myBizs.length > 0) {
              matchedBusiness = myBizs[0];
          }
      }

      if (!matchedBusiness) {
          matchedBusiness = await prisma.business.findFirst();
      }

      const safeBusiness = matchedBusiness ? JSON.parse(JSON.stringify(matchedBusiness, (key, value) => typeof value === 'bigint' ? value.toString() : value)) : null;
      res.status(200).json({ business: safeBusiness, message: "Manager overview data loaded" });
  } catch (error) {
      console.error("Manager overview error:", error);
      res.status(500).json({ error: "Failed to load manager overview" });
  }
});

router.get('/manager/dashboard-stats', managerDashboardController.getManagerDashboardOverview);

// ==========================================
// 🔥 STUDENT DATA CENTER ROUTES 🔥
// ==========================================
router.get('/students-data-center', studentController.getStudentsDataCenter);
router.get('/student-inspect/:query', studentController.inspectStudentRecords);
router.put('/students/update', studentController.updateStudentByAdmin);
router.post('/students/reset-password', studentController.resetStudentPassword);
router.post('/ghost-login', studentController.ghostLogin);
router.post('/admin-delete', requireStudentDeleteAccess, studentController.deleteStudentAccount);

// Backup
router.get('/backup', requireAdmin, adminController.downloadDatabaseBackup);

// LUMI Caller Channels API
router.get('/whatsapp-call/channels', async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            where: {
                role: {
                    in: ['COORDINATOR', 'MANAGER', 'ASS MANAGER']
                }
            },
            select: {
                id: true,
                firstName: true,
                lastName: true,
                username: true,
                role: true,
                department: true,
                businessType: true,
                agentStatus: true,
            }
        });
        res.status(200).json({ success: true, channels: users });
    } catch (error) {
        console.error('Error fetching channels', error);
        res.status(500).json({ error: error.message });
    }
});

// 🔥 Database Manager Routes 🔥
router.get('/database/:model', requireAdmin, databaseController.getAllData);
router.put('/database/:model/:id', requireAdmin, databaseController.updateRecord);
router.delete('/database/:model/:id', requireAdmin, databaseController.deleteRecord);

// 🔥 Ringtone Management Routes 🔥
const ringtoneController = require('../controllers/ringtoneController');
const ringtoneStorage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '../../storage/ringtone'));
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const uploadRingtone = multer({ storage: ringtoneStorage });

router.get('/ringtones', ringtoneController.getRingtones);
router.post('/ringtones/upload', uploadRingtone.single('ringtone'), ringtoneController.uploadRingtone);
router.post('/ringtones/assign', ringtoneController.assignRingtone);

// 🔥 LUMI AI ANALYSER & FORECASTING ROUTES 🔥
const lumiAiAnalyserController = require('../controllers/lumiAiAnalyserController');
router.post('/lumi-ai-analyser/chat', lumiAiAnalyserController.handleLumiAiChat);
router.post('/lumi-ai-analyser/forecast', lumiAiAnalyserController.generateBatchForecast);

module.exports = router;