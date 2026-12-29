import mongoose from 'mongoose';
import { roundMoney } from '../utils/helpers.js';

const paymentSchema = new mongoose.Schema(
    {
        amount: {
            type: Number,
            required: [true, 'Payment amount is required'],
            min: [0.01, 'Payment amount must be greater than 0']
        },
        paymentDate: {
            type: Date,
            required: [true, 'Payment date is required'],
            default: Date.now
        },
        notes: {
            type: String,
            trim: true,
            maxlength: [500, 'Notes cannot exceed 500 characters']
        }
    },
    { _id: true, timestamps: false }
);

const udhariSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        personName: {
            type: String,
            required: [true, 'Person name is required'],
            trim: true,
            maxlength: [100, 'Person name cannot exceed 100 characters']
        },
        phoneNumber: {
            type: String,
            trim: true,
            maxlength: [20, 'Phone number cannot exceed 20 characters']
        },
        type: {
            type: String,
            required: true,
            enum: {
                values: ['lent', 'borrowed'],
                message: 'Type must be either lent or borrowed'
            }
        },
        amount: {
            type: Number,
            required: [true, 'Amount is required'],
            min: [0.01, 'Amount must be greater than 0']
        },
        transactionDate: {
            type: Date,
            required: [true, 'Transaction date is required'],
            default: Date.now
        },
        dueDate: {
            type: Date
        },
        notes: {
            type: String,
            trim: true,
            maxlength: [500, 'Notes cannot exceed 500 characters']
        },
        payments: [paymentSchema]
    },
    {
        timestamps: true, // Adds createdAt and updatedAt automatically
        optimisticConcurrency: true // Rejects a save if the record changed meanwhile (double payments)
    }
);

// Index for efficient user-based queries
udhariSchema.index({ userId: 1, type: 1 });
udhariSchema.index({ userId: 1, transactionDate: -1 });
udhariSchema.index({ userId: 1, personName: 1 });

// Virtual: total amount paid/repaid so far
udhariSchema.virtual('totalPayments').get(function () {
    return roundMoney((this.payments || []).reduce((sum, p) => sum + (p.amount || 0), 0));
});

// Virtual: remaining outstanding amount
udhariSchema.virtual('remainingAmount').get(function () {
    return roundMoney(this.amount - this.totalPayments);
});

// Virtual: derived payment status
udhariSchema.virtual('status').get(function () {
    return this.remainingAmount <= 0 ? 'settled' : 'pending';
});

// Virtual: is overdue (pending and due date has passed)
udhariSchema.virtual('isOverdue').get(function () {
    if (this.status === 'settled') return false;
    if (!this.dueDate) return false;
    return new Date(this.dueDate) < new Date();
});

// Ensure virtuals are included in JSON responses
udhariSchema.set('toJSON', { virtuals: true });
udhariSchema.set('toObject', { virtuals: true });

const Udhari = mongoose.model('Udhari', udhariSchema);

export default Udhari;
