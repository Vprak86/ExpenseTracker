import express from 'express';
import {
    createUdhari,
    getUdhariRecords,
    getUdhariRecord,
    updateUdhari,
    deleteUdhari,
    recordPayment,
    getUdhariAnalytics
} from '../controllers/udhariController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All Udhari routes are protected
router.use(protect);

// Udhari CRUD routes
router.route('/').post(createUdhari).get(getUdhariRecords);

// Udhari analytics (must be defined before /:id route)
router.get('/analytics', getUdhariAnalytics);

router.route('/:id').get(getUdhariRecord).put(updateUdhari).delete(deleteUdhari);

// Record payment / repayment against a Udhari record
router.route('/:id/payments').post(recordPayment);

export default router;
