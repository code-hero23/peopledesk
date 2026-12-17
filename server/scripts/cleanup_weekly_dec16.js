const prisma = require('../src/config/prisma');

/**
 * One-time idempotent cleanup for accidental duplicate payouts
 * on PANDIYAN / VALLUVAN (₹22,000 and ₹40,000) during 14-20 Dec 2026.
 */
async function cleanupAccidentalWeeklyPayments() {
  const start = new Date('2026-12-14T00:00:00.000Z');
  const end = new Date('2026-12-21T00:00:00.000Z');

  const targets = await prisma.carpenterAdjustment.findMany({
    where: {
      type: 'PAYMENT',
      status: 'APPROVED',
      amount: { in: [22000, 40000] },
      createdAt: { gte: start, lt: end },
      carpenterRecord: {
        clientName: { contains: 'VALLUVAN', mode: 'insensitive' },
        carpenterName: { contains: 'PANDIYAN', mode: 'insensitive' }
      }
    },
    include: { carpenterRecord: true }
  });

  if (targets.length === 0) {
    console.log('No accidental PANDIYAN / VALLUVAN (22000 / 40000) payments found.');
    return 0;
  }

  // Delete at most one ₹22,000 and one ₹40,000 entry to keep ₹20,000 intact
  const seenAmounts = new Set();
  let deletedCount = 0;

  for (const adj of targets) {
    if (seenAmounts.has(adj.amount)) continue;
    seenAmounts.add(adj.amount);

    await prisma.carpenterAdjustment.delete({ where: { id: adj.id } });
    const rec = await prisma.carpenterRecord.findUnique({ where: { id: adj.carpenterRecordId } });
    if (rec) {
      const newAdv = Math.max(0, (Number(rec.advance) || 0) - Number(adj.amount));
      const newBal = (Number(rec.cookscapeRate) || 0) + (Number(rec.additionalWorkPayment) || 0) - (Number(rec.reworkPayment) || 0) - newAdv;
      await prisma.carpenterRecord.update({
        where: { id: rec.id },
        data: { advance: newAdv, balance: newBal }
      });
    }
    deletedCount += 1;
    console.log(`Deleted accidental payment #${adj.id} (₹${adj.amount}) for ${adj.carpenterRecord?.carpenterName} / ${adj.carpenterRecord?.clientName}.`);
  }

  return deletedCount;
}

if (require.main === module) {
  cleanupAccidentalWeeklyPayments()
    .then((count) => {
      console.log(`Cleanup done. Removed ${count} accidental payment(s).`);
    })
    .catch((err) => {
      console.error('Cleanup error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = { cleanupAccidentalWeeklyPayments };
