/**
 * Post Pay expiry — every 5 minutes, payments whose temporary (Post Pay) access has run out
 * go back to Pending so the student loses access and finance sees them again in the review queue.
 * (getPayments also does this lazily; this makes it happen even when nobody opens the admin page.)
 */
const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

cron.schedule('*/5 * * * *', async () => {
    try {
        const result = await prisma.payment.updateMany({
            where: { status: 4, valid_until: { lt: new Date() } },
            data: { status: 0, valid_until: null, post_pay_days: 0 },
        });
        if (result.count > 0) console.log(`[POST PAY] ${result.count} expired post-pay payment(s) moved back to Pending`);
    } catch (e) {
        console.error('[POST PAY] expiry job failed:', e.message);
    }
});
