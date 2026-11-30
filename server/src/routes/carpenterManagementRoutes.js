const express = require('express');
const router = express.Router();
const {
    getAssignments,
    getAssignmentById,
    createAssignment,
    updateAssignment,
    changeCarpenter,
    deleteAssignment,
    addDailyWorkLog,
    updateDailyWorkLog,
    deleteDailyWorkLog,
    getStats,
    importProjectDetails,
    syncSystemProjects,
    clearAllData,
    seedSheetData,
    getRecentWorkLogs
} = require('../controllers/carpenterManagementController');
const { protect } = require('../middlewares/authMiddleware');
const { upload, uploadExcel } = require('../middlewares/uploadMiddleware');

router.use(protect);

router.get('/stats', getStats);
router.get('/recent-logs', getRecentWorkLogs);
router.post('/import-projects', uploadExcel.single('file'), importProjectDetails);
router.post('/sync-system-projects', syncSystemProjects);
router.post('/clear-all-data', clearAllData);
router.post('/seed-sheet-data', seedSheetData);

router.route('/assignments')
    .get(getAssignments)
    .post(createAssignment);

router.route('/assignments/:id')
    .get(getAssignmentById)
    .put(updateAssignment)
    .delete(deleteAssignment);

router.post('/assignments/:id/change-carpenter', changeCarpenter);
router.post('/assignments/:id/daily-logs', upload.array('photos', 20), addDailyWorkLog);
router.route('/daily-logs/:logId')
    .put(upload.array('photos', 20), updateDailyWorkLog)
    .delete(deleteDailyWorkLog);

module.exports = router;
