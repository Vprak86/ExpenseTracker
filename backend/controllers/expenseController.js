import Expense from '../models/Expense.js';
import mongoose from 'mongoose';
import { escapeRegex, endOfDay } from '../utils/helpers.js';

// @desc    Create new expense
// @route   POST /api/expenses
// @access  Private
export const createExpense = async (req, res) => {
    try {
        const { title, amount, category, type, date, notes } = req.body;

        // Validate required fields
        if (!title || !amount || !category || !type) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide title, amount, category, and type'
            });
        }

        const expense = await Expense.create({
            userId: req.user.id,
            title,
            amount,
            category,
            type,
            date: date || Date.now(),
            notes
        });

        res.status(201).json({
            status: 'success',
            message: 'Expense created successfully',
            data: { expense }
        });
    } catch (error) {
        console.error('Create expense error:', error);

        if (error.name === 'CastError') {
            return res.status(400).json({ status: 'error', message: `Invalid value for ${error.path}` });
        }

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                status: 'error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({
            status: 'error',
            message: 'Error creating expense'
        });
    }
};

// @desc    Get all expenses with filters
// @route   GET /api/expenses?category=Food&startDate=2024-01-01&endDate=2024-12-31&search=grocery
// @access  Private
export const getExpenses = async (req, res) => {
    try {
        const { category, startDate, endDate, search, type } = req.query;

        // Build query
        const query = { userId: req.user.id };

        if (category) {
            query.category = category;
        }

        if (type) {
            query.type = type;
        }

        if (startDate || endDate) {
            query.date = {};
            if (startDate) {
                query.date.$gte = new Date(startDate);
            }
            if (endDate) {
                query.date.$lte = endOfDay(endDate);
            }
        }

        if (search) {
            query.title = { $regex: escapeRegex(search), $options: 'i' }; // Case-insensitive search
        }

        const limit = Math.max(parseInt(req.query.limit, 10) || 0, 0); // 0 = no limit
        const expenses = await Expense.find(query).sort({ date: -1, createdAt: -1 }).limit(limit);

        res.status(200).json({
            status: 'success',
            results: expenses.length,
            data: { expenses }
        });
    } catch (error) {
        console.error('Get expenses error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching expenses'
        });
    }
};

// @desc    Update expense
// @route   PUT /api/expenses/:id
// @access  Private
export const updateExpense = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid expense ID'
            });
        }

        // Find expense
        let expense = await Expense.findById(id);

        if (!expense) {
            return res.status(404).json({
                status: 'error',
                message: 'Expense not found'
            });
        }

        // Check ownership
        if (expense.userId.toString() !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'Not authorized to update this expense'
            });
        }

        // Update expense
        // Only these fields may be changed by the client (never userId)
        const updates = {};
        for (const field of ['title', 'amount', 'category', 'type', 'date', 'notes']) {
            if (req.body[field] !== undefined) updates[field] = req.body[field];
        }

        expense = await Expense.findByIdAndUpdate(
            id,
            updates,
            { returnDocument: 'after', runValidators: true }
        );

        res.status(200).json({
            status: 'success',
            message: 'Expense updated successfully',
            data: { expense }
        });
    } catch (error) {
        console.error('Update expense error:', error);

        if (error.name === 'CastError') {
            return res.status(400).json({ status: 'error', message: `Invalid value for ${error.path}` });
        }

        if (error.name === 'ValidationError') {
            const messages = Object.values(error.errors).map(err => err.message);
            return res.status(400).json({
                status: 'error',
                message: messages.join(', ')
            });
        }

        res.status(500).json({
            status: 'error',
            message: 'Error updating expense'
        });
    }
};

// @desc    Delete expense
// @route   DELETE /api/expenses/:id
// @access  Private
export const deleteExpense = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid expense ID'
            });
        }

        const expense = await Expense.findById(id);

        if (!expense) {
            return res.status(404).json({
                status: 'error',
                message: 'Expense not found'
            });
        }

        // Check ownership
        if (expense.userId.toString() !== req.user.id) {
            return res.status(403).json({
                status: 'error',
                message: 'Not authorized to delete this expense'
            });
        }

        await Expense.findByIdAndDelete(id);

        res.status(200).json({
            status: 'success',
            message: 'Expense deleted successfully'
        });
    } catch (error) {
        console.error('Delete expense error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error deleting expense'
        });
    }
};

// @desc    Get dashboard statistics
// @route   GET /api/expenses/stats
// @access  Private
export const getStats = async (req, res) => {
    try {
        const expenses = await Expense.find({ userId: req.user.id });

        const totalIncome = expenses
            .filter(exp => exp.type === 'income')
            .reduce((sum, exp) => sum + exp.amount, 0);

        const totalExpenses = expenses
            .filter(exp => exp.type === 'expense')
            .reduce((sum, exp) => sum + exp.amount, 0);

        const balance = totalIncome - totalExpenses;

        res.status(200).json({
            status: 'success',
            data: {
                totalIncome,
                totalExpenses,
                balance,
                transactionCount: expenses.length
            }
        });
    } catch (error) {
        console.error('Get stats error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching statistics'
        });
    }
};

// @desc    Get category-wise analytics
// @route   GET /api/expenses/analytics/category
// @access  Private
export const getCategoryAnalytics = async (req, res) => {
    try {
        const analytics = await Expense.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(req.user.id), type: 'expense' } },
            {
                $group: {
                    _id: '$category',
                    total: { $sum: '$amount' },
                    count: { $sum: 1 }
                }
            },
            { $sort: { total: -1 } }
        ]);

        res.status(200).json({
            status: 'success',
            data: { analytics }
        });
    } catch (error) {
        console.error('Get category analytics error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching category analytics'
        });
    }
};

// @desc    Get monthly analytics
// @route   GET /api/expenses/analytics/monthly
// @access  Private
export const getMonthlyAnalytics = async (req, res) => {
    try {
        const analytics = await Expense.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(req.user.id) } },
            {
                $group: {
                    _id: {
                        year: { $year: '$date' },
                        month: { $month: '$date' },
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
            data: { analytics }
        });
    } catch (error) {
        console.error('Get monthly analytics error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Error fetching monthly analytics'
        });
    }
};
