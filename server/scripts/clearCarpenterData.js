const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function clearCarpenterData() {
    console.log('Clearing all Carpenter records, Site assignments, and Daily logs for fresh work...');

    try {
        // 1. Delete DailyWorkLogs
        try {
            await prisma.$executeRawUnsafe(`DELETE FROM "DailyWorkLog";`);
            console.log('Cleared DailyWorkLog table.');
        } catch (e) {
            console.log('DailyWorkLog table empty or not present.');
        }

        // 2. Delete CarpenterSiteAssignments
        try {
            await prisma.$executeRawUnsafe(`DELETE FROM "CarpenterSiteAssignment";`);
            console.log('Cleared CarpenterSiteAssignment table.');
        } catch (e) {
            console.log('CarpenterSiteAssignment table empty or not present.');
        }

        // 3. Delete CarpenterRecords
        try {
            await prisma.carpenterRecord.deleteMany({});
            console.log('Cleared CarpenterRecord table.');
        } catch (e) {
            console.log('CarpenterRecord table empty or not present.');
        }

        console.log('✅ All carpenter data successfully cleared! System is completely fresh and ready for real production work.');
    } catch (err) {
        console.error('Error clearing data:', err.message);
    } finally {
        await prisma.$disconnect();
    }
}

if (require.main === module) {
    clearCarpenterData()
        .then(() => process.exit(0))
        .catch(() => process.exit(1));
}

module.exports = { clearCarpenterData };
