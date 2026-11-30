const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function seedExactSheetData() {
    console.log('Seeding exact Excel sheet data from user screenshot...');

    try {
        // Find any user to attribute assignedBy
        const adminUser = await prisma.user.findFirst();

        const assignedById = adminUser ? adminUser.id : 1;
        const assignedByName = adminUser ? adminUser.name : 'Vendor Manager';

        // Clear existing carpenter data first to ensure clean state
        try {
            await prisma.$executeRawUnsafe(`DELETE FROM "CarpenterDailyWorkLog";`);
            await prisma.$executeRawUnsafe(`DELETE FROM "CarpenterSiteAssignment";`);
            await prisma.carpenterRecord.deleteMany({});
            console.log('Cleared previous carpenter tables.');
        } catch (e) {
            console.log('Notice during table cleanup:', e.message);
        }

        // ==========================================
        // ROW 1: Sabarish / Abirami Ashok kumar
        // ==========================================
        const rec1 = await prisma.carpenterRecord.create({
            data: {
                aeName: 'Sabarish',
                clientName: 'Abirami Ashok kumar',
                siteName: 'Villa, CMN luxury Garden, Noombal',
                carpenterName: 'Allen',
                workOrderValue: 700000.00,
                leoSirRate: 63000.00, // 700,000 * 0.09
                cookscapeRate: 67000.00,
                advance: 83000.00,
                balance: -16000.00, // 67,000 - 83,000 = -16,000
                status: 'Snag work',
                remarks: 'Snag rectification and punch list work in progress; advance paid exceeds contract by ₹16,000'
            }
        });

        const assign1 = await prisma.$queryRawUnsafe(`
            INSERT INTO "CarpenterSiteAssignment" (
                "siteName", "clientName", "aeName", "siteAddress", "carpenterName", "carpenterPhone",
                "assignedById", "assignedByName", "startDate", "targetDate", "scopeOfWork",
                "progressPercentage", "status", "remarks", "carpenterRecordId", "createdAt", "updatedAt"
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW() - INTERVAL '14 days', NOW() + INTERVAL '3 days', $9, 95, 'IN_PROGRESS', $10, $11, NOW(), NOW())
            RETURNING *
        `, 
            'Villa, CMN luxury Garden, Noombal',
            'Abirami Ashok kumar',
            'Sabarish',
            'Villa, CMN luxury Garden, Noombal',
            'Allen',
            '9840123456',
            assignedById,
            assignedByName,
            'Full luxury villa interior woodwork, kitchen cabinets, snag clearance',
            'Snag work in progress. Overpaid advance ₹16,000 to be adjusted in next bill.',
            rec1.id
        );

        if (assign1 && assign1[0]) {
            // Add work logs showing snag work
            await prisma.$queryRawUnsafe(`
                INSERT INTO "CarpenterDailyWorkLog" (
                    "assignmentId", "logDate", "workDoneText", "progressPercentage",
                    "carpentersCount", "hoursWorked", "blockersOrIssues", "photoUrls",
                    "loggedById", "loggedByName", "createdAt"
                )
                VALUES 
                ($1, NOW() - INTERVAL '5 days', 'Main carcass assembly, master bedroom wardrobe frame completed', 80, 2, 8, '', '[]'::jsonb, $2, $3, NOW() - INTERVAL '5 days'),
                ($1, NOW() - INTERVAL '2 days', 'Kitchen shutters fixed, edge banding and hardware alignment done', 90, 2, 8, '', '[]'::jsonb, $2, $3, NOW() - INTERVAL '2 days'),
                ($1, NOW(), 'Snag work: Touch-up polishing, soft-close hinge tension adjustment and touch-up punch list', 95, 1, 6, 'Snag list clearance before final handover', '[]'::jsonb, $2, $3, NOW())
            `, assign1[0].id, assignedById, assignedByName);
        }

        // ==========================================
        // ROW 2: Prem / Rajendra Govindha Swamy
        // ==========================================
        const rec2 = await prisma.carpenterRecord.create({
            data: {
                aeName: 'Prem',
                clientName: 'Rajendra Govindha Swamy',
                siteName: 'Mugalivakkam',
                carpenterName: 'Santhosh',
                workOrderValue: 575000.00,
                leoSirRate: 51750.00, // 575,000 * 0.09
                cookscapeRate: 52800.00,
                advance: 43800.00,
                balance: 9000.00, // 52,800 - 43,800 = 9,000
                status: 'On process-90%',
                remarks: 'Modular kitchen & wardrobes 90% completed; balance ₹9,000 due upon final handover'
            }
        });

        const assign2 = await prisma.$queryRawUnsafe(`
            INSERT INTO "CarpenterSiteAssignment" (
                "siteName", "clientName", "aeName", "siteAddress", "carpenterName", "carpenterPhone",
                "assignedById", "assignedByName", "startDate", "targetDate", "scopeOfWork",
                "progressPercentage", "status", "remarks", "carpenterRecordId", "createdAt", "updatedAt"
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW() - INTERVAL '10 days', NOW() + INTERVAL '2 days', $9, 90, 'IN_PROGRESS', $10, $11, NOW(), NOW())
            RETURNING *
        `, 
            'Mugalivakkam',
            'Rajendra Govindha Swamy',
            'Prem',
            'Mugalivakkam, Chennai',
            'Santhosh',
            '9840987654',
            assignedById,
            assignedByName,
            'Modular kitchen carcasses, lofts, 2 bedroom sliding wardrobes',
            'On process-90%. Shutter alignments and handle fixtures pending.',
            rec2.id
        );

        if (assign2 && assign2[0]) {
            await prisma.$queryRawUnsafe(`
                INSERT INTO "CarpenterDailyWorkLog" (
                    "assignmentId", "logDate", "workDoneText", "progressPercentage",
                    "carpentersCount", "hoursWorked", "blockersOrIssues", "photoUrls",
                    "loggedById", "loggedByName", "createdAt"
                )
                VALUES 
                ($1, NOW() - INTERVAL '6 days', 'Carcass levelling and base units installed in kitchen and master bedroom', 50, 2, 8, '', '[]'::jsonb, $2, $3, NOW() - INTERVAL '6 days'),
                ($1, NOW(), 'Completed loft boxing and wardrobe drawer channels. Progress reached 90%.', 90, 2, 8, '', '[]'::jsonb, $2, $3, NOW())
            `, assign2[0].id, assignedById, assignedByName);
        }

        console.log('✅ Successfully seeded exact screenshot data:');
        console.log('   Row 1: Sabarish | Abirami Ashok kumar | Allen | WO: ₹700,000.00 | Leo: ₹63,000.00 | CS: ₹67,000.00 | Adv: ₹83,000.00 | Bal: -₹16,000.00 | Snag work');
        console.log('   Row 2: Prem | Rajendra Govindha Swamy | Santhosh | WO: ₹575,000.00 | Leo: ₹51,750.00 | CS: ₹52,800.00 | Adv: ₹43,800.00 | Bal: ₹9,000.00 | On process-90%');
    } catch (err) {
        console.error('Error seeding sheet data:', err);
    } finally {
        await prisma.$disconnect();
    }
}

if (require.main === module) {
    seedExactSheetData()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}

module.exports = { seedExactSheetData };
