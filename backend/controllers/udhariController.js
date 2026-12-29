import Udhari from '../models/Udhari.js';
import mongoose from 'mongoose';
import { roundMoney, escapeRegex, endOfDay } from '../utils/helpers.js';

const isValidAmount = (value) => Number.isFinite(Number(value)) && roundMoney(Number(value)) > 0;

// Helper: derive status from remaining amount
const deriveStatus = (remainingAmount) => (remainingAmount <= 0 ? 'settled' : 'pending');

// @desc    Create new Udhari record
// @route   POST /api/udhari
// @access  Private
export const createUdhari = async (req, res) => {
    try {
        const { personName, phoneNumber, type, amount, transactionDate, dueDate, notes } = req.body;

        if (!personName || !type || !amount) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide person name, type, and amount'
            });
        }

        if ([personName, phoneNumber, notes].some((v) => v != null && typeof v !== 'string')) {
            return res.status(400).json({ status: 'error', message: 'Name, phone and notes must be text' });
        }

        if (!['lent', 'borrowed'].includes(type)) {
            return res.status(400).json({
                status: 'error',
                message: 'Type must be either lent or borrowed'
            });
        }

        if (!isValidAmount(amount)) {
            return res.status(400).json({
                status: 'error',
                message: 'Amount must be greater than 0'
            });
        }

        if (dueDate && transactionDate && new Date(dueDate) < new Date(transactionDate)) {
            return res.status(400).json({
                status: 'error',
                message: 'Due date must not be earlier than the transaction date'
            });
        }

        const udhari = await Udhari.create({
            userId: req.user.id,
            personName: personName.trim(),
            phoneNumber: phoneNumber ? phoneNumber.trim() : '',
            type,
            amount: roundMoney(Number(amount)),
            transactionDate: transactionDate || Date.now(),
            dueDate: dueDate || null,
            notes: notes || ''
        });

        res.status(201).json({
            status: 'success',
            message: 'Udhari record created successfully',
            data: { udhari }
        });
    } catch (error) {
        console.error('Create udhari error:', error);

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map((err) => err.message);
            return res.status(400).json({
                status: 'error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({
            status: 'error',
            message: 'Error creating udhari record'
        });
    }
};

// @desc    Get all Udhari records with filters
// @route   GET /api/udhari?type=lent&status=pending&search=rahul&startDate=&endDate=
// @access  Private
export const getUdhariRecords = async (req, res) => {
    try {
        const { type, status, search, startDate, endDate } = req.query;

        const query = { userId: req.user.id };

        if (type && ['lent', 'borrowed'].includes(type)) {
            query.type = type;
        }

        if (startDate || endDate) {
            query.transactionDate = {};
            if (startDate) query.transactionDate.$gte = new Date(startDate);
            if (endDate) query.transactionDate.$lte = endOfDay(endDate);
        }

        if (search) {
            query.personName = { $regex: escapeRegex(search), $options: 'i' };
        }

        const records = await Udhari.find(query).sort({ transactionDate: -1, createdAt: -1 });

        let filtered = records;
        if (status) {
            const now = new Date();
            filtered = records.filter((record) => {
                const remaining = record.remainingAmount;
                const recordStatus = remaining <= 0 ? 'settled' : 'pending';
                const isOverdue =
                    recordStatus === 'pending' && record.dueDate && new Date(record.dueDate) < now;

                if (status === 'pending') return recordStatus === 'pending';
                if (status === 'settled') return recordStatus === 'settled';
                if (status === 'overdue') return isOverdue;
                return true;
            });
        }

        res.status(200).json({
            status: 'success',
            results: filtered.length,
            data: { udhari: filtered }
        });
    } catch (error) {
        console.error('Get udhari records error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching udhari records'
        });
    }
};

// @desc    Get individual Udhari record with payment history
// @route   GET /api/udhari/:id
// @access  Private
export const getUdhariRecord = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid udhari record ID'
            });
        }

        const record = await Udhari.findById(id);

        if (!record) {
            return res.status(404).json({
                status: 'error',
                message: 'Udhari record not found'
            });
        }

        if (record.userId.toString() !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'Not authorized to access this record'
            });
        }

        res.status(200).json({
            status: 'success',
            data: { udhari: record }
        });
    } catch (error) {
        console.error('Get udhari record error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching udhari record'
        });
    }
};
// @desc    Update Udhari record details
// @route   PUT /api/udhari/:id
// @access  Private
export const updateUdhari = async (req, res) => {
    try {
        const { id } = req.params;
        const { personName, phoneNumber, type, amount, transactionDate, dueDate, notes } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid udhari record ID'
            });
        }

        let record = await Udhari.findById(id);

        if (!record) {
            return res.status(404).json({
                status: 'error',
                message: 'Udhari record not found'
            });
        }

        if (record.userId.toString() !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'Not authorized to update this record'
            });
        }

        if ([personName, phoneNumber, notes].some((v) => v != null && typeof v !== 'string')) {
            return res.status(400).json({ status: 'error', message: 'Name, phone and notes must be text' });
        }

        if (type && !['lent', 'borrowed'].includes(type)) {
            return res.status(400).json({
                status: 'error',
                message: 'Type must be either lent or borrowed'
            });
        }

        if (amount !== undefined && !isValidAmount(amount)) {
            return res.status(400).json({
                status: 'error',
                message: 'Amount must be greater than 0'
            });
        }

        if (amount !== undefined && roundMoney(Number(amount)) < record.totalPayments) {
            return res.status(400).json({
                status: 'error',
                message: `Amount cannot be less than the ₹${record.totalPayments} already paid`
            });
        }

        const effectiveTransactionDate = transactionDate || record.transactionDate;
        const effectiveDueDate = dueDate !== undefined ? dueDate : record.dueDate;
        if (effectiveDueDate && new Date(effectiveDueDate) < new Date(effectiveTransactionDate)) {
            return res.status(400).json({
                status: 'error',
                message: 'Due date must not be earlier than the transaction date'
            });
        }

        record.personName = personName != null ? personName.trim() : record.personName;
        record.phoneNumber = phoneNumber != null ? phoneNumber.trim() : record.phoneNumber;
        record.type = type !== undefined ? type : record.type;
        record.amount = amount !== undefined ? roundMoney(Number(amount)) : record.amount;
        record.transactionDate = transactionDate !== undefined ? transactionDate : record.transactionDate;
        record.dueDate = dueDate !== undefined ? (dueDate || null) : record.dueDate;
        record.notes = notes !== undefined ? notes : record.notes;

        await record.save();

        res.status(200).json({
            status: 'success',
            message: 'Udhari record updated successfully',
            data: { udhari: record }
        });
    } catch (error) {
        console.error('Update udhari error:', error);

        if (error.name === 'VersionError') {
            return res.status(409).json({
                status: 'error',
                message: 'This record changed at the same time. Refresh and try again.'
            });
        }

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map((err) => err.message);
            return res.status(400).json({
                status: 'error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({
            status: 'error',
            message: 'Error updating udhari record'
        });
    }
};
// @desc    Delete Udhari record
// @route   DELETE /api/udhari/:id
// @access  Private
export const deleteUdhari = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid udhari record ID'
            });
        }

        const record = await Udhari.findById(id);

        if (!record) {
            return res.status(404).json({
                status: 'error',
                message: 'Udhari record not found'
            });
        }

        if (record.userId.toString() !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'Not authorized to delete this record'
            });
        }

        await Udhari.findByIdAndDelete(id);

        res.status(200).json({
            status: 'success',
            message: 'Udhari record deleted successfully'
        });
    } catch (error) {
        console.error('Delete udhari error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error deleting udhari record'
        });
    }
};

// @desc    Record a payment / repayment against a Udhari record
// @route   POST /api/udhari/:id/payments
// @access  Private
export const recordPayment = async (req, res) => {
    try {
        const { id } = req.params;
        const { amount, paymentDate, notes } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid udhari record ID'
            });
        }

        if (!isValidAmount(amount)) {
            return res.status(400).json({
                status: 'error',
                message: 'Payment amount must be greater than 0'
            });
        }

        const record = await Udhari.findById(id);

        if (!record) {
            return res.status(404).json({
                status: 'error',
                message: 'Udhari record not found'
            });
        }

        if (record.userId.toString() !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'Not authorized to record payment for this record'
            });
        }

        const remainingBefore = record.remainingAmount;

        if (roundMoney(Number(amount)) > remainingBefore) {
            return res.status(400).json({
                status: 'error',
                message: `Payment amount cannot exceed outstanding balance of ₹${remainingBefore.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
            });
        }

        record.payments.push({
            amount: roundMoney(Number(amount)),
            paymentDate: paymentDate || Date.now(),
            notes: notes || ''
        });

        await record.save();

        const remainingAfter = record.remainingAmount;
        const status = deriveStatus(remainingAfter);

        res.status(201).json({
            status: 'success',
            message:
                status === 'settled'
                    ? 'Payment recorded. Record is now settled.'
                    : 'Payment recorded successfully',
            data: {
                udhari: record,
                payment: record.payments[record.payments.length - 1],
                remainingAmount: remainingAfter,
                status
            }
        });
    } catch (error) {
        console.error('Record payment error:', error);

        if (error.name === 'VersionError') {
            return res.status(409).json({
                status: 'error',
                message: 'This record changed at the same time. Refresh and try again.'
            });
        }

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map((err) => err.message);
            return res.status(400).json({
                status: 'error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({
            status: 'error',
            message: 'Error recording payment'
        });
    }
};
// @desc    Get Udhari-specific analytics
// @route   GET /api/udhari/analytics?startDate=&endDate=
// @access  Private
export const getUdhariAnalytics = async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const matchStage = { userId: new mongoose.Types.ObjectId(req.user.id) };

        if (startDate || endDate) {
            matchStage.transactionDate = {};
            if (startDate) matchStage.transactionDate.$gte = new Date(startDate);
            if (endDate) matchStage.transactionDate.$lte = endOfDay(endDate);
        }

        const overview = await Udhari.aggregate([
            { $match: matchStage },
            {
                $addFields: {
                    totalPayments: {
                        $reduce: {
                            input: '$payments',
                            initialValue: 0,
                            in: { $add: ['$$value', '$$this.amount'] }
                        }
                    },
                    paymentsByType: {
                        lent: {
                            $cond: [
                                { $eq: ['$type', 'lent'] },
                                {
                                    $reduce: {
                                        input: '$payments',
                                        initialValue: 0,
                                        in: { $add: ['$$value', '$$this.amount'] }
                                    }
                                },
                                0
                            ]
                        },
                        borrowed: {
                            $cond: [
                                { $eq: ['$type', 'borrowed'] },
                                {
                                    $reduce: {
                                        input: '$payments',
                                        initialValue: 0,
                                        in: { $add: ['$$value', '$$this.amount'] }
                                    }
                                },
                                0
                            ]
                        }
                    },
                    remainingAmount: {
                        $subtract: [
                            '$amount',
                            {
                                $reduce: {
                                    input: '$payments',
                                    initialValue: 0,
                                    in: { $add: ['$$value', '$$this.amount'] }
                                }
                            }
                        ]
                    }
                }
            },
            { $addFields: { remainingAmount: { $round: ['$remainingAmount', 2] } } },
            {
                $group: {
                    _id: null,
                    totalLent: {
                        $sum: { $cond: [{ $eq: ['$type', 'lent'] }, '$amount', 0] }
                    },
                    totalBorrowed: {
                        $sum: { $cond: [{ $eq: ['$type', 'borrowed'] }, '$amount', 0] }
                    },
                    totalReceived: { $sum: '$paymentsByType.lent' },
                    totalRepaid: { $sum: '$paymentsByType.borrowed' },
                    pendingReceivable: {
                        $sum: { $cond: [{ $eq: ['$type', 'lent'] }, '$remainingAmount', 0] }
                    },
                    pendingPayable: {
                        $sum: { $cond: [{ $eq: ['$type', 'borrowed'] }, '$remainingAmount', 0] }
                    },
                    totalRecords: { $sum: 1 },
                    settledCount: { $sum: { $cond: [{ $lte: ['$remainingAmount', 0] }, 1, 0] } },
                    pendingCount: { $sum: { $cond: [{ $gt: ['$remainingAmount', 0] }, 1, 0] } }
                }
            }
        ]);

        const stats = overview[0] || {
            totalLent: 0,
            totalBorrowed: 0,
            totalReceived: 0,
            totalRepaid: 0,
            pendingReceivable: 0,
            pendingPayable: 0,
            totalRecords: 0,
            settledCount: 0,
            pendingCount: 0
        };

        for (const key of ['totalLent', 'totalBorrowed', 'totalReceived', 'totalRepaid', 'pendingReceivable', 'pendingPayable']) {
            stats[key] = roundMoney(stats[key]);
        }
        const netOutstanding = roundMoney(stats.pendingReceivable - stats.pendingPayable);

        const monthlyActivity = await Udhari.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: {
                        year: { $year: '$transactionDate' },
                        month: { $month: '$transactionDate' },
                        type: '$type'
                    },
                    total: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } }
        ]);

        res.status(200).json({
            status: 'success',
            data: {
                analytics: {
                    ...stats,
                    netOutstanding
                },
                monthlyActivity
            }
        });
    } catch (error) {
        console.error('Get udhari analytics error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching udhari analytics'
        });
    }
};