const express = require('express');
const router = express.Router();
const { 
    getCarpenterRecords, 
    createCarpenterRecord, 
    updateCarpenterRecord, 
    deleteCarpenterRecord,
    bulkDeleteCarpenterRecords,
    exportCarpenterRecords,
    getAdjustments,
    createAdjustment,
    deleteAdjustment
} = require('../controllers/carpenterController');
const { protect } = require('../middlewares/authMiddleware');

router.use(protect);

router.get('/export', exportCarpenterRecords);
router.post('/bulk-delete', bulkDeleteCarpenterRecords);

router.route('/adjustments')
    .get(getAdjustments)
    .post(createAdjustment);

router.delete('/adjustments/:id', deleteAdjustment);

router.route('/')
    .get(getCarpenterRecords)
    .post(createCarpenterRecord);

router.route('/:id')
    .put(updateCarpenterRecord)
    .delete(deleteCarpenterRecord);

module.exports = router;
