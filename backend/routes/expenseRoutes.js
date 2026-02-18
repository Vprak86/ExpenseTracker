import express from 'express';
import {
    createExpense,
    getExpenses,
    updateExpense,
    deleteExpense,
    getStats,
    getCategoryAnalytics,
    getMonthlyAnalytics
} from '../controllers/expenseController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Expense CRUD routes
router.route('/')
    .post(createExpense)
    .get(getExpenses);

router.route('/:id')
    .put(updateExpense)
    .delete(deleteExpense);

// Analytics routes
router.get('/stats/dashboard', getStats);
router.get('/analytics/category', getCategoryAnalytics);
router.get('/analytics/monthly', getMonthlyAnalytics);

export default router;
