const prisma = require('../config/prisma');
const ExcelJS = require('exceljs');

// 1. Admin helper
const isAdmin = (user) => {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    return role === 'ADMIN' || role === 'SUPER_ADMIN';
};

// 2. Chief Executive Operator helper (COO, CEO, Business Head, Chief Operational Officer, Executive Operator)
const isChiefExecutive = (user) => {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    const desig = (user.designation || '').toUpperCase();
    const email = (user.email || '').toLowerCase();

    if (role === 'BUSINESS_HEAD' || role === 'ACCOUNTS_MANAGER') return true;
    if (['COO', 'CEO', 'BH'].includes(desig)) return true;
    if (desig.includes('CHIEF') || desig.includes('OPERAT') || desig.includes('EXECUTIVE')) return true;
    if (email === 'designs.cookscape@gmail.com' || email === 'bh@cookscape.com') return true;
    return false;
};

const isCarpenterManager = (user) => {
    if (!user) return false;
    return (user.designation || '').toUpperCase().includes('CARPENTER MANAGEMENT');
};

// Carpenter Hub read/export authorized for: 1. Admin, 2. Chief Executive Operator, 3. Carpenter Management
const isAuthorized = (user) => {
    return isAdmin(user) || isChiefExecutive(user) || isCarpenterManager(user);
};

// Carpenter Hub CRUD authorized for: 1. Admin, 2. Chief Executive Operator
const canEditCarpenter = (user) => {
    return isAdmin(user) || isChiefExecutive(user);
};

// @desc    Get all carpenter records
// @route   GET /api/carpenter
// @access  Private (Admin, COO, AM)
const getCarpenterRecords = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    try {
        const records = await prisma.carpenterRecord.findMany({
            orderBy: { createdAt: 'desc' }
        });

        // Ensure dynamic consistency with the exact Excel formula:
        // 1. Leo sir Rate = 0.09 (9%) of Work Order value
        // 2. Balance = Cookscape Rate + Additional Work Payment - Rework Payment - Advance
        const computedRecords = records.map(record => {
            const wo = Number(record.workOrderValue) || 0;
            const leo = (record.leoSirRate != null && !isNaN(Number(record.leoSirRate)) && Number(record.leoSirRate) > 0)
                ? Number(record.leoSirRate)
                : (wo * 0.09);
            const cs = Number(record.cookscapeRate) || 0;
            const addWork = Number(record.additionalWorkPayment) || 0;
            const rework = Number(record.reworkPayment) || 0;
            const adv = Number(record.advance) || 0;
            const bal = cs + addWork - rework - adv;

            return {
                ...record,
                workOrderValue: wo,
                leoSirRate: leo,
                cookscapeRate: cs,
                additionalWorkPayment: addWork,
                reworkPayment: rework,
                advance: adv,
                balance: bal
            };
        });

        res.json(computedRecords);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Create a new carpenter record
// @route   POST /api/carpenter
// @access  Private (COO, AM)
const createCarpenterRecord = async (req, res) => {
    if (!canEditCarpenter(req.user)) {
        return res.status(403).json({ message: 'Not authorized to create carpenter records. Administrators have view-only access.' });
    }
    try {
        const { aeName, clientName, siteName, carpenterName, workOrderValue, cookscapeRate, additionalWorkPayment, reworkPayment, advance, remarks, status } = req.body;
        
        const woValue = parseFloat(workOrderValue) || 0;
        const csRate = parseFloat(cookscapeRate) || 0;
        const addWork = parseFloat(additionalWorkPayment) || 0;
        const rework = parseFloat(reworkPayment) || 0;
        const adv = parseFloat(advance) || 0;
        
        // Exact formulas:
        // Leo sir Rate: 0.09 of Work Order value (or custom positive value if specified)
        const leoSirRate = req.body.leoSirRate !== undefined && req.body.leoSirRate !== null && req.body.leoSirRate !== '' && parseFloat(req.body.leoSirRate) > 0
            ? parseFloat(req.body.leoSirRate)
            : (woValue * 0.09);
        // Balance: Cookscape Rate + Additional Work - Rework - Advance
        const balance = csRate + addWork - rework - adv;

        const record = await prisma.carpenterRecord.create({
            data: {
                aeName,
                clientName,
                siteName,
                carpenterName,
                workOrderValue: woValue,
                leoSirRate,
                cookscapeRate: csRate,
                additionalWorkPayment: addWork,
                reworkPayment: rework,
                advance: adv,
                balance,
                remarks,
                status
            }
        });
        res.status(201).json(record);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Update a carpenter record
// @route   PUT /api/carpenter/:id
// @access  Private (COO, AM)
const updateCarpenterRecord = async (req, res) => {
    if (!canEditCarpenter(req.user)) {
        return res.status(403).json({ message: 'Not authorized to update carpenter records. Administrators have view-only access.' });
    }
    try {
        const { id } = req.params;
        const { aeName, clientName, siteName, carpenterName, workOrderValue, cookscapeRate, additionalWorkPayment, reworkPayment, advance, remarks, status } = req.body;
        
        const woValue = parseFloat(workOrderValue) || 0;
        const csRate = parseFloat(cookscapeRate) || 0;
        const addWork = parseFloat(additionalWorkPayment) || 0;
        const rework = parseFloat(reworkPayment) || 0;
        const adv = parseFloat(advance) || 0;
        
        // Exact formulas:
        // Leo sir Rate: 0.09 of Work Order value (or custom positive value if specified)
        const leoSirRate = req.body.leoSirRate !== undefined && req.body.leoSirRate !== null && req.body.leoSirRate !== '' && parseFloat(req.body.leoSirRate) > 0
            ? parseFloat(req.body.leoSirRate)
            : (woValue * 0.09);
        // Balance: Cookscape Rate + Additional Work - Rework - Advance
        const balance = csRate + addWork - rework - adv;

        const record = await prisma.carpenterRecord.update({
            where: { id: parseInt(id) },
            data: {
                aeName,
                clientName,
                siteName,
                carpenterName,
                workOrderValue: woValue,
                leoSirRate,
                cookscapeRate: csRate,
                additionalWorkPayment: addWork,
                reworkPayment: rework,
                advance: adv,
                balance,
                remarks,
                status
            }
        });
        res.json(record);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Delete a carpenter record
// @route   DELETE /api/carpenter/:id
// @access  Private (COO, AM)
const deleteCarpenterRecord = async (req, res) => {
    if (!canEditCarpenter(req.user)) {
        return res.status(403).json({ message: 'Not authorized to delete carpenter records. Administrators have view-only access.' });
    }
    try {
        const { id } = req.params;
        await prisma.carpenterRecord.delete({
            where: { id: parseInt(id) }
        });
        res.json({ message: 'Record deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Bulk delete carpenter records
// @route   POST /api/carpenter/bulk-delete
// @access  Private (COO, AM)
const bulkDeleteCarpenterRecords = async (req, res) => {
    if (!canEditCarpenter(req.user)) {
        return res.status(403).json({ message: 'Not authorized to delete carpenter records. Administrators have view-only access.' });
    }
    try {
        const { ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ message: 'Please provide an array of record IDs to delete.' });
        }
        const parsedIds = ids.map(id => parseInt(id, 10)).filter(id => !isNaN(id));
        const result = await prisma.carpenterRecord.deleteMany({
            where: { id: { in: parsedIds } }
        });
        res.json({ message: `${result.count} record(s) deleted successfully`, deletedCount: result.count });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Export carpenter records to Excel
// @route   GET /api/carpenter/export
// @access  Private (Admin, COO, AM)
const exportCarpenterRecords = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    try {
        const records = await prisma.carpenterRecord.findMany({
            orderBy: { createdAt: 'desc' }
        });

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Carpenter Records');

        worksheet.columns = [
            { header: 'AE NAME', key: 'aeName', width: 16 },
            { header: 'Client Name', key: 'clientName', width: 28 },
            { header: 'Site Name', key: 'siteName', width: 36 },
            { header: 'Carpenter Name', key: 'carpenterName', width: 22 },
            { header: 'Work Order value', key: 'workOrderValue', width: 20 },
            { header: 'Leo sir Rate', key: 'leoSirRate', width: 18 },
            { header: 'Cookscape Rate', key: 'cookscapeRate', width: 18 },
            { header: 'Advance', key: 'advance', width: 16 },
            { header: 'Balance', key: 'balance', width: 16 },
            { header: 'Status', key: 'status', width: 20 },
            { header: 'Remarks', key: 'remarks', width: 32 }
        ];

        records.forEach(record => {
            const wo = Number(record.workOrderValue) || 0;
            const leo = (record.leoSirRate != null && !isNaN(Number(record.leoSirRate)) && Number(record.leoSirRate) > 0)
                ? Number(record.leoSirRate)
                : (wo * 0.09);
            const cs = Number(record.cookscapeRate) || 0;
            const adv = Number(record.advance) || 0;
            const bal = cs - adv;

            const row = worksheet.addRow({
                aeName: record.aeName || '',
                clientName: record.clientName || '',
                siteName: record.siteName || '',
                carpenterName: record.carpenterName || '',
                workOrderValue: wo,
                leoSirRate: leo,
                cookscapeRate: cs,
                advance: adv,
                balance: bal,
                status: record.status || '',
                remarks: record.remarks || ''
            });

            // Currency formatting for financial columns
            [5, 6, 7, 8, 9].forEach(colIndex => {
                const cell = row.getCell(colIndex);
                cell.numFmt = '₹#,##0.00;[Red]-₹#,##0.00;"₹0.00"';
            });
        });

        // Styling the header row to match user's Excel sheet
        const headerRow = worksheet.getRow(1);
        headerRow.height = 24;
        headerRow.eachCell((cell, colNumber) => {
            cell.font = { bold: true, color: { argb: 'FF1F2937' }, size: 10 };
            cell.alignment = { vertical: 'middle', horizontal: colNumber >= 5 && colNumber <= 9 ? 'right' : 'left' };
            // Financial columns 5-9 get soft rose/pink background matching the screenshot
            if (colNumber >= 5 && colNumber <= 9) {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFFCE8E6' } // soft pink/salmon
                };
            } else {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFF3F4F6' } // soft slate gray
                };
            }
        });

        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', 'attachment; filename=CarpenterRecords.xlsx');

        await workbook.xlsx.write(res);
        res.end();
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Get all carpenter adjustments (Additional Work & Rework)
// @route   GET /api/carpenter/adjustments
// @access  Private (Admin, COO, AM)
const getAdjustments = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    try {
        const adjustments = await prisma.carpenterAdjustment.findMany({
            include: {
                carpenterRecord: {
                    select: {
                        id: true,
                        clientName: true,
                        siteName: true,
                        carpenterName: true,
                        aeName: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(adjustments);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

const syncRecordAdjustments = async (carpenterRecordId) => {
    const record = await prisma.carpenterRecord.findUnique({
        where: { id: carpenterRecordId },
        include: { adjustments: true }
    });
    if (!record) return null;

    const addWork = record.adjustments
        .filter(a => a.type === 'ADDITIONAL' && a.status === 'APPROVED')
        .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    const rework = record.adjustments
        .filter(a => a.type === 'REWORK' && a.status === 'APPROVED')
        .reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
    const cs = Number(record.cookscapeRate) || 0;
    const adv = Number(record.advance) || 0;
    const bal = cs + addWork - rework - adv;

    return prisma.carpenterRecord.update({
        where: { id: carpenterRecordId },
        data: {
            additionalWorkPayment: addWork,
            reworkPayment: rework,
            balance: bal
        }
    });
};

const applyPaymentToRecord = async (recordId, deltaAmount) => {
    const rec = await prisma.carpenterRecord.findUnique({ where: { id: recordId } });
    if (!rec) return null;
    const newAdv = Math.max(0, (Number(rec.advance) || 0) + (Number(deltaAmount) || 0));
    const newBal = (Number(rec.cookscapeRate) || 0) + (Number(rec.additionalWorkPayment) || 0) - (Number(rec.reworkPayment) || 0) - newAdv;
    return prisma.carpenterRecord.update({
        where: { id: rec.id },
        data: { advance: newAdv, balance: newBal }
    });
};

// @desc    Create a carpenter adjustment (Additional Work, Rework, or Payment)
// @route   POST /api/carpenter/adjustments
// @access  Private (Admin, COO, Carpenter Management)
const createAdjustment = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized to add adjustments.' });
    }
    try {
        const { carpenterRecordId, type, employeeCount, reason, amount, paymentMethod } = req.body;
        const recordId = parseInt(carpenterRecordId, 10);
        const amt = parseFloat(amount) || 0;
        const empCount = parseInt(employeeCount, 10) || 1;

        if (!recordId || !['ADDITIONAL', 'REWORK', 'PAYMENT'].includes(type) || amt <= 0) {
            return res.status(400).json({ message: 'Valid site record, type (ADDITIONAL/REWORK/PAYMENT), and positive amount are required.' });
        }

        const isApprover = isAdmin(req.user) || isChiefExecutive(req.user);
        const adjustment = await prisma.carpenterAdjustment.create({
            data: {
                carpenterRecordId: recordId,
                type,
                employeeCount: type === 'ADDITIONAL' ? empCount : 1,
                reason: reason || '',
                amount: amt,
                paymentMethod: isApprover ? (paymentMethod || null) : null,
                status: isApprover ? 'APPROVED' : 'PENDING',
                requestedBy: req.user?.name || req.user?.email || 'Employee',
                approvedBy: isApprover ? (req.user?.name || 'Admin/COO') : null
            },
            include: {
                carpenterRecord: {
                    select: {
                        id: true,
                        clientName: true,
                        siteName: true,
                        carpenterName: true,
                        aeName: true
                    }
                }
            }
        });

        if (isApprover && type === 'PAYMENT') {
            await applyPaymentToRecord(recordId, amt);
        } else {
            await syncRecordAdjustments(recordId);
        }
        res.status(201).json(adjustment);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Delete a carpenter adjustment
// @route   DELETE /api/carpenter/adjustments/:id
// @access  Private (COO, AM)
const deleteAdjustment = async (req, res) => {
    if (!canEditCarpenter(req.user)) {
        return res.status(403).json({ message: 'Not authorized to delete adjustments.' });
    }
    try {
        const id = parseInt(req.params.id, 10);
        const existing = await prisma.carpenterAdjustment.findUnique({ where: { id } });
        if (!existing) {
            return res.status(404).json({ message: 'Adjustment not found' });
        }
        await prisma.carpenterAdjustment.delete({ where: { id } });
        if (existing.type === 'PAYMENT' && existing.status === 'APPROVED') {
            await applyPaymentToRecord(existing.carpenterRecordId, -existing.amount);
        } else {
            await syncRecordAdjustments(existing.carpenterRecordId);
        }
        res.json({ message: 'Adjustment deleted successfully' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Approve a pending carpenter adjustment (Admin / COO only)
// @route   PUT /api/carpenter/adjustments/:id/approve
// @access  Private (Admin, COO)
const approveAdjustment = async (req, res) => {
    if (!isAdmin(req.user) && !isChiefExecutive(req.user)) {
        return res.status(403).json({ message: 'Only Admin or COO can approve adjustments.' });
    }
    try {
        const id = parseInt(req.params.id, 10);
        const { paymentMethod } = req.body || {};
        const existing = await prisma.carpenterAdjustment.findUnique({ where: { id } });
        if (!existing) {
            return res.status(404).json({ message: 'Adjustment not found' });
        }
        const updated = await prisma.carpenterAdjustment.update({
            where: { id },
            data: {
                status: 'APPROVED',
                paymentMethod: paymentMethod || existing.paymentMethod || null,
                approvedBy: req.user?.name || req.user?.email || 'Admin/COO'
            }
        });
        if (updated.type === 'PAYMENT' && existing.status !== 'APPROVED') {
            await applyPaymentToRecord(updated.carpenterRecordId, updated.amount);
        } else {
            await syncRecordAdjustments(updated.carpenterRecordId);
        }
        res.json(updated);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

// @desc    Reject a pending carpenter adjustment (Admin / COO only)
// @route   PUT /api/carpenter/adjustments/:id/reject
// @access  Private (Admin, COO)
const rejectAdjustment = async (req, res) => {
    if (!isAdmin(req.user) && !isChiefExecutive(req.user)) {
        return res.status(403).json({ message: 'Only Admin or COO can reject adjustments.' });
    }
    try {
        const id = parseInt(req.params.id, 10);
        const updated = await prisma.carpenterAdjustment.update({
            where: { id },
            data: {
                status: 'REJECTED',
                approvedBy: req.user?.name || req.user?.email || 'Admin/COO'
            }
        });
        await syncRecordAdjustments(updated.carpenterRecordId);
        res.json(updated);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error', error: error.message });
    }
};

module.exports = {
    getCarpenterRecords,
    createCarpenterRecord,
    updateCarpenterRecord,
    deleteCarpenterRecord,
    bulkDeleteCarpenterRecords,
    exportCarpenterRecords,
    getAdjustments,
    createAdjustment,
    deleteAdjustment,
    approveAdjustment,
    rejectAdjustment
};
