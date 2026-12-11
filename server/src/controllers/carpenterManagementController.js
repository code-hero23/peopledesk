const prisma = require('../config/prisma');
const XLSX = require('xlsx');
const fs = require('fs');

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

    if (role === 'BUSINESS_HEAD' || role === 'ACCOUNTS_MANAGER' || role === 'HR') return true;
    if (['COO', 'CEO', 'BH'].includes(desig)) return true;
    if (desig.includes('CHIEF') || desig.includes('OPERAT') || desig.includes('EXECUTIVE')) return true;
    if (email === 'designs.cookscape@gmail.com' || email === 'bh@cookscape.com') return true;
    return false;
};

// 3. Carpenter Management helper
const isVendorManagement = (user) => {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    const desig = (user.designation || '').toUpperCase();
    return desig.includes('CARPENTER MANAGEMENT') && role !== 'WALL2WALL_EMPLOYEE';
};

// Assign Site access: 1. Admin, 2. Chief Executive Operator, 3. Vendor Management (all 3 have CRUD)
const isAuthorized = (user) => {
    return isAdmin(user) || isChiefExecutive(user) || isVendorManagement(user);
};

// Carpenter Hub financial management: 1. Admin, 2. Chief Executive Operator
const canManageFinancials = (user) => {
    return isAdmin(user) || isChiefExecutive(user);
};

// Self-healing table initialization
let tablesReady = false;
const ensureTables = async () => {
    if (tablesReady) return;
    try {
        await prisma.$executeRawUnsafe(`
            CREATE TABLE IF NOT EXISTS "CarpenterSiteAssignment" (
                "id" SERIAL PRIMARY KEY,
                "siteName" TEXT NOT NULL,
                "clientName" TEXT,
                "siteAddress" TEXT,
                "carpenterName" TEXT NOT NULL,
                "carpenterPhone" TEXT,
                "assignedById" INTEGER,
                "assignedByName" TEXT,
                "startDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
                "targetDate" TIMESTAMP(3),
                "completedDate" TIMESTAMP(3),
                "scopeOfWork" TEXT,
                "progressPercentage" INTEGER NOT NULL DEFAULT 0,
                "status" TEXT NOT NULL DEFAULT 'IN_PROGRESS',
                "remarks" TEXT,
                "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
                "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await prisma.$executeRawUnsafe(`
            CREATE TABLE IF NOT EXISTS "CarpenterDailyWorkLog" (
                "id" SERIAL PRIMARY KEY,
                "assignmentId" INTEGER NOT NULL REFERENCES "CarpenterSiteAssignment"("id") ON DELETE CASCADE,
                "logDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
                "workDoneText" TEXT NOT NULL,
                "progressPercentage" INTEGER NOT NULL,
                "carpentersCount" INTEGER DEFAULT 1,
                "hoursWorked" DOUBLE PRECISION DEFAULT 8,
                "blockersOrIssues" TEXT,
                "photoUrls" JSONB DEFAULT '[]'::jsonb,
                "loggedById" INTEGER,
                "loggedByName" TEXT,
                "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
        `);

        // Safely ensure aeName & carpenterRecordId columns exist
        await prisma.$executeRawUnsafe(`
            ALTER TABLE "CarpenterSiteAssignment" ADD COLUMN IF NOT EXISTS "aeName" TEXT;
        `);
        await prisma.$executeRawUnsafe(`
            ALTER TABLE "CarpenterSiteAssignment" ADD COLUMN IF NOT EXISTS "carpenterRecordId" INTEGER;
        `);
        await prisma.$executeRawUnsafe(`
            ALTER TABLE "CarpenterSiteAssignment" ADD COLUMN IF NOT EXISTS "carpentersHistory" JSONB DEFAULT '[]'::jsonb;
        `);
        await prisma.$executeRawUnsafe(`
            ALTER TABLE "CarpenterDailyWorkLog" ADD COLUMN IF NOT EXISTS "carpenterNames" TEXT;
        `);
        await prisma.$executeRawUnsafe(`
            ALTER TABLE "CarpenterDailyWorkLog" ADD COLUMN IF NOT EXISTS "laboursCount" INTEGER DEFAULT 0;
        `);
        await prisma.$executeRawUnsafe(`
            ALTER TABLE "CarpenterDailyWorkLog" ADD COLUMN IF NOT EXISTS "remarks" TEXT;
        `);
        tablesReady = true;
    } catch (err) {
        console.error('ensureTables (CarpenterManagement) error:', err.message);
    }
};

// @desc    Get all carpenter site assignments
// @route   GET /api/carpenter-management/assignments
// @access  Private (Vendor Management, Admin, BH, COO)
const getAssignments = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized to access Carpenter Management' });
    }
    await ensureTables();
    try {
        const { search, status } = req.query;
        let query = `
            SELECT a.*,
                   COUNT(l.id)::int as "totalLogsCount",
                   MAX(l."logDate") as "latestLogDate",
                   (
                       SELECT l2."workDoneText" 
                       FROM "CarpenterDailyWorkLog" l2 
                       WHERE l2."assignmentId" = a.id 
                       ORDER BY l2."logDate" DESC, l2.id DESC 
                       LIMIT 1
                   ) as "latestWorkDone"
            FROM "CarpenterSiteAssignment" a
            LEFT JOIN "CarpenterDailyWorkLog" l ON l."assignmentId" = a.id
            WHERE 1=1
        `;

        const params = [];
        let pIndex = 1;

        if (search && search.trim()) {
            query += ` AND (a."siteName" ILIKE $${pIndex} OR a."clientName" ILIKE $${pIndex} OR a."carpenterName" ILIKE $${pIndex} OR a."siteAddress" ILIKE $${pIndex} OR a."aeName" ILIKE $${pIndex})`;
            params.push(`%${search.trim()}%`);
            pIndex++;
        }

        if (status && status !== 'ALL') {
            query += ` AND a."status" = $${pIndex}`;
            params.push(status);
            pIndex++;
        }

        query += ` GROUP BY a.id ORDER BY 
            CASE 
                WHEN a."status" = 'IN_PROGRESS' THEN 1
                WHEN a."status" = 'ASSIGNED' THEN 2
                WHEN a."status" = 'ON_HOLD' THEN 3
                ELSE 4
            END,
            a."updatedAt" DESC`;

        const assignments = await prisma.$queryRawUnsafe(query, ...params);
        res.json(assignments);
    } catch (error) {
        console.error('Failed to get assignments:', error);
        res.status(500).json({ message: 'Failed to fetch assignments', error: error.message });
    }
};

// @desc    Get single assignment with full chronological daily work logs
// @route   GET /api/carpenter-management/assignments/:id
// @access  Private
const getAssignmentById = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const id = parseInt(req.params.id);
        const assignments = await prisma.$queryRawUnsafe(`
            SELECT * FROM "CarpenterSiteAssignment" WHERE id = $1
        `, id);

        if (!assignments || assignments.length === 0) {
            return res.status(404).json({ message: 'Assignment not found' });
        }

        const logs = await prisma.$queryRawUnsafe(`
            SELECT * FROM "CarpenterDailyWorkLog" 
            WHERE "assignmentId" = $1 
            ORDER BY "logDate" ASC, id ASC
        `, id);

        res.json({
            assignment: assignments[0],
            dailyLogs: logs
        });
    } catch (error) {
        console.error('Failed to get assignment by ID:', error);
        res.status(500).json({ message: 'Failed to fetch assignment details', error: error.message });
    }
};

// @desc    Assign carpenter to site
// @route   POST /api/carpenter-management/assignments
// @access  Private (Vendor Management, Admin, BH)
const createAssignment = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const {
            siteName,
            clientName,
            aeName,
            siteAddress,
            carpenterName,
            carpenterPhone,
            startDate,
            targetDate,
            scopeOfWork,
            initialProgress,
            initialWorkDone,
            status,
            remarks,
            carpenterRecordId
        } = req.body;

        const unifiedName = (siteName || clientName || '').trim();
        if (!unifiedName || !carpenterName) {
            return res.status(400).json({ message: 'Client / Project name and Carpenter name are required' });
        }

        const parsedStartDate = startDate ? new Date(startDate) : new Date();
        const parsedTargetDate = targetDate ? new Date(targetDate) : null;
        const initialProg = Math.min(100, Math.max(0, parseInt(initialProgress, 10) || 0));
        const finalStatus = status || (initialProg >= 100 ? 'COMPLETED' : 'IN_PROGRESS');

        let linkedHubId = carpenterRecordId ? parseInt(carpenterRecordId, 10) : null;

        // If a workOrderValue was provided and no hub record linked yet, auto-create the Carpenter Hub ledger record!
        const rawWO = req.body.workOrderValue;
        if (!linkedHubId && rawWO !== undefined && rawWO !== null && rawWO !== '') {
            const valNum = parseFloat(String(rawWO).replace(/[^0-9.-]/g, ''));
            if (!isNaN(valNum) && valNum > 0) {
                try {
                    // Exact formulas: Leo sir Rate is 0.09 (9%) of Work Order value
                    const leo = req.body.leoSirRate !== undefined && req.body.leoSirRate !== null && req.body.leoSirRate !== '' && parseFloat(req.body.leoSirRate) > 0
                        ? parseFloat(req.body.leoSirRate)
                        : (valNum * 0.09);
                    // Cookscape Rate is the agreed carpenter labour contract rate (defaults to 9% labour benchmark)
                    const csRate = req.body.cookscapeRate !== undefined && req.body.cookscapeRate !== null && req.body.cookscapeRate !== ''
                        ? parseFloat(req.body.cookscapeRate)
                        : leo;
                    const adv = req.body.advance ? parseFloat(req.body.advance) : 0;
                    // Balance is Cookscape Rate - Advance
                    const bal = csRate - adv;

                    const hubRec = await prisma.carpenterRecord.create({
                        data: {
                            aeName: aeName || '',
                            clientName: unifiedName,
                            siteName: siteAddress || unifiedName,
                            carpenterName: carpenterName,
                            workOrderValue: valNum,
                            leoSirRate: leo,
                            cookscapeRate: csRate,
                            advance: adv,
                            balance: bal,
                            status: initialProg >= 100 ? 'Completed' : (initialProg >= 85 ? 'On process-90%' : (initialProg >= 40 ? 'On process-50%' : 'Pending')),
                            remarks: remarks || `Auto-created from Site Assignment`
                        }
                    });
                    linkedHubId = hubRec.id;
                } catch (hErr) {
                    console.warn('Auto-create Hub record on site assign failed:', hErr.message);
                }
            }
        }

        const initialHistory = [{
            carpenterName: carpenterName.trim(),
            carpenterPhone: (carpenterPhone || '').trim(),
            startDate: parsedStartDate,
            endDate: null,
            status: 'ACTIVE',
            assignedByName: req.user.name,
            assignedAt: new Date()
        }];

        const inserted = await prisma.$queryRawUnsafe(`
            INSERT INTO "CarpenterSiteAssignment" (
                "siteName", "clientName", "aeName", "siteAddress", "carpenterName", "carpenterPhone",
                "assignedById", "assignedByName", "startDate", "targetDate", "scopeOfWork",
                "progressPercentage", "status", "remarks", "carpenterRecordId", "carpentersHistory", "createdAt", "updatedAt"
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16::jsonb, NOW(), NOW())
            RETURNING *
        `, 
            unifiedName, 
            unifiedName, 
            aeName || '', 
            siteAddress || '', 
            carpenterName, 
            carpenterPhone || '', 
            req.user.id, 
            req.user.name, 
            parsedStartDate, 
            parsedTargetDate, 
            scopeOfWork || '', 
            initialProg, 
            finalStatus, 
            remarks || '',
            linkedHubId,
            JSON.stringify(initialHistory)
        );

        const newAssignment = inserted[0];

        // If an initial work log was provided, log it as Day 1
        if (initialWorkDone && initialWorkDone.trim()) {
            await prisma.$queryRawUnsafe(`
                INSERT INTO "CarpenterDailyWorkLog" (
                    "assignmentId", "logDate", "workDoneText", "progressPercentage",
                    "carpentersCount", "hoursWorked", "blockersOrIssues", "photoUrls",
                    "loggedById", "loggedByName", "createdAt"
                )
                VALUES ($1, $2, $3, $4, 1, 8, '', '[]'::jsonb, $5, $6, NOW())
            `, newAssignment.id, parsedStartDate, initialWorkDone.trim(), initialProg, req.user.id, req.user.name);
        }

        res.status(201).json(newAssignment);
    } catch (error) {
        console.error('Failed to create carpenter site assignment:', error);
        res.status(500).json({ message: 'Failed to assign carpenter to site', error: error.message });
    }
};

// @desc    Update carpenter site assignment
// @route   PUT /api/carpenter-management/assignments/:id
// @access  Private
const updateAssignment = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const id = parseInt(req.params.id);
        const {
            siteName,
            clientName,
            aeName,
            siteAddress,
            carpenterName,
            carpenterPhone,
            startDate,
            targetDate,
            completedDate,
            scopeOfWork,
            progressPercentage,
            status,
            remarks,
            carpenterRecordId
        } = req.body;

        const existing = await prisma.$queryRawUnsafe(`SELECT * FROM "CarpenterSiteAssignment" WHERE id = $1`, id);
        if (!existing || existing.length === 0) {
            return res.status(404).json({ message: 'Assignment not found' });
        }

        const cur = existing[0];
        const unifiedName = siteName !== undefined ? siteName : clientName;
        const finalSite = unifiedName !== undefined ? unifiedName : cur.siteName;
        const finalClient = unifiedName !== undefined ? unifiedName : (cur.clientName || cur.siteName);
        const finalAEName = aeName !== undefined ? aeName : cur.aeName;
        const finalAddress = siteAddress !== undefined ? siteAddress : cur.siteAddress;
        const finalCarpenter = carpenterName !== undefined ? carpenterName : cur.carpenterName;
        const finalPhone = carpenterPhone !== undefined ? carpenterPhone : cur.carpenterPhone;
        const finalStart = startDate ? new Date(startDate) : cur.startDate;
        const finalTarget = targetDate ? new Date(targetDate) : cur.targetDate;
        const finalScope = scopeOfWork !== undefined ? scopeOfWork : cur.scopeOfWork;
        const finalRemarks = remarks !== undefined ? remarks : cur.remarks;
        let finalRecordId = carpenterRecordId !== undefined ? (carpenterRecordId ? parseInt(carpenterRecordId, 10) : null) : cur.carpenterRecordId;
        let finalStatus = status !== undefined ? status : cur.status;
        let finalProg = progressPercentage !== undefined ? parseInt(progressPercentage, 10) : cur.progressPercentage;
        finalProg = Math.min(100, Math.max(0, isNaN(finalProg) ? 0 : finalProg));

        // If Admin/COO provided a workOrderValue during edit, sync or auto-create linked Carpenter Hub record
        const rawWO = req.body.workOrderValue;
        if (canManageFinancials(req.user) && rawWO !== undefined && rawWO !== null && rawWO !== '') {
            const valNum = parseFloat(String(rawWO).replace(/[^0-9.-]/g, ''));
            if (!isNaN(valNum) && valNum > 0) {
                try {
                    const leo = valNum * 0.09;
                    if (!finalRecordId) {
                        const hubRec = await prisma.carpenterRecord.create({
                            data: {
                                aeName: finalAEName || '',
                                clientName: finalClient || finalSite,
                                siteName: finalAddress || finalSite,
                                carpenterName: finalCarpenter || '',
                                workOrderValue: valNum,
                                leoSirRate: leo,
                                cookscapeRate: leo,
                                advance: 0,
                                balance: leo,
                                status: finalProg >= 100 ? 'Completed' : (finalProg >= 85 ? 'On process-90%' : (finalProg >= 40 ? 'On process-50%' : 'Pending')),
                                remarks: finalRemarks || 'Auto-created from Site Assignment'
                            }
                        });
                        finalRecordId = hubRec.id;
                    } else {
                        const existingHub = await prisma.carpenterRecord.findUnique({ where: { id: finalRecordId } });
                        if (existingHub && Number(existingHub.workOrderValue) !== valNum) {
                            await prisma.carpenterRecord.update({
                                where: { id: finalRecordId },
                                data: {
                                    workOrderValue: valNum,
                                    leoSirRate: leo
                                }
                            });
                        }
                    }
                } catch (hErr) {
                    console.warn('Sync Hub record on assignment update failed:', hErr.message);
                }
            }
        }

        let finalCompleted = completedDate ? new Date(completedDate) : cur.completedDate;
        if (finalProg >= 100 && finalStatus !== 'COMPLETED') {
            finalStatus = 'COMPLETED';
            if (!finalCompleted) finalCompleted = new Date();
        }

        // Carpenter history tracking if carpenter name changed
        let curHistory = cur.carpentersHistory || [];
        if (typeof curHistory === 'string') {
            try { curHistory = JSON.parse(curHistory); } catch { curHistory = []; }
        }
        if (carpenterName && carpenterName.trim() && (cur.carpenterName || '').trim() && carpenterName.trim().toLowerCase() !== cur.carpenterName.trim().toLowerCase()) {
            curHistory.push({
                carpenterName: cur.carpenterName,
                carpenterPhone: cur.carpenterPhone || '',
                startDate: cur.startDate,
                endDate: new Date(),
                relievedByName: req.user.name,
                reason: req.body.handoverReason || 'Carpenter changed in assignment'
            });
        }

        // Resolve or sync linked Carpenter Hub record when carpenter changes (or recordId missing)
        let resolvedHubId = finalRecordId;
        if (!resolvedHubId && (cur.clientName || cur.siteName)) {
            const matchedHub = await prisma.carpenterRecord.findFirst({
                where: {
                    clientName: { equals: (cur.clientName || cur.siteName || '').trim(), mode: 'insensitive' },
                    carpenterName: { equals: (cur.carpenterName || '').trim(), mode: 'insensitive' }
                }
            });
            if (matchedHub) {
                resolvedHubId = matchedHub.id;
                finalRecordId = matchedHub.id;
            }
        }
        if (resolvedHubId && carpenterName && carpenterName.trim() && carpenterName.trim().toLowerCase() !== (cur.carpenterName || '').trim().toLowerCase()) {
            try {
                await prisma.carpenterRecord.update({
                    where: { id: parseInt(resolvedHubId, 10) },
                    data: { carpenterName: finalCarpenter }
                });
            } catch (syncErr) {
                console.warn('Sync carpenterName to CarpenterRecord failed:', syncErr.message);
            }
        }

        const updated = await prisma.$queryRawUnsafe(`
            UPDATE "CarpenterSiteAssignment"
            SET "siteName" = $1, "clientName" = $2, "aeName" = $3, "siteAddress" = $4, "carpenterName" = $5,
                "carpenterPhone" = $6, "startDate" = $7, "targetDate" = $8, "completedDate" = $9,
                "scopeOfWork" = $10, "progressPercentage" = $11, "status" = $12, "remarks" = $13,
                "carpenterRecordId" = $14, "carpentersHistory" = $15::jsonb,
                "updatedAt" = NOW()
            WHERE id = $16
            RETURNING *
        `, finalSite, finalClient, finalAEName, finalAddress, finalCarpenter, finalPhone, finalStart, finalTarget, finalCompleted, finalScope, finalProg, finalStatus, finalRemarks, finalRecordId, JSON.stringify(curHistory), id);

        res.json(updated[0] || { message: 'Updated successfully' });
    } catch (error) {
        console.error('Failed to update assignment:', error);
        res.status(500).json({ message: 'Failed to update assignment', error: error.message });
    }
};

// @desc    Explicitly change/handover carpenter on a site with history tracking
// @route   POST /api/carpenter-management/assignments/:id/change-carpenter
// @access  Private (Vendor Management, Admin, Chief Executive Operator)
const changeCarpenter = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const id = parseInt(req.params.id, 10);
        const { newCarpenterName, newCarpenterPhone, handoverDate, handoverReason } = req.body;
        if (!newCarpenterName || !newCarpenterName.trim()) {
            return res.status(400).json({ message: 'New carpenter name is required' });
        }

        const existing = await prisma.$queryRawUnsafe(`SELECT * FROM "CarpenterSiteAssignment" WHERE id = $1`, id);
        if (!existing || existing.length === 0) {
            return res.status(404).json({ message: 'Assignment not found' });
        }
        const cur = existing[0];
        let history = cur.carpentersHistory || [];
        if (typeof history === 'string') {
            try { history = JSON.parse(history); } catch { history = []; }
        }

        const effectiveDate = handoverDate ? new Date(handoverDate) : new Date();

        history.push({
            carpenterName: cur.carpenterName,
            carpenterPhone: cur.carpenterPhone || '',
            startDate: cur.startDate,
            endDate: effectiveDate,
            relievedByName: req.user.name,
            reason: handoverReason || 'Carpenter transition'
        });

        // Sync new carpenterName & carpenterRecordId to linked Carpenter Hub record
        let linkedHubId = cur.carpenterRecordId;
        if (!linkedHubId && (cur.clientName || cur.siteName)) {
            try {
                const matchedHub = await prisma.carpenterRecord.findFirst({
                    where: {
                        clientName: { equals: (cur.clientName || cur.siteName || '').trim(), mode: 'insensitive' },
                        carpenterName: { equals: (cur.carpenterName || '').trim(), mode: 'insensitive' }
                    }
                });
                if (matchedHub) linkedHubId = matchedHub.id;
            } catch (e) { /* ignore lookup failure */ }
        }
        if (linkedHubId) {
            try {
                await prisma.carpenterRecord.update({
                    where: { id: parseInt(linkedHubId, 10) },
                    data: { carpenterName: newCarpenterName.trim() }
                });
            } catch (syncErr) {
                console.warn('Sync new carpenter to CarpenterRecord failed:', syncErr.message);
            }
        }

        const updated = await prisma.$queryRawUnsafe(`
            UPDATE "CarpenterSiteAssignment"
            SET "carpenterName" = $1,
                "carpenterPhone" = $2,
                "carpentersHistory" = $3::jsonb,
                "carpenterRecordId" = COALESCE("carpenterRecordId", $4),
                "updatedAt" = NOW()
            WHERE id = $5
            RETURNING *
        `, newCarpenterName.trim(), (newCarpenterPhone || '').trim(), JSON.stringify(history), linkedHubId || null, id);

        res.json({
            message: `Carpenter successfully changed to ${newCarpenterName}`,
            assignment: updated[0]
        });
    } catch (error) {
        console.error('Failed to change carpenter:', error);
        res.status(500).json({ message: 'Failed to change carpenter', error: error.message });
    }
};

// @desc    Delete assignment and all daily logs
// @route   DELETE /api/carpenter-management/assignments/:id
// @access  Private
const deleteAssignment = async (req, res) => {
    if (!isAdmin(req.user) && !isChiefExecutive(req.user)) {
        return res.status(403).json({ message: 'Only Admin or COO can delete site assignments.' });
    }
    await ensureTables();
    try {
        const id = parseInt(req.params.id);
        await prisma.$queryRawUnsafe(`DELETE FROM "CarpenterDailyWorkLog" WHERE "assignmentId" = $1`, id);
        await prisma.$queryRawUnsafe(`DELETE FROM "CarpenterSiteAssignment" WHERE id = $1`, id);
        res.json({ message: 'Assignment and all logs deleted successfully' });
    } catch (error) {
        console.error('Failed to delete assignment:', error);
        res.status(500).json({ message: 'Failed to delete assignment', error: error.message });
    }
};

// @desc    Add a daily work log (How much work done today until project completion)
// @route   POST /api/carpenter-management/assignments/:id/daily-logs
// @access  Private (Vendor Management, Admin, Chief Executive Operator)
const addDailyWorkLog = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const assignmentId = parseInt(req.params.id);
        const {
            logDate,
            workDoneText,
            progressPercentage,
            carpentersCount,
            laboursCount,
            hoursWorked,
            remarks,
            blockersOrIssues,
            markCompleted
        } = req.body;

        const existing = await prisma.$queryRawUnsafe(`SELECT * FROM "CarpenterSiteAssignment" WHERE id = $1`, assignmentId);
        if (!existing || existing.length === 0) {
            return res.status(404).json({ message: 'Site assignment not found' });
        }

        const currentProg = existing[0].progressPercentage || 0;
        const isCompletedFlag = markCompleted === true || markCompleted === 'true';
        let requestedProg = parseInt(progressPercentage, 10);
        if (isNaN(requestedProg)) requestedProg = currentProg;
        if (isCompletedFlag) requestedProg = 100;
        // Progress should be added, not reversed below current progress
        if (requestedProg < currentProg) {
            requestedProg = currentProg;
        }
        const parsedProg = Math.min(100, Math.max(0, requestedProg));

        const parsedDate = logDate ? new Date(logDate) : new Date();
        const numCarpenters = Math.max(1, parseInt(carpentersCount, 10) || 1);
        const numLabours = Math.max(0, parseInt(laboursCount, 10) || 0);
        const numHours = parseFloat(hoursWorked) || 8;
        const activeCarpenter = req.body.carpenterNames || existing[0].carpenterName || '';
        const finalRemarks = (remarks || blockersOrIssues || '').trim();
        const finalWorkDone = (workDoneText && workDoneText.trim()) || finalRemarks || `Progress updated to ${parsedProg}%`;

        // Process uploaded work photos (optional)
        const files = req.files || (req.file ? [req.file] : []);
        const photoUrls = files.map(f => `/uploads/${f.filename}`);

        const insertedLog = await prisma.$queryRawUnsafe(`
            INSERT INTO "CarpenterDailyWorkLog" (
                "assignmentId", "logDate", "workDoneText", "progressPercentage",
                "carpentersCount", "laboursCount", "hoursWorked", "blockersOrIssues", "remarks", "photoUrls",
                "carpenterNames", "loggedById", "loggedByName", "createdAt"
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10::jsonb, $11, $12, $13, NOW())
            RETURNING *
        `, assignmentId, parsedDate, finalWorkDone, parsedProg, numCarpenters, numLabours, numHours, finalRemarks, finalRemarks, JSON.stringify(photoUrls), activeCarpenter, req.user.id, req.user.name);

        // Update overall assignment progress and status
        const isCompleted = markCompleted === true || markCompleted === 'true' || parsedProg >= 100;
        const newStatus = isCompleted ? 'COMPLETED' : 'IN_PROGRESS';
        const completedDate = isCompleted ? new Date() : null;

        await prisma.$queryRawUnsafe(`
            UPDATE "CarpenterSiteAssignment"
            SET "progressPercentage" = $1,
                "status" = $2,
                "completedDate" = COALESCE($3, "completedDate"),
                "updatedAt" = NOW()
            WHERE id = $4
        `, parsedProg, newStatus, completedDate, assignmentId);

        // Auto-sync progress status and work remarks to linked Carpenter Hub record!
        let hubRecordId = existing[0].carpenterRecordId;
        if (!hubRecordId) {
            const matchedRec = await prisma.carpenterRecord.findFirst({
                where: {
                    clientName: { equals: (existing[0].clientName || '').trim(), mode: 'insensitive' },
                    carpenterName: { equals: (existing[0].carpenterName || '').trim(), mode: 'insensitive' }
                }
            });
            if (matchedRec) {
                hubRecordId = matchedRec.id;
                await prisma.$queryRawUnsafe(
                    `UPDATE "CarpenterSiteAssignment" SET "carpenterRecordId" = $1 WHERE id = $2`,
                    hubRecordId,
                    assignmentId
                );
            }
        }
        if (hubRecordId) {
            try {
                const existingHub = await prisma.carpenterRecord.findUnique({ where: { id: parseInt(hubRecordId, 10) } });
                const currentHubLower = (existingHub?.status || '').toLowerCase();
                let hubStatus = `On process-${parsedProg}%`;
                if (isCompleted || parsedProg >= 100) {
                    hubStatus = 'Completed';
                } else if (currentHubLower.includes('snag')) {
                    hubStatus = 'Snag work';
                } else if (parsedProg === 0) {
                    hubStatus = existingHub?.status || 'Pending';
                }
                const paymentEntries = (existingHub?.remarks || '')
                    .split('|')
                    .map(s => s.trim())
                    .filter(s => s.startsWith('[') && s.includes('Paid'));
                const workNote = `Work update (${parsedProg}%): ${finalWorkDone.substring(0, 150)}`;
                const preservedRemarks = paymentEntries.length > 0
                    ? `${paymentEntries.join(' | ')} | ${workNote}`
                    : workNote;

                await prisma.carpenterRecord.update({
                    where: { id: parseInt(hubRecordId, 10) },
                    data: {
                        status: hubStatus,
                        remarks: preservedRemarks
                    }
                });
            } catch (hErr) {
                console.warn('Auto-sync to CarpenterRecord failed:', hErr.message);
            }
        }

        res.status(201).json({
            message: 'Daily work progress logged successfully',
            log: insertedLog[0],
            newProgress: parsedProg,
            status: newStatus
        });
    } catch (error) {
        console.error('Failed to add daily work log:', error);
        res.status(500).json({ message: 'Failed to log daily work', error: error.message });
    }
};

// @desc    Delete a single daily work log
// @route   DELETE /api/carpenter-management/daily-logs/:logId
// @access  Private
const deleteDailyWorkLog = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const logId = parseInt(req.params.logId);
        const found = await prisma.$queryRawUnsafe(`SELECT * FROM "CarpenterDailyWorkLog" WHERE id = $1`, logId);
        if (!found || found.length === 0) {
            return res.status(404).json({ message: 'Log not found' });
        }

        const assignmentId = found[0].assignmentId;
        await prisma.$queryRawUnsafe(`DELETE FROM "CarpenterDailyWorkLog" WHERE id = $1`, logId);

        // Recalculate assignment progress from most recent remaining log
        const latestLogs = await prisma.$queryRawUnsafe(`
            SELECT "progressPercentage" FROM "CarpenterDailyWorkLog"
            WHERE "assignmentId" = $1
            ORDER BY "logDate" DESC, id DESC
            LIMIT 1
        `, assignmentId);

        const newProg = latestLogs && latestLogs.length > 0 ? latestLogs[0].progressPercentage : 0;
        await prisma.$queryRawUnsafe(`
            UPDATE "CarpenterSiteAssignment"
            SET "progressPercentage" = $1, "updatedAt" = NOW()
            WHERE id = $2
        `, newProg, assignmentId);

        res.json({ message: 'Daily work log deleted successfully', newProgress: newProg });
    } catch (error) {
        console.error('Failed to delete daily work log:', error);
        res.status(500).json({ message: 'Failed to delete work log', error: error.message });
    }
};

// @desc    Update an existing daily work log
// @route   PUT /api/carpenter-management/daily-logs/:logId
// @access  Private (Vendor Management, Admin, Chief Executive Operator)
const updateDailyWorkLog = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const logId = parseInt(req.params.logId, 10);
        const existingLog = await prisma.$queryRawUnsafe(`SELECT * FROM "CarpenterDailyWorkLog" WHERE id = $1`, logId);
        if (!existingLog || existingLog.length === 0) {
            return res.status(404).json({ message: 'Log not found' });
        }

        const curLog = existingLog[0];
        const assignmentId = curLog.assignmentId;

        const {
            logDate,
            workDoneText,
            progressPercentage,
            carpentersCount,
            laboursCount,
            hoursWorked,
            remarks,
            blockersOrIssues,
            carpenterNames,
            markCompleted
        } = req.body;

        const parsedDate = logDate ? new Date(logDate) : curLog.logDate;
        const finalRemarks = remarks !== undefined ? remarks.trim() : (blockersOrIssues !== undefined ? blockersOrIssues.trim() : (curLog.remarks || curLog.blockersOrIssues || ''));
        const finalWorkDone = (workDoneText !== undefined && workDoneText.trim()) ? workDoneText.trim() : (finalRemarks || curLog.workDoneText || 'Progress update');
        const isCompletedFlag = markCompleted === true || markCompleted === 'true';
        const parsedProg = isCompletedFlag
            ? 100
            : progressPercentage !== undefined
            ? Math.min(100, Math.max(0, parseInt(progressPercentage, 10) || 0))
            : curLog.progressPercentage;
        const numCarpenters = carpentersCount !== undefined ? Math.max(1, parseInt(carpentersCount, 10) || 1) : (curLog.carpentersCount || 1);
        const numLabours = laboursCount !== undefined ? Math.max(0, parseInt(laboursCount, 10) || 0) : (curLog.laboursCount || 0);
        const numHours = hoursWorked !== undefined ? (parseFloat(hoursWorked) || 8) : (curLog.hoursWorked || 8);
        const finalCarpenterNames = carpenterNames !== undefined ? carpenterNames : (curLog.carpenterNames || '');

        let updatedPhotos = curLog.photoUrls || [];
        if (typeof updatedPhotos === 'string') {
            try { updatedPhotos = JSON.parse(updatedPhotos); } catch { updatedPhotos = []; }
        }
        if (req.body.existingPhotos) {
            try {
                updatedPhotos = JSON.parse(req.body.existingPhotos);
            } catch {
                if (Array.isArray(req.body.existingPhotos)) updatedPhotos = req.body.existingPhotos;
            }
        }
        const files = req.files || (req.file ? [req.file] : []);
        if (files.length > 0) {
            const newUrls = files.map(f => `/uploads/${f.filename}`);
            updatedPhotos = [...updatedPhotos, ...newUrls];
        }

        const updated = await prisma.$queryRawUnsafe(`
            UPDATE "CarpenterDailyWorkLog"
            SET "logDate" = $1,
                "workDoneText" = $2,
                "progressPercentage" = $3,
                "carpentersCount" = $4,
                "laboursCount" = $5,
                "hoursWorked" = $6,
                "blockersOrIssues" = $7,
                "remarks" = $8,
                "carpenterNames" = $9,
                "photoUrls" = $10::jsonb
            WHERE id = $11
            RETURNING *
        `, parsedDate, finalWorkDone, parsedProg, numCarpenters, numLabours, numHours, finalRemarks, finalRemarks, finalCarpenterNames, JSON.stringify(updatedPhotos), logId);

        // Recalculate highest progress across all logs on assignment (handles out-of-order log dates)
        const maxLogRows = await prisma.$queryRawUnsafe(`
            SELECT COALESCE(MAX("progressPercentage"), 0)::int AS "maxProg"
            FROM "CarpenterDailyWorkLog"
            WHERE "assignmentId" = $1
        `, assignmentId);
        const newOverallProg = Math.max(
            maxLogRows && maxLogRows.length > 0 ? Number(maxLogRows[0].maxProg) || 0 : 0,
            parsedProg
        );
        const isCompleted = isCompletedFlag || newOverallProg >= 100;
        const newStatus = isCompleted ? 'COMPLETED' : 'IN_PROGRESS';

        await prisma.$queryRawUnsafe(`
            UPDATE "CarpenterSiteAssignment"
            SET "progressPercentage" = $1,
                "status" = $2,
                "updatedAt" = NOW()
            WHERE id = $3
        `, newOverallProg, newStatus, assignmentId);

        // Auto-sync with Carpenter Hub record (direct link or matched by client + carpenter)
        const assignRow = await prisma.$queryRawUnsafe(`SELECT "carpenterRecordId", "clientName", "carpenterName" FROM "CarpenterSiteAssignment" WHERE id = $1`, assignmentId);
        let hubRecordId = assignRow?.[0]?.carpenterRecordId;
        if (!hubRecordId && assignRow?.[0]) {
            const matchedRec = await prisma.carpenterRecord.findFirst({
                where: {
                    clientName: { equals: (assignRow[0].clientName || '').trim(), mode: 'insensitive' },
                    carpenterName: { equals: (assignRow[0].carpenterName || '').trim(), mode: 'insensitive' }
                }
            });
            if (matchedRec) {
                hubRecordId = matchedRec.id;
                await prisma.$queryRawUnsafe(
                    `UPDATE "CarpenterSiteAssignment" SET "carpenterRecordId" = $1 WHERE id = $2`,
                    hubRecordId,
                    assignmentId
                );
            }
        }
        if (hubRecordId) {
            try {
                const existingHub = await prisma.carpenterRecord.findUnique({ where: { id: parseInt(hubRecordId, 10) } });
                const currentHubLower = (existingHub?.status || '').toLowerCase();
                let hubStatus = `On process-${newOverallProg}%`;
                if (isCompleted || newOverallProg >= 100) hubStatus = 'Completed';
                else if (currentHubLower.includes('snag')) hubStatus = 'Snag work';
                else if (newOverallProg === 0) hubStatus = existingHub?.status || 'Pending';

                const paymentEntries = (existingHub?.remarks || '')
                    .split('|')
                    .map(s => s.trim())
                    .filter(s => s.startsWith('[') && s.includes('Paid'));
                const workNote = `Work updated (${newOverallProg}%): ${finalWorkDone.substring(0, 150)}`;
                const preservedRemarks = paymentEntries.length > 0
                    ? `${paymentEntries.join(' | ')} | ${workNote}`
                    : workNote;

                await prisma.carpenterRecord.update({
                    where: { id: parseInt(hubRecordId, 10) },
                    data: {
                        status: hubStatus,
                        remarks: preservedRemarks
                    }
                });
            } catch (hErr) {
                console.warn('Auto-sync update to CarpenterRecord failed:', hErr.message);
            }
        }

        res.json({
            message: 'Daily work log updated successfully',
            log: updated[0],
            newProgress: newOverallProg,
            status: newStatus
        });
    } catch (error) {
        console.error('Failed to update daily work log:', error);
        res.status(500).json({ message: 'Failed to update daily work log', error: error.message });
    }
};

// @desc    Get recent site work logs for Admin & COO alerts
// @route   GET /api/carpenter-management/recent-logs
// @access  Private (Admin, Chief Executive Operator, Vendor Management)
const getRecentWorkLogs = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const logs = await prisma.$queryRawUnsafe(`
            SELECT 
                l.id,
                l."assignmentId",
                l."logDate",
                l."workDoneText",
                l."progressPercentage",
                l."carpentersCount",
                COALESCE(l."laboursCount", 0) as "laboursCount",
                COALESCE(l."remarks", l."blockersOrIssues", '') as "remarks",
                l."photoUrls",
                l."carpenterNames",
                l."loggedByName",
                l."createdAt",
                a."clientName",
                a."siteName",
                a."siteAddress",
                a."aeName",
                a."carpenterName" as "activeCarpenterName",
                a."status" as "assignmentStatus"
            FROM "CarpenterDailyWorkLog" l
            JOIN "CarpenterSiteAssignment" a ON a.id = l."assignmentId"
            ORDER BY l."createdAt" DESC, l."logDate" DESC
            LIMIT 15
        `);
        res.json({ logs: logs || [] });
    } catch (error) {
        console.error('Failed to get recent work logs:', error);
        res.status(500).json({ message: 'Failed to get recent work logs', error: error.message });
    }
};

// @desc    Get summary KPI stats
// @route   GET /api/carpenter-management/stats
// @access  Private
const getStats = async (req, res) => {
    if (!isAuthorized(req.user)) {
        return res.status(403).json({ message: 'Not authorized' });
    }
    await ensureTables();
    try {
        const rows = await prisma.$queryRawUnsafe(`
            SELECT 
                COUNT(*)::int as total,
                COUNT(*) FILTER (WHERE "status" = 'IN_PROGRESS')::int as "inProgress",
                COUNT(*) FILTER (WHERE "status" = 'COMPLETED')::int as completed,
                COUNT(*) FILTER (WHERE "status" = 'ASSIGNED')::int as assigned,
                COUNT(*) FILTER (WHERE "status" = 'ON_HOLD')::int as "onHold",
                COALESCE(ROUND(AVG("progressPercentage")), 0)::int as "avgProgress"
            FROM "CarpenterSiteAssignment"
        `);

        res.json(rows[0] || { total: 0, inProgress: 0, completed: 0, assigned: 0, onHold: 0, avgProgress: 0 });
    } catch (error) {
        console.error('Failed to get stats:', error);
        res.status(500).json({ message: 'Failed to fetch stats', error: error.message });
    }
};

// @desc    Import project details with client, value, AE and reflect in Carpenter Manager & Hub
// @route   POST /api/carpenter-management/import-projects
// @access  Private (Admin, Chief Executive Operator)
const importProjectDetails = async (req, res) => {
    if (!canManageFinancials(req.user)) {
        return res.status(403).json({ message: 'Not authorized to import project financials. Available to Admin and Chief Executive Operator only.' });
    }
    await ensureTables();
    try {
        let rawRows = [];

        const normalizeKey = (k) => String(k || '').toLowerCase().replace(/[^a-z0-9]/g, '');

        if (req.file) {
            let workbook;
            if (req.file.buffer) {
                workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
            } else if (req.file.path) {
                workbook = XLSX.readFile(req.file.path);
            }

            if (!workbook || !workbook.SheetNames || workbook.SheetNames.length === 0) {
                return res.status(400).json({ message: 'Empty or invalid Excel/CSV file' });
            }

            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const matrix = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: '' });

            if (req.file.path) {
                try { fs.unlinkSync(req.file.path); } catch (e) { }
            }

            // Detect actual header row (supports Row 1 banner like "On Going Site" + Row 2 headers, or Row 1 headers)
            const knownHeaderTokens = new Set([
                'aename', 'ae', 'clientname', 'client', 'customer', 'customername',
                'sitename', 'site', 'projectname', 'project', 'carpentername', 'carpenter',
                'workordervalue', 'workorder', 'wovalue', 'projectvalue', 'leosirrate',
                'cookscaperate', 'advance', 'balance', 'remarks'
            ]);

            let headerRowIdx = 0;
            for (let r = 0; r < Math.min(10, matrix.length); r++) {
                const rowCells = Array.isArray(matrix[r]) ? matrix[r] : [];
                const matches = rowCells.filter(cell => knownHeaderTokens.has(normalizeKey(cell))).length;
                if (matches >= 2) {
                    headerRowIdx = r;
                    break;
                }
            }

            const headerRow = Array.isArray(matrix[headerRowIdx]) ? matrix[headerRowIdx] : [];
            const normalizedHeaders = headerRow.map(h => normalizeKey(h));
            const hasExplicitStatusCol = normalizedHeaders.some(k => k === 'status' || k === 'projectstatus');
            const balanceColIdx = normalizedHeaders.indexOf('balance');
            const remarksColIdx = normalizedHeaders.indexOf('remarks');

            for (let r = headerRowIdx + 1; r < matrix.length; r++) {
                const cells = Array.isArray(matrix[r]) ? matrix[r] : [];
                if (cells.every(c => String(c ?? '').trim() === '')) continue;

                const rowObj = {};
                for (let c = 0; c < Math.max(headerRow.length, cells.length); c++) {
                    const key = normalizedHeaders[c];
                    const val = cells[c];
                    if (key) {
                        rowObj[key] = val;
                    } else if (!hasExplicitStatusCol && ((balanceColIdx !== -1 && c === balanceColIdx + 1) || (remarksColIdx !== -1 && c === remarksColIdx - 1))) {
                        // Col K between Balance and Remarks has blank header and stores Status (e.g. "Snag work", "On process-90%")
                        rowObj.status = val;
                    }
                }
                rawRows.push(rowObj);
            }
        } else if (Array.isArray(req.body.rows)) {
            rawRows = req.body.rows;
        } else {
            return res.status(400).json({ message: 'Please provide an Excel/CSV file or rows array' });
        }

        if (!rawRows || rawRows.length === 0) {
            return res.status(400).json({ message: 'No project rows found in uploaded file' });
        }

        const imported = [];
        const errors = [];

        for (let i = 0; i < rawRows.length; i++) {
            const raw = rawRows[i];
            const rowNumber = i + 2;

            const n = {};
            for (const [k, v] of Object.entries(raw)) {
                n[normalizeKey(k)] = v;
            }

            // Extract fields with smart normalization
            const client = String(n.clientname || n.client || n.customer || n.customername || '').trim();
            const site = String(n.sitename || n.site || n.projectname || n.project || '').trim();
            const rawVal = n.workordervalue ?? n.workorder ?? n.wovalue ?? n.projectvalue ?? n.value ?? n.amount ?? n.ordervalue ?? 0;
            const ae = String(n.aename || n.ae || n.manager || n.applicationengineer || n.engineer || '').trim();
            const carpenter = String(n.carpentername || n.carpenter || n.contractor || '').trim() || 'To Be Assigned';
            const location = String(n.siteaddress || n.address || n.location || '').trim();
            const rawLeo = n.leosirrate ?? n.leosir ?? n.leorate ?? n.leo ?? null;
            const rawCS = n.cookscaperate ?? n.cookscape ?? n.csrate ?? n.labourrate ?? n.carpenterrate ?? null;
            const rawAdv = n.advance ?? n.advancepaid ?? n.advanceamount ?? 0;
            const status = String(n.status || n.projectstatus || 'On process-90%').trim();
            const remarks = String(n.remarks || n.notes || '').trim();

            // Skip summary/total rows if present
            if ([client, site, ae, carpenter].some(v => v.toLowerCase() === 'total')) {
                continue;
            }

            const finalClient = client || site;
            const finalSite = site || client;

            if (!finalClient && !finalSite) {
                errors.push({ row: rowNumber, error: 'Missing Client or Project Name' });
                continue;
            }

            const parseMoney = (v) => (typeof v === 'number' ? v : parseFloat(String(v).replace(/[^0-9.-]/g, '')) || 0);
            const parsedVal = parseMoney(rawVal);
            // Benchmark: Leo sir Rate is 9% of customer work order value
            const parsedLeo = rawLeo !== null && rawLeo !== undefined && String(rawLeo).trim() !== ''
                ? (parseMoney(rawLeo) || (parsedVal * 0.09))
                : (parsedVal * 0.09);
            // Cookscape Rate is the agreed carpenter labour contract amount (defaults to 9% labour benchmark)
            const parsedCS = rawCS !== null && rawCS !== undefined && String(rawCS).trim() !== ''
                ? (parseMoney(rawCS) || parsedLeo)
                : parsedLeo;
            const parsedAdv = parseMoney(rawAdv);
            const balance = parsedCS - parsedAdv;

            // Derive initial assignment progress & status from sheet status text
            const lowerStatus = status.toLowerCase();
            const pctMatch = status.match(/(\d+)\s*%/);
            let derivedProgress = 0;
            let assignStatus = 'IN_PROGRESS';
            if (pctMatch) {
                derivedProgress = Math.max(0, Math.min(100, parseInt(pctMatch[1], 10)));
            } else if (lowerStatus.includes('completed')) {
                derivedProgress = 100;
            } else if (lowerStatus.includes('snag')) {
                derivedProgress = 95;
            }
            if (derivedProgress >= 100) assignStatus = 'COMPLETED';
            else if (lowerStatus.includes('hold')) assignStatus = 'ON_HOLD';

            try {
                // 1. Create or update CarpenterRecord in Carpenter Hub
                const hubRecord = await prisma.carpenterRecord.create({
                    data: {
                        aeName: ae || 'Balaji',
                        clientName: finalClient,
                        siteName: finalSite,
                        carpenterName: carpenter,
                        workOrderValue: parsedVal,
                        leoSirRate: parsedLeo,
                        cookscapeRate: parsedCS,
                        advance: parsedAdv,
                        balance,
                        remarks,
                        status
                    }
                });

                // 2. Create CarpenterSiteAssignment in Assign Site
                const insertedAssign = await prisma.$queryRawUnsafe(`
                    INSERT INTO "CarpenterSiteAssignment" (
                        "siteName", "clientName", "aeName", "siteAddress", "carpenterName", "carpenterPhone",
                        "assignedById", "assignedByName", "startDate", "targetDate", "scopeOfWork",
                        "progressPercentage", "status", "remarks", "carpenterRecordId", "createdAt", "updatedAt"
                    )
                    VALUES ($1, $2, $3, $4, $5, '', $6, $7, NOW(), NULL, 'Imported Project', $10, $11, $8, $9, NOW(), NOW())
                    RETURNING *
                `, finalSite, finalClient, ae || '', location || finalSite, carpenter, req.user.id, req.user.name, remarks, hubRecord.id, derivedProgress, assignStatus);

                // 3. Ensure Project table also records this project
                try {
                    await prisma.project.create({
                        data: {
                            name: finalSite,
                            clientName: finalClient,
                            projectValue: String(parsedVal),
                            location: location || finalSite,
                            siteStatus: status,
                            specialNote: remarks
                        }
                    });
                } catch (pErr) {
                    // Ignore duplicate project error
                }

                imported.push({
                    hubRecord,
                    assignment: insertedAssign[0]
                });
            } catch (rowErr) {
                console.error(`Row ${rowNumber} import error:`, rowErr.message);
                errors.push({ row: rowNumber, error: rowErr.message });
            }
        }

        res.json({
            message: `Successfully imported and reflected ${imported.length} project(s) in Carpenter Manager!`,
            importedCount: imported.length,
            errorCount: errors.length,
            errors: errors.slice(0, 10)
        });
    } catch (error) {
        console.error('Project upload/import error:', error);
        res.status(500).json({ message: 'Failed to import projects', error: error.message });
    }
};

// @desc    Sync projects from system (prisma.project) into Carpenter Manager
// @route   POST /api/carpenter-management/sync-system-projects
// @access  Private (Admin, Chief Executive Operator)
const syncSystemProjects = async (req, res) => {
    if (!canManageFinancials(req.user)) {
        return res.status(403).json({ message: 'Not authorized to sync project financials. Available to Admin and Chief Executive Operator only.' });
    }
    await ensureTables();
    try {
        const sysProjects = await prisma.project.findMany({
            orderBy: { createdAt: 'desc' },
            include: {
                manager: { select: { name: true } }
            }
        });

        const existingHub = await prisma.carpenterRecord.findMany({
            select: { clientName: true, siteName: true }
        });

        const existingSet = new Set(
            existingHub.map(h => `${(h.clientName || '').toLowerCase()}|${(h.siteName || '').toLowerCase()}`)
        );

        let syncedCount = 0;

        for (const p of sysProjects) {
            const client = (p.clientName || p.name || '').trim();
            const site = (p.name || p.location || client).trim();
            const key = `${client.toLowerCase()}|${site.toLowerCase()}`;

            if (!existingSet.has(key) && (p.projectValue || p.clientName)) {
                const val = parseFloat(String(p.projectValue || '0').replace(/[^0-9.-]/g, '')) || 0;
                // Leo Sir rate is 9% labour benchmark
                const leo = val * 0.09;
                const aeName = p.manager?.name || 'Balaji';

                const hubRecord = await prisma.carpenterRecord.create({
                    data: {
                        aeName,
                        clientName: client,
                        siteName: site,
                        carpenterName: 'To Be Assigned',
                        workOrderValue: val,
                        leoSirRate: leo,
                        cookscapeRate: leo,
                        advance: 0,
                        balance: leo,
                        status: p.siteStatus || 'On process-90%',
                        remarks: `Synced from System Project #${p.id}`
                    }
                });

                await prisma.$queryRawUnsafe(`
                    INSERT INTO "CarpenterSiteAssignment" (
                        "siteName", "clientName", "aeName", "siteAddress", "carpenterName", "carpenterPhone",
                        "assignedById", "assignedByName", "startDate", "targetDate", "scopeOfWork",
                        "progressPercentage", "status", "remarks", "carpenterRecordId", "createdAt", "updatedAt"
                    )
                    VALUES ($1, $2, $3, $4, 'To Be Assigned', '', $5, $6, NOW(), NULL, 'System Project Sync', 0, 'IN_PROGRESS', $7, $8, NOW(), NOW())
                `, site, client, aeName, p.location || site, req.user.id, req.user.name, `Synced from System Project #${p.id}`, hubRecord.id);

                existingSet.add(key);
                syncedCount++;
            }
        }

        res.json({
            message: syncedCount > 0 
                ? `Successfully synced ${syncedCount} system project(s) into Carpenter Manager!`
                : 'All system projects are already reflected in Carpenter Manager.',
            syncedCount
        });
    } catch (error) {
        console.error('Sync system projects error:', error);
        res.status(500).json({ message: 'Failed to sync projects', error: error.message });
    }
};

// @desc    Clear all carpenter data (hub records, assignments, logs) for fresh start
// @route   POST /api/carpenter-management/clear-all-data
// @access  Private (Admin, Chief Executive Operator only)
const clearAllData = async (req, res) => {
    if (!canManageFinancials(req.user)) {
        return res.status(403).json({ message: 'Not authorized to clear data. Available to Admin and Chief Executive Operator only.' });
    }
    try {
        const { clearCarpenterData } = require('../../scripts/clearCarpenterData');
        await clearCarpenterData();
        res.json({ message: 'All carpenter records, assignments, and daily logs cleared successfully for fresh work!' });
    } catch (error) {
        console.error('Clear carpenter data error:', error);
        res.status(500).json({ message: 'Failed to clear carpenter data', error: error.message });
    }
};

// @desc    Seed exact Excel sheet data from user screenshot
// @route   POST /api/carpenter-management/seed-sheet-data
// @access  Private (Admin, Chief Executive Operator only)
const seedSheetData = async (req, res) => {
    if (!canManageFinancials(req.user)) {
        return res.status(403).json({ message: 'Not authorized to seed data. Available to Admin and Chief Executive Operator only.' });
    }
    try {
        const { seedExactSheetData } = require('../../scripts/seedCarpenterSheetData');
        await seedExactSheetData();
        res.json({ message: 'Loaded exact spreadsheet data (Abirami Ashok kumar & Rajendra Govindha Swamy) successfully!' });
    } catch (error) {
        console.error('Seed carpenter sheet data error:', error);
        res.status(500).json({ message: 'Failed to seed sheet data', error: error.message });
    }
};

module.exports = {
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
};
