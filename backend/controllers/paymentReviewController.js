/**
 * Payment Review — extra actions for the new admin "Payment review" screen.
 *
 *  - POST /api/admin/payments/institute   Paid at the institute. Approve + choose what happens to tutes:
 *        tuteMode 'given'   → tutes already handed over (recorded as Delivered, nothing to send)
 *        tuteMode 'pickup'  → delivery dept prepares the selected subjects; student collects at the institute
 *        tuteMode 'courier' → delivery dept prepares + couriers the selected subjects
 *  - POST /api/admin/payments/adjust      Under/over payments and corrections. Reason is required.
 *        Can change business (year), batch (intake), payment group, subjects, per-subject prices and the
 *        amount actually paid. Pending payments are approved with the paid amount (wallet excess/arrears
 *        handled by the existing approve logic). Approved payments are only updated.
 *
 * Both reuse the existing handlers in paymentController so wallet settlement, installment phases,
 * CRM lead sync, GSheet sync and delivery de-duplication behave exactly like the old screen.
 */
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const paymentController = require('./paymentController');

// Run an existing express handler and capture its response.
const runHandler = (handler, req) => new Promise((resolve) => {
    const res = {
        statusCode: 200,
        status(code) { this.statusCode = code; return this; },
        json(body) { resolve({ status: this.statusCode, body }); return this; },
        send(body) { resolve({ status: this.statusCode, body }); return this; },
    };
    Promise.resolve(handler(req, res)).catch((e) => resolve({ status: 500, body: { error: e.message } }));
});

const parseSubjects = (raw) => {
    try {
        const arr = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return Array.isArray(arr) ? arr.map((x) => parseInt(x, 10)).filter((x) => x > 0) : [];
    } catch { return []; }
};

const nextMonthISO = () => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().split('T')[0];
};

const appendRemark = (current, note) => (current ? `${current}\n\n${note}` : note);

/** Approve a payment through the existing handlers (monthly/full → paymentAction, installment → approveInstallment). */
const approveViaExisting = async (req, payRecord, { actualAmountPaid, remark, isSelfPicked = false, skipDelivery = false, nextDueDate }) => {
    const body = {
        paymentId: payRecord.id,
        action: 'Approve',
        actualAmountPaid,
        remark,
        isSelfPicked,
        skipDelivery,
    };
    if (parseInt(payRecord.payment_type, 10) === 2) {
        return runHandler(paymentController.approveInstallment, { ...req, body: { ...body, nextDueDate: nextDueDate || nextMonthISO() } });
    }
    return runHandler(paymentController.paymentAction, { ...req, body });
};

// ---------------------------------------------------------------------------
// Institute payment
// ---------------------------------------------------------------------------
exports.instituteApprove = async (req, res) => {
    try {
        const { paymentId, actualAmountPaid, tuteMode = 'courier', subjectIds, remark, nextDueDate } = req.body;
        if (!['given', 'pickup', 'courier'].includes(tuteMode)) return res.status(400).json({ error: 'Invalid tute option' });

        const payRecord = await prisma.payment.findUnique({ where: { id: parseInt(paymentId, 10) } });
        if (!payRecord) return res.status(404).json({ error: 'Payment not found' });
        if (payRecord.status === 1) return res.status(400).json({ error: 'This payment is already approved' });

        const modeLabel = { given: 'tutes given at the institute', pickup: 'self pickup at the institute', courier: 'courier delivery' }[tuteMode];
        const fullRemark = `[Institute Payment] (${modeLabel})${remark ? ` — ${remark}` : ''}`;

        const approved = await approveViaExisting(req, payRecord, {
            actualAmountPaid: actualAmountPaid !== undefined && actualAmountPaid !== '' ? parseFloat(actualAmountPaid) : parseFloat(payRecord.amount || 0),
            remark: fullRemark,
            isSelfPicked: tuteMode === 'given',
            skipDelivery: tuteMode !== 'given', // 'given' → existing logic records it as Delivered
            nextDueDate,
        });
        if (approved.status >= 400) return res.status(approved.status).json(approved.body);

        if (tuteMode === 'given') {
            return res.status(200).json({ message: 'Institute payment approved — tutes marked as given' });
        }

        // Send the selected subjects to the delivery department.
        const existing = await prisma.delivery.findUnique({ where: { paymentId: payRecord.id } });
        if (existing) return res.status(200).json({ message: 'Institute payment approved (delivery already exists)', deliveryId: existing.id });

        let subIds = parseSubjects(payRecord.subjects);
        if (Array.isArray(subjectIds)) {
            const wanted = subjectIds.map((x) => parseInt(x, 10));
            subIds = subIds.filter((id) => wanted.includes(id));
        }
        if (subIds.length === 0) {
            return res.status(200).json({ message: 'Institute payment approved — no subjects selected for tutes', warning: 'NO_SUBJECTS' });
        }

        const courses = await prisma.course.findMany({ where: { id: { in: subIds } } });
        const fresh = await prisma.payment.findUnique({ where: { id: payRecord.id } });
        const items = await paymentController.getDeliverableCoursesForPayment(fresh, courses);
        if (!items || items.length === 0) {
            return res.status(200).json({ message: 'Institute payment approved — the selected subjects have no tutes set to deliver in Content Hub', warning: 'NO_TUTES' });
        }

        const pType = parseInt(fresh.payment_type, 10);
        const delivery = await prisma.delivery.create({
            data: {
                paymentId: fresh.id,
                studentId: String(fresh.studentId),
                businessId: fresh.businessId,
                paymentType: pType === 1 ? 'Monthly' : pType === 2 ? 'Installment' : 'Full',
                status: 'Pending',
                packRemark: tuteMode === 'pickup' ? 'SELF PICKUP — student will collect from the institute' : null,
                items: {
                    create: items.map((it) => ({
                        courseId: it.courseId,
                        tuteName: it.tuteName || 'Tute',
                        tuteImage: it.tuteImage || null,
                        quantity: it.quantity || 1,
                    })),
                },
            },
        });

        return res.status(200).json({ message: `Institute payment approved — sent to delivery (${tuteMode === 'pickup' ? 'self pickup' : 'courier'})`, deliveryId: delivery.id });
    } catch (error) {
        console.error('instituteApprove error:', error);
        return res.status(500).json({ error: 'Failed to approve institute payment' });
    }
};

// ---------------------------------------------------------------------------
// Adjust payment
// ---------------------------------------------------------------------------
exports.adjustPayment = async (req, res) => {
    try {
        const {
            paymentId, reason, businessId, batchId, groupId,
            subjects, customPrices, actualAmountPaid, nextDueDate,
        } = req.body;

        if (!reason || !String(reason).trim()) return res.status(400).json({ error: 'A reason is required to adjust a payment' });
        if (!Array.isArray(subjects) || subjects.length === 0) return res.status(400).json({ error: 'Select at least one subject' });

        const payRecord = await prisma.payment.findUnique({ where: { id: parseInt(paymentId, 10) } });
        if (!payRecord) return res.status(404).json({ error: 'Payment not found' });
        if ([2, 5].includes(payRecord.status)) return res.status(400).json({ error: 'Rejected or trashed payments cannot be adjusted' });

        const subjectIds = subjects.map((x) => parseInt(x, 10)).filter((x) => x > 0);

        // Expected total = sum of the (custom) subject prices.
        const courses = await prisma.course.findMany({ where: { id: { in: subjectIds } }, select: { id: true, price: true, name: true, code: true } });
        let academic = [];
        try {
            if (subjectIds.length > 0) {
                academic = await prisma.$queryRawUnsafe(`SELECT id, name, code FROM AcademicSubject WHERE id IN (${subjectIds.join(',')})`);
            }
        } catch (e) {}
        const allSubjectsList = [...courses, ...(academic || []).map(a => ({ id: a.id, name: a.name, code: a.code || 'ERP', price: 0 }))];
        const priceMap = {};
        let expected = 0;
        subjectIds.forEach((id) => {
            const c = allSubjectsList.find((x) => x.id === id);
            const custom = customPrices && customPrices[id] !== undefined && customPrices[id] !== '' ? parseFloat(customPrices[id]) : null;
            const price = custom !== null && !Number.isNaN(custom) ? custom : parseFloat(c?.price || 0);
            priceMap[id] = price;
            expected += price;
        });

        // Safety fallback: if all subject prices were 0 and payment already had an expected amount, retain it
        if (expected === 0 && payRecord.amount > 0) {
            expected = parseFloat(payRecord.amount);
        }

        // 1) Move to another business / batch / group when asked.
        const placement = {};
        if (businessId) placement.businessId = parseInt(businessId, 10);
        if (batchId) placement.batchId = parseInt(batchId, 10);
        if (groupId) placement.groupId = parseInt(groupId, 10);
        if (Object.keys(placement).length) {
            await prisma.payment.update({ where: { id: payRecord.id }, data: placement });
        }

        // 2) Subjects + prices (also re-syncs an existing delivery).
        //    Pending → amount = expected, then approved below with the paid amount (wallet handled there).
        //    Already approved → amount = paid, so the excess/arrears is recorded on the payment.
        const isOpen = [0, 3, 4].includes(payRecord.status);
        const paid = actualAmountPaid !== undefined && actualAmountPaid !== '' ? parseFloat(actualAmountPaid) : expected;
        const upd = await runHandler(paymentController.updatePaymentDetails, {
            ...req,
            body: { paymentId: payRecord.id, subjects: subjectIds, customPrices: priceMap, amount: isOpen ? expected : paid },
        });
        if (upd.status >= 400) return res.status(upd.status).json(upd.body);

        // 3) Audit note.
        const changes = [];
        if (placement.businessId && placement.businessId !== payRecord.businessId) changes.push('business');
        if (placement.batchId && placement.batchId !== payRecord.batchId) changes.push('intake');
        if (placement.groupId && placement.groupId !== payRecord.groupId) changes.push('payment group');
        const before = parseSubjects(payRecord.subjects);
        if (before.sort().join(',') !== [...subjectIds].sort().join(',')) changes.push('subjects');
        const breakdown = subjectIds.map((id) => {
            const c = allSubjectsList.find((x) => x.id === id);
            return `${c?.code || c?.name || id}: LKR ${priceMap[id].toLocaleString()}`;
        }).join(' | ');
        const note = `[ADJUSTED]: ${String(reason).trim()}\nExpected LKR ${expected.toLocaleString()} · Paid LKR ${paid.toLocaleString()}${changes.length ? ` · Changed: ${changes.join(', ')}` : ''}\nBreakdown: ${breakdown}`;

        const current = await prisma.payment.findUnique({ where: { id: payRecord.id } });
        const adminId = req.user?.userId || req.user?.id;
        await prisma.payment.update({
            where: { id: payRecord.id },
            data: { remark: appendRemark(current.remark, note), ...(adminId ? { actionedById: parseInt(adminId, 10) } : {}) },
        });

        // 4) Approve pending / post-pay payments with the amount actually paid.
        if (isOpen) {
            const fresh = await prisma.payment.findUnique({ where: { id: payRecord.id } });
            const approved = await approveViaExisting(req, fresh, { actualAmountPaid: paid, remark: '', nextDueDate });
            if (approved.status >= 400) return res.status(approved.status).json(approved.body);
            return res.status(200).json({ message: 'Payment adjusted and approved', expected, paid, difference: paid - expected });
        }

        // For already-approved payments:
        const oldExcess = parseFloat(payRecord.excessAmount || 0);
        const oldArrears = parseFloat(payRecord.arrearsAmount || 0);
        const oldDiff = oldExcess - oldArrears;
        const newDiff = paid - expected;
        const netWalletChange = newDiff - oldDiff;

        if (netWalletChange !== 0 && payRecord.studentId) {
            await prisma.user.update({
                where: { id: payRecord.studentId },
                data: { walletBalance: { increment: netWalletChange } }
            });
        }

        const excessAmount = newDiff > 0 ? newDiff : 0;
        const arrearsAmount = newDiff < 0 ? Math.abs(newDiff) : 0;
        await prisma.payment.update({
            where: { id: payRecord.id },
            data: {
                excessAmount,
                arrearsAmount,
                amount: paid
            }
        });

        return res.status(200).json({ message: 'Payment adjusted and wallet updated', expected, paid, difference: newDiff, netWalletChange });
    } catch (error) {
        console.error('adjustPayment error:', error);
        return res.status(500).json({ error: 'Failed to adjust payment' });
    }
};
