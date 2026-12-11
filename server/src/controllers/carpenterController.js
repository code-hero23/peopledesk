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

        const existingBefore = await prisma.carpenterRecord.findUnique({ where: { id: parseInt(id) } });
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

        // Keep linked CarpenterSiteAssignment carpenterName synced when updated in Hub
        if (carpenterName && existingBefore && carpenterName.trim().toLowerCase() !== (existingBefore.carpenterName || '').trim().toLowerCase()) {
            try {
                await prisma.$queryRawUnsafe(
                    `UPDATE "CarpenterSiteAssignment" SET "carpenterName" = $1, "updatedAt" = NOW() WHERE "carpenterRecordId" = $2`,
                    carpenterName.trim(),
                    record.id
                );
            } catch (syncErr) {
                console.warn('Sync carpenterName to CarpenterSiteAssignment failed:', syncErr.message);
            }
        }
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
        const worksheet = workbook.addWorksheet('Sheet1');

        // Exact column layout matching company carpenter ledger sheet (A..L)
        worksheet.columns = [
            { key: 'sno', width: 6 },
            { key: 'aeName', width: 15 },
            { key: 'clientName', width: 22 },
            { key: 'siteName', width: 28 },
            { key: 'carpenterName', width: 22 },
            { key: 'workOrderValue', width: 18 },
            { key: 'leoSirRate', width: 16 },
            { key: 'cookscapeRate', width: 16 },
            { key: 'advance', width: 16 },
            { key: 'balance', width: 22 },
            { key: 'status', width: 16 },
            { key: 'remarks', width: 24 }
        ];

        const thinBorder = {
            top: { style: 'thin', color: { argb: 'FF000000' } },
            left: { style: 'thin', color: { argb: 'FF000000' } },
            bottom: { style: 'thin', color: { argb: 'FF000000' } },
            right: { style: 'thin', color: { argb: 'FF000000' } }
        };

        // Row 1: Bright green banner row with "On Going Site" in Col E (5)
        const bannerRow = worksheet.addRow(['', '', '', '', 'On Going Site', '', '', '', '', '', '', '']);
        bannerRow.height = 28;
        for (let c = 1; c <= 12; c++) {
            const cell = bannerRow.getCell(c);
            cell.fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF00FF00' }
            };
            cell.font = { bold: true, color: { argb: 'FF000000' }, size: 10 };
            cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        }

        // Row 2: Column Headers (Col A blank S.No, Col K blank Status)
        const headerRow = worksheet.addRow([
            '',
            'AE NAME',
            'Client Name',
            'Site Name',
            'Carpenter Name',
            'Work Order value',
            'Leo sir Rate',
            'Cookscape Rate',
            'Advance',
            'Balance',
            '',
            'Remarks'
        ]);
        headerRow.height = 28;
        for (let c = 1; c <= 12; c++) {
            const cell = headerRow.getCell(c);
            cell.border = thinBorder;
            cell.font = { bold: true, color: { argb: 'FF000000' }, size: 10 };
            cell.alignment = {
                vertical: 'bottom',
                horizontal: (c >= 6 && c <= 7) ? 'right' : 'left',
                wrapText: true
            };
            if (c === 6 || c === 7) {
                cell.fill = {
                    type: 'pattern',
                    pattern: 'solid',
                    fgColor: { argb: 'FFF4CCCC' } // soft pink matching Work Order & Leo Sir Rate columns
                };
            }
        }

        records.forEach((record, idx) => {
            const wo = Number(record.workOrderValue) || 0;
            const leo = (record.leoSirRate != null && !isNaN(Number(record.leoSirRate)) && Number(record.leoSirRate) > 0)
                ? Number(record.leoSirRate)
                : (wo * 0.09);
            const cs = Number(record.cookscapeRate) || 0;
            const addWork = Number(record.additionalWorkPayment) || 0;
            const rework = Number(record.reworkPayment) || 0;
            const adv = Number(record.advance) || 0;
            const bal = cs + addWork - rework - adv;

            const row = worksheet.addRow([
                idx + 1,
                record.aeName || '',
                record.clientName || '',
                record.siteName || '',
                record.carpenterName || '',
                wo,
                leo,
                cs,
                adv,
                bal,
                record.status || '',
                record.remarks || ''
            ]);
            row.height = 24;

            for (let c = 1; c <= 12; c++) {
                const cell = row.getCell(c);
                cell.border = thinBorder;
                cell.alignment = {
                    vertical: 'bottom',
                    horizontal: (c === 1 || (c >= 6 && c <= 10)) ? 'right' : 'left',
                    wrapText: true
                };

                if (c === 6 || c === 7) {
                    cell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFF4CCCC' }
                    };
                }

                if (c >= 6 && c <= 10) {
                    cell.numFmt = '₹ #,##0.00;-₹ #,##0.00;"₹ 0.00"';
                    cell.font = {
                        bold: true,
                        size: 10,
                        color: { argb: (c === 10 && bal < 0) ? 'FFFF0000' : 'FF000000' }
                    };
                } else if (c === 1) {
                    cell.font = { bold: true, size: 10, color: { argb: 'FF000000' } };
                } else {
                    cell.font = { size: 10, color: { argb: 'FF000000' } };
                }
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
        const canViewAllPayments = isAdmin(req.user) || isChiefExecutive(req.user);
        const adjustments = await prisma.carpenterAdjustment.findMany({
            where: canViewAllPayments ? undefined : { type: { in: ['ADDITIONAL', 'REWORK'] } },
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
        if (!isApprover && type === 'PAYMENT') {
            return res.status(403).json({
                message: 'Carpenter Management can only request Additional Work or Rework. Regular uploaded work payments are released by COO / Admin after reviewing progress.'
            });
        }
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
