import { useState, useEffect, useCallback, useRef } from 'react';
import {
    FiPlus, FiEdit2, FiTrash2, FiUser, FiPhone, FiClock,
    FiCreditCard, FiRefreshCcw, FiArrowUp, FiArrowDown,
    FiList, FiX, FiAlertCircle, FiChevronUp, FiChevronDown
} from 'react-icons/fi';
import { Bar } from 'react-chartjs-2';
import {
    Chart as ChartJS, CategoryScale, LinearScale, BarElement,
    Title, Tooltip, Legend
} from 'chart.js';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import { udhariApi } from '../utils/udhariApi';
import { toInputDate } from '../utils/date';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

const UDHARI_TYPE_COLORS = {
    lent: 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300',
    borrowed: 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
};

const STATUS_COLORS = {
    pending: 'bg-yellow-100 dark:bg-yellow-900 text-yellow-700 dark:text-yellow-300',
    settled: 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300',
    overdue: 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
};

const formatCurrency = (value) =>
    Number(value || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString('en-IN') : '-';

const isOverdue = (record) => {
    if (!record || record.status === 'settled') return false;
    if (!record.dueDate) return false;
    // overdue from the day after the due date
    return record.dueDate.slice(0, 10) < toInputDate();
};

const Udhari = () => {
    const [records, setRecords] = useState([]);
    const [analytics, setAnalytics] = useState(null);
    const [monthlyActivity, setMonthlyActivity] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [showPayment, setShowPayment] = useState(null);
    const [showHistory, setShowHistory] = useState(null);
    const [showDelete, setShowDelete] = useState(null);
    const [deleteConfirmLoading, setDeleteConfirmLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const latestRequest = useRef(0);
    const [formData, setFormData] = useState({
        personName: '', phoneNumber: '', type: 'lent', amount: '',
        transactionDate: '', dueDate: '', notes: ''
    });
    const [formErrors, setFormErrors] = useState({});
    const [paymentData, setPaymentData] = useState({
        amount: '', paymentDate: toInputDate(), notes: ''
    });
    const [paymentErrors, setPaymentErrors] = useState({});
    const [analyticsRange, setAnalyticsRange] = useState('all');
    const [sortBy, setSortBy] = useState(null);
    const [sortOrder, setSortOrder] = useState('asc');

    const handleSort = (key) => {
        if (sortBy === key) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
        } else {
            setSortBy(key);
            setSortOrder('asc');
        }
    };

    const fetchRecords = useCallback(async () => {
        try {
            const params = {};
            if (filter !== 'all') {
                const key = ['pending', 'settled', 'overdue'].includes(filter) ? 'status' : 'type';
                params[key] = filter;
            }
            if (search) params.search = search;
            if (startDate) params.startDate = startDate;
            if (endDate) params.endDate = endDate;
            const requestId = ++latestRequest.current;
            const response = await udhariApi.getRecords(params);
            if (requestId !== latestRequest.current) return; // a newer search is already running
            setRecords(response.data.data.udhari);
        } catch (error) {
            console.error('Error fetching udhari records:', error);
            alert('Failed to fetch udhari records');
        }
    }, [filter, search, startDate, endDate]);

    const fetchAnalytics = useCallback(async () => {
        try {
            let params = {};
            const now = new Date();
            if (analyticsRange === '7d') {
                const d = new Date(); d.setDate(d.getDate() - 7);
                params.startDate = toInputDate(d);
            } else if (analyticsRange === '30d') {
                const d = new Date(); d.setDate(d.getDate() - 30);
                params.startDate = toInputDate(d);
            } else if (analyticsRange === '6m') {
                const d = new Date(); d.setMonth(d.getMonth() - 6);
                params.startDate = toInputDate(d);
            } else if (analyticsRange === 'ytd') {
                params.startDate = `${now.getFullYear()}-01-01`;
            }
            const response = await udhariApi.getAnalytics(params);
            const data = response.data.data;
            setAnalytics(data.analytics);
            setMonthlyActivity(data.monthlyActivity || []);
        } catch (error) {
            console.error('Error fetching udhari analytics:', error);
        }
    }, [analyticsRange]);

    useEffect(() => {
        const loadData = async () => {
            // the full-page spinner is for the first load only, so typing in search keeps focus
            await Promise.all([fetchRecords(), fetchAnalytics()]);
            setLoading(false);
        };
        loadData();
    }, [fetchRecords, fetchAnalytics]);
    const handleFilterChange = (value) => {
        setFilter(value);
    };

    const filteredRecords = records
        .filter((record) => {
            const matchesSearch = record.personName.toLowerCase().includes(search.toLowerCase());
            let matchesFilter = true;
            if (filter === 'lent') matchesFilter = record.type === 'lent';
            if (filter === 'borrowed') matchesFilter = record.type === 'borrowed';
            if (filter === 'pending') matchesFilter = record.status === 'pending';
            if (filter === 'settled') matchesFilter = record.status === 'settled';
            if (filter === 'overdue') matchesFilter = isOverdue(record);
            return matchesSearch && matchesFilter;
        })
        .sort((a, b) => {
            if (!sortBy) return 0;
            let valA, valB;
            if (sortBy === 'personName') {
                valA = (a.personName || '').toLowerCase();
                valB = (b.personName || '').toLowerCase();
            } else if (sortBy === 'amount') {
                valA = a.amount || 0;
                valB = b.amount || 0;
            } else if (sortBy === 'transactionDate') {
                valA = new Date(a.transactionDate || 0).getTime();
                valB = new Date(b.transactionDate || 0).getTime();
            } else if (sortBy === 'dueDate') {
                valA = new Date(a.dueDate || 0).getTime();
                valB = new Date(b.dueDate || 0).getTime();
            }
            if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
            if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
            return 0;
        });

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        const newErrors = {};
        if (!formData.personName.trim()) newErrors.personName = "Person's name is required";
        if (!formData.amount || parseFloat(formData.amount) <= 0) newErrors.amount = 'Amount must be greater than 0';
        if (!formData.transactionDate) newErrors.transactionDate = 'Transaction date is required';
        if (formData.dueDate && formData.transactionDate && new Date(formData.dueDate) < new Date(formData.transactionDate)) {
            newErrors.dueDate = 'Due date must not be earlier than transaction date';
        }
        setFormErrors(newErrors);
        if (Object.keys(newErrors).length > 0 || saving) return;

        setSaving(true);
        try {
            const payload = {
                personName: formData.personName.trim(),
                phoneNumber: formData.phoneNumber.trim(),
                type: formData.type,
                amount: parseFloat(formData.amount),
                transactionDate: formData.transactionDate,
                dueDate: formData.dueDate || null,
                notes: formData.notes.trim()
            };
            if (editingId) {
                await udhariApi.updateRecord(editingId, payload);
                alert('Udhari record updated successfully!');
            } else {
                await udhariApi.createRecord(payload);
                alert('Udhari record added successfully!');
            }
            setShowForm(false);
            setEditingId(null);
            resetForm();
            await fetchRecords();
            await fetchAnalytics();
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to save udhari record');
        } finally {
            setSaving(false);
        }
    };

    const handleEdit = (record) => {
        setFormData({
            personName: record.personName,
            phoneNumber: record.phoneNumber || '',
            type: record.type,
            amount: record.amount,
            transactionDate: record.transactionDate?.slice(0, 10) || '',
            dueDate: record.dueDate?.slice(0, 10) || '',
            notes: record.notes || ''
        });
        setEditingId(record._id);
        setShowForm(true);
    };

    const resetForm = () => {
        setFormData({
            personName: '', phoneNumber: '', type: 'lent', amount: '',
            transactionDate: toInputDate(), dueDate: '', notes: ''
        });
        setFormErrors({});
    };

    const handleDelete = async () => {
        if (!showDelete) return;
        setDeleteConfirmLoading(true);
        try {
            await udhariApi.deleteRecord(showDelete);
            alert('Udhari record deleted successfully!');
            setShowDelete(null);
            await fetchRecords();
            await fetchAnalytics();
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to delete udhari record');
        } finally {
            setDeleteConfirmLoading(false);
        }
    };

    const handlePaymentSubmit = async (e) => {
        e.preventDefault();
        const record = records.find((r) => r._id === showPayment);
        if (!record) return;
        const remaining = record.remainingAmount != null ? record.remainingAmount : record.amount - (record.totalPayments || 0);

        const newErrors = {};
        if (!paymentData.amount || parseFloat(paymentData.amount) <= 0) newErrors.amount = 'Payment amount must be greater than 0';
        if (parseFloat(paymentData.amount) > remaining) {
            newErrors.amount = `Payment cannot exceed outstanding balance of ₹${formatCurrency(remaining)}`;
        }
        setPaymentErrors(newErrors);
        if (Object.keys(newErrors).length > 0 || saving) return;

        setSaving(true);
        try {
            await udhariApi.recordPayment(showPayment, {
                amount: parseFloat(paymentData.amount),
                paymentDate: paymentData.paymentDate,
                notes: paymentData.notes.trim()
            });
            alert('Payment recorded successfully!');
            setShowPayment(null);
            setPaymentData({ amount: '', paymentDate: toInputDate(), notes: '' });
            setPaymentErrors({});
            await fetchRecords();
            await fetchAnalytics();
        } catch (error) {
            alert(error.response?.data?.message || 'Failed to record payment');
        } finally {
            setSaving(false);
        }
    };
    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50 dark:bg-dark-bg">
                <Navbar />
                <div className="flex items-center justify-center h-[calc(100vh-4rem)]">
                    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-500"></div>
                </div>
            </div>
        );
    }

    const lentTotal = records.filter((r) => r.type === 'lent').reduce((s, r) => s + r.amount, 0);
    const borrowedTotal = records.filter((r) => r.type === 'borrowed').reduce((s, r) => s + r.amount, 0);
    const receivedTotal = records.filter((r) => r.type === 'lent').reduce((s, r) => s + (r.totalPayments || 0), 0);
    const repaidTotal = records.filter((r) => r.type === 'borrowed').reduce((s, r) => s + (r.totalPayments || 0), 0);
    const pendingReceivable = records.filter((r) => r.type === 'lent').reduce((s, r) => s + (r.remainingAmount || 0), 0);
    const pendingPayable = records.filter((r) => r.type === 'borrowed').reduce((s, r) => s + (r.remainingAmount || 0), 0);
    const netOutstanding = pendingReceivable - pendingPayable;

    const monthKey = (m) => `${m._id.year}-${String(m._id.month).padStart(2, '0')}`;
    const activityMonths = [...new Set(monthlyActivity.map(monthKey))].sort();

    const historyRecord = showHistory ? records.find((r) => r._id === showHistory) : null;

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-dark-bg">
            <Navbar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
                    <div>
                        <div className="flex items-center gap-2 mb-1">
                            <h1 className="text-3xl font-bold text-gray-800 dark:text-white">Udhari Management</h1>
                            <span className="px-2 py-0.5 rounded text-xs font-medium bg-primary-100 dark:bg-primary-900 text-primary-600 dark:text-primary-400">
                                {filteredRecords.length} record{filteredRecords.length !== 1 ? 's' : ''}
                            </span>
                        </div>
                        <p className="text-gray-600 dark:text-gray-400 mb-3">
                            Track money lent and borrowed
                        </p>
                    </div>
                    <div className="flex items-center space-x-3">
                        <button
                            onClick={() => { resetForm(); setEditingId(null); setShowForm(true); }}
                            className="flex items-center space-x-2 px-5 py-2.5 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-lg transition-colors shadow-sm"
                        >
                            <FiPlus className="w-4 h-4" />
                            <span className="hidden sm:inline">Add Udhari Record</span>
                        </button>
                        <button
                            onClick={() => { fetchRecords(); fetchAnalytics(); }}
                            className="p-2.5 text-gray-500 dark:text-gray-400 hover:text-primary-500 dark:hover:text-primary-400 rounded-lg bg-gray-100 dark:bg-gray-700 border border-gray-200 dark:border-dark-border transition-colors"
                            title="Refresh"
                        >
                            <FiRefreshCcw className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6 mb-8">
                    <StatCard title="Total Lent" value={lentTotal} icon={FiArrowDown} color="text-green-500" />
                    <StatCard title="Total Borrowed" value={borrowedTotal} icon={FiArrowUp} color="text-blue-500" />
                    <StatCard title="Pending Receivable" value={pendingReceivable} icon={FiUser} color="text-green-500" />
                    <StatCard title="Pending Payable" value={pendingPayable} icon={FiUser} color="text-red-500" />
                    <StatCard
                        title="Net Outstanding"
                        value={netOutstanding}
                        icon={FiCreditCard}
                        color={netOutstanding >= 0 ? 'text-green-500' : 'text-red-500'}
                    />
                    <StatCard title="Total Received" value={receivedTotal} icon={FiClock} color="text-green-500" />
                    <StatCard title="Total Repaid" value={repaidTotal} icon={FiClock} color="text-blue-500" />
                </div>
                {/* Filters */}
                <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-6 border border-gray-200 dark:border-dark-border mb-6">
                    <div className="flex flex-wrap items-center gap-4">
                        <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                            <span className="text-gray-500 dark:text-gray-500">Filter:</span>
                            {['all', 'lent', 'borrowed', 'pending', 'settled', 'overdue'].map((key) => {
                                const labels = {
                                    all: 'All Records', lent: 'Lent', borrowed: 'Borrowed',
                                    pending: 'Pending', settled: 'Settled', overdue: 'Overdue'
                                };
                                const active = filter === key;
                                return (
                                    <button
                                        key={key}
                                        onClick={() => handleFilterChange(key)}
                                        className={`px-3 py-1.5 rounded-md text-sm border font-medium transition-colors ${active
                                                ? 'bg-primary-500 text-white border-primary-500'
                                                : 'bg-white dark:bg-dark-bg text-gray-700 dark:text-gray-300 border-gray-300 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-gray-700'
                                            }`}
                                    >
                                        {labels[key]}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex items-center gap-2">
                            <input
                                type="text"
                                placeholder="Search by person's name"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-48 sm:w-64 px-3 py-2 border border-gray-300 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-400">From</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="px-3 py-2 border border-gray-300 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white text-sm"
                            />
                        </div>
                        <div className="flex items-center gap-2">
                            <label className="text-sm text-gray-600 dark:text-gray-400">To</label>
                            <input
                                type="date"
                                value={endDate}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="px-3 py-2 border border-gray-300 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white text-sm"
                            />
                        </div>
                    </div>
                </div>
                {/* Records List */}
                <div className="bg-white dark:bg-dark-card rounded-xl shadow-md border border-gray-200 dark:border-dark-border overflow-hidden mb-6">
                    {filteredRecords.length === 0 ? (
                        <div className="p-16 text-center">
                            <FiAlertCircle className="mx-auto mb-4 w-12 h-12 text-gray-300 dark:text-gray-600" />
                            <p className="text-gray-500 dark:text-gray-400 text-lg">
                                {search || startDate || endDate || filter !== 'all'
                                    ? 'No udhari records match your filters.'
                                    : 'No udhari records yet.'}
                            </p>
                            {!search && !startDate && !endDate && filter === 'all' && (
                                <button
                                    onClick={() => { resetForm(); setEditingId(null); setShowForm(true); }}
                                    className="mt-6 px-6 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                                >
                                    <FiPlus className="mr-2 w-4 h-4" /> Add Your First Record
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full table-auto">

                                <thead className="bg-gray-50 dark:bg-dark-bg">
                                    <tr>
                                        <th
                                            onClick={() => handleSort('personName')}
                                            className="text-left py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300 cursor-pointer whitespace-nowrap"
                                        >
                                            <div className="flex items-center gap-1.5">
                                                Person
                                                {sortBy === 'personName' && (
                                                    sortOrder === 'asc'
                                                        ? <FiChevronUp className="w-3 h-3 text-emerald-500" />
                                                        : <FiChevronDown className="w-3 h-3 text-rose-500" />
                                                )}
                                            </div>
                                        </th>

                                        <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                            Type
                                        </th>

                                        <th
                                            onClick={() => handleSort('amount')}
                                            className="text-right py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300 cursor-pointer whitespace-nowrap"
                                        >
                                            <div className="flex items-center justify-end gap-1.5">
                                                Amount
                                                {sortBy === 'amount' && (
                                                    sortOrder === 'asc'
                                                        ? <FiChevronUp className="w-3 h-3 text-emerald-500" />
                                                        : <FiChevronDown className="w-3 h-3 text-rose-500" />
                                                )}
                                            </div>
                                        </th>

                                        <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                            Received / Repaid
                                        </th>

                                        <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">
                                            Remaining
                                        </th>

                                        <th
                                            onClick={() => handleSort('transactionDate')}
                                            className="text-left py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300 cursor-pointer whitespace-nowrap"
                                        >
                                            <div className="flex items-center gap-1.5">
                                                Date
                                                {sortBy === 'transactionDate' && (
                                                    sortOrder === 'asc'
                                                        ? <FiChevronUp className="w-3 h-3 text-emerald-500" />
                                                        : <FiChevronDown className="w-3 h-3 text-rose-500" />
                                                )}
                                            </div>
                                        </th>

                                        <th
                                            onClick={() => handleSort('dueDate')}
                                            className="text-left py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300 cursor-pointer whitespace-nowrap"
                                        >
                                            <div className="flex items-center gap-1.5">
                                                Due Date
                                                {sortBy === 'dueDate' && (
                                                    sortOrder === 'asc'
                                                        ? <FiChevronUp className="w-3 h-3 text-emerald-500" />
                                                        : <FiChevronDown className="w-3 h-3 text-rose-500" />
                                                )}
                                            </div>
                                        </th>

                                        <th className="text-center py-4 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300 w-32 whitespace-nowrap">
                                            Status
                                        </th>

                                        <th className="text-center py-4 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300 w-36 whitespace-nowrap">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredRecords.map((record) => {
                                        const remaining = record.remainingAmount != null ? record.remainingAmount : record.amount - (record.totalPayments || 0);
                                        const overdue = isOverdue(record);
                                        const status = overdue ? 'overdue' : record.status;
                                        const isLent = record.type === 'lent';
                                        return (
                                            <tr
                                                key={record._id}
                                                className={`border-t border-gray-100 dark:border-dark-border transition-colors bg-white dark:bg-dark-card hover:bg-gray-100 dark:hover:bg-gray-700/40 ${isLent ? 'border-l-2 border-l-green-500 dark:border-l-green-400' : 'border-l-2 border-l-blue-500 dark:border-l-blue-400'}`}
                                            >
                                                <td className="py-4 px-6 text-sm text-gray-800 dark:text-gray-200 font-medium">
                                                    {record.personName}
                                                    {record.phoneNumber && (
                                                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                            <FiPhone className="inline mr-1" /> {record.phoneNumber}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="py-4 px-6 text-sm">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${record.type === 'lent' ? UDHARI_TYPE_COLORS.lent : UDHARI_TYPE_COLORS.borrowed}`}>
                                                        {record.type === 'lent' ? 'Lent' : 'Borrowed'}
                                                    </span>
                                                </td>
                                                <td className={`py-4 px-6 text-right font-semibold text-gray-800 dark:text-gray-200 ${record.type === 'lent' ? 'text-green-600 dark:text-green-400' : 'text-blue-600 dark:text-blue-400'}`}>
                                                    ₹{formatCurrency(record.amount)}
                                                </td>
                                                <td className="py-4 px-6 text-right text-sm text-gray-600 dark:text-gray-400">
                                                    ₹{formatCurrency(record.totalPayments || 0)}
                                                </td>
                                                <td className={`py-4 px-6 text-right font-semibold ${remaining <= 0 ? 'text-green-600 dark:text-green-400' : remaining < 0 ? 'text-rose-500 dark:text-rose-400' : 'text-red-600 dark:text-red-400'}`}>
                                                    ₹{formatCurrency(remaining)}
                                                </td>
                                                <td className="py-4 px-6 text-sm text-gray-600 dark:text-gray-400">
                                                    {formatDate(record.transactionDate)}
                                                </td>
                                                <td className="py-4 px-6 text-sm">
                                                    {record.dueDate ? (
                                                        <span className={`text-xs font-medium ${overdue ? 'text-rose-500 dark:text-rose-400' : 'text-gray-600 dark:text-gray-400'}`}>
                                                            {formatDate(record.dueDate)}
                                                            {overdue && <span className="text-[10px] bg-rose-100 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400 px-1.5 py-0.5 rounded ml-1">Overdue</span>}
                                                        </span>
                                                    ) : (
                                                        <span className="text-gray-400">-</span>
                                                    )}
                                                </td>
                                                <td className="py-4 px-6 text-center">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[status]}`}>
                                                        {status.charAt(0).toUpperCase() + status.slice(1)}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-6 text-center">
                                                    <div className="flex items-center justify-center space-x-1.5">
                                                        <button
                                                            onClick={() => {
                                                                setPaymentData({ amount: '', paymentDate: toInputDate(), notes: '' });
                                                                setPaymentErrors({});
                                                                setShowPayment(record._id);
                                                            }}
                                                            className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors" title="Record Payment"
                                                        >
                                                            <FiClock className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => {
                                                                setShowHistory(record._id);
                                                            }}
                                                            className="p-1.5 text-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded-lg transition-colors" title="View Payment History"
                                                        >
                                                            <FiList className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => handleEdit(record)}
                                                            className="p-1.5 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors" title="Edit"
                                                        >
                                                            <FiEdit2 className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            onClick={() => setShowDelete(record._id)}
                                                            className="p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors" title="Delete"
                                                        >
                                                            <FiTrash2 className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
                {/* Add / Edit Udhari Form Modal */}
                {showForm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowForm(false)}>
                        <div className="bg-white dark:bg-dark-card rounded-xl shadow-2xl p-6 w-full max-w-md border border-gray-200 dark:border-dark-border" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">
                                    {editingId ? 'Edit Udhari Record' : 'Add Udhari Record'}
                                </h2>
                                <button onClick={() => setShowForm(false)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                    <FiX className="w-5 h-5" />
                                </button>
                            </div>
                            <form onSubmit={handleAddSubmit} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Person's Name *
                                        </label>
                                        <input
                                            type="text"
                                            name="personName"
                                            value={formData.personName}
                                            onChange={(e) => setFormData({ ...formData, personName: e.target.value })}
                                            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white ${formErrors.personName ? 'border-red-500' : 'border-gray-300 dark:border-dark-border'}`}
                                            placeholder="e.g., Rahul Sharma"
                                        />
                                        {formErrors.personName && <p className="text-red-500 text-xs mt-1">{formErrors.personName}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Type *
                                        </label>
                                        <select
                                            name="type"
                                            value={formData.type}
                                            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                                            className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white"
                                        >
                                            <option value="lent">Lent</option>
                                            <option value="borrowed">Borrowed</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Phone Number
                                        </label>
                                        <input
                                            type="text"
                                            name="phoneNumber"
                                            value={formData.phoneNumber}
                                            onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white border-gray-300 dark:border-dark-border"
                                            placeholder="e.g., 9876543210"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Amount (₹) *
                                        </label>
                                        <input
                                            type="number"
                                            name="amount"
                                            step="0.01"
                                            min="0"
                                            value={formData.amount}
                                            onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                                            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white ${formErrors.amount ? 'border-red-500' : 'border-gray-300 dark:border-dark-border'}`}
                                            placeholder="0.00"
                                        />
                                        {formErrors.amount && <p className="text-red-500 text-xs mt-1">{formErrors.amount}</p>}
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Transaction Date *
                                        </label>
                                        <input
                                            type="date"
                                            name="transactionDate"
                                            value={formData.transactionDate}
                                            onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })}
                                            className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white ${formErrors.transactionDate ? 'border-red-500' : 'border-gray-300 dark:border-dark-border'}`}
                                        />
                                        {formErrors.transactionDate && <p className="text-red-500 text-xs mt-1">{formErrors.transactionDate}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                            Due Date (Optional)
                                        </label>
                                        <input
                                            type="date"
                                            name="dueDate"
                                            value={formData.dueDate}
                                            onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                                            className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white border-gray-300 dark:border-dark-border"
                                        />
                                        {formErrors.dueDate && <p className="text-red-500 text-xs mt-1">{formErrors.dueDate}</p>}
                                    </div>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Notes (Optional)
                                    </label>
                                    <textarea
                                        name="notes"
                                        value={formData.notes}
                                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                        rows="2"
                                        className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white"
                                        placeholder="Add any additional details..."
                                    />
                                </div>
                                <div className="flex justify-end space-x-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowForm(false)}
                                        className="px-6 py-2 border border-gray-300 dark:border-dark-border text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-bg transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="px-6 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                                    >
                                        {editingId ? 'Update Record' : 'Add Record'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
                {/* Record Payment Modal */}
                {showPayment && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowPayment(null)}>
                        <div className="bg-white dark:bg-dark-card rounded-xl shadow-2xl p-6 w-full max-w-md border border-gray-200 dark:border-dark-border" onClick={(e) => e.stopPropagation()}>
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">Record Payment / Repayment</h2>
                                <button onClick={() => setShowPayment(null)} className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                                    <FiX className="w-5 h-5" />
                                </button>
                            </div>
                            <form onSubmit={handlePaymentSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Payment Amount (₹) *
                                    </label>
                                    <input
                                        type="number"
                                        name="amount"
                                        step="0.01"
                                        min="0"
                                        value={paymentData.amount}
                                        onChange={(e) => setPaymentData({ ...paymentData, amount: e.target.value })}
                                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white ${paymentErrors.amount ? 'border-red-500' : 'border-gray-300 dark:border-dark-border'}`}
                                        placeholder="0.00"
                                    />
                                    {paymentErrors.amount && <p className="text-red-500 text-xs mt-1">{paymentErrors.amount}</p>}
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Payment Date
                                    </label>
                                    <input
                                        type="date"
                                        name="paymentDate"
                                        value={paymentData.paymentDate}
                                        onChange={(e) => setPaymentData({ ...paymentData, paymentDate: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Notes (Optional)
                                    </label>
                                    <textarea
                                        name="notes"
                                        value={paymentData.notes}
                                        onChange={(e) => setPaymentData({ ...paymentData, notes: e.target.value })}
                                        rows="2"
                                        className="w-full px-4 py-2 border border-gray-300 dark:border-dark-border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white"
                                        placeholder="Notes about this payment..."
                                    />
                                </div>
                                <div className="flex justify-end space-x-3 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setShowPayment(null)}
                                        className="px-6 py-2 border border-gray-300 dark:border-dark-border text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-bg transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="px-6 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                                    >
                                        Record Payment
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
                {/* Delete Confirmation Modal */}
                {showDelete && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={() => setShowDelete(null)}>
                        <div className="bg-white dark:bg-dark-card rounded-xl shadow-2xl p-6 w-full max-w-md border border-gray-200 dark:border-dark-border" onClick={(e) => e.stopPropagation()}>
                            <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">Delete Record</h2>
                            <p className="text-gray-600 dark:text-gray-400 mb-6">
                                Are you sure you want to delete this Udhari record? This action cannot be undone.
                            </p>
                            <div className="flex justify-end space-x-3">
                                <button
                                    onClick={() => setShowDelete(null)}
                                    className="px-6 py-2 border border-gray-300 dark:border-dark-border text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-dark-bg transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleDelete}
                                    disabled={deleteConfirmLoading}
                                    className="px-6 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors disabled:opacity-50"
                                >
                                    {deleteConfirmLoading ? 'Deleting...' : 'Delete'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {/* Payment History Modal */}
                {showHistory && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
                        onClick={() => setShowHistory(null)}
                    >
                        <div
                            className="bg-white dark:bg-dark-card rounded-xl shadow-2xl p-6 w-full max-w-md border border-gray-200 dark:border-dark-border"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-semibold text-gray-800 dark:text-white">Payment History</h2>
                                <button
                                    onClick={() => setShowHistory(null)}
                                    className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                                >
                                    <FiX className="w-5 h-5" />
                                </button>
                            </div>

                            {historyRecord ? (
                                <>
                                    <div className="flex items-center space-x-4 mb-6">
                                        <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-full text-primary-500 dark:text-primary-400">
                                            <FiUser className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <p className="text-lg font-medium text-gray-800 dark:text-white">
                                                {historyRecord.personName}
                                            </p>
                                            <p className="text-sm text-gray-500 dark:text-gray-400 capitalize">
                                                {historyRecord.type === 'lent' ? 'Lent' : 'Borrowed'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="space-y-4 mb-6">
                                        <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-dark-bg rounded-lg border border-gray-200 dark:border-dark-border">
                                            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Original Amount
                                            </span>
                                            <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                                ₹{formatCurrency(historyRecord.amount)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-dark-bg rounded-lg border border-gray-200 dark:border-dark-border">
                                            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Total Paid / Repaid
                                            </span>
                                            <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                                                ₹{formatCurrency(historyRecord.totalPayments || 0)}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-dark-bg rounded-lg border border-gray-200 dark:border-dark-border">
                                            <span className="text-sm font-medium text-gray-600 dark:text-gray-400">
                                                Remaining Balance
                                            </span>
                                            <span className={historyRecord.remainingAmount <= 0 ? 'text-sm font-semibold text-green-600 dark:text-green-400' : 'text-sm font-semibold text-red-600 dark:text-red-400'}>
                                                ₹{formatCurrency(historyRecord.remainingAmount)}
                                            </span>
                                        </div>
                                    </div>

                                    <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                                        Payment History ({historyRecord.payments?.length || 0})
                                    </h3>

                                    {historyRecord.payments && historyRecord.payments.length > 0 ? (
                                        <div className="space-y-3">
                                            {historyRecord.payments
                                                .slice()
                                                .sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
                                                .map((payment) => (
                                                    <div
                                                        key={payment._id}
                                                        className="flex justify-between items-center p-3 border border-gray-200 dark:border-dark-border rounded-lg bg-white dark:bg-dark-card"
                                                    >
                                                        <div>
                                                            <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                                                                ₹{formatCurrency(payment.amount)}
                                                            </p>
                                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                                {formatDate(payment.paymentDate)}
                                                            </p>
                                                        </div>
                                                        {payment.notes && (
                                                            <span className="text-xs text-gray-500 dark:text-gray-400 italic">
                                                                {payment.notes}
                                                            </span>
                                                        )}
                                                    </div>
                                                ))}
                                        </div>
                                    ) : (
                                        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                                            No payments recorded yet.
                                        </p>
                                    )}
                                </>
                            ) : (
                                <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                                    Loading record...
                                </p>
                            )}
                        </div>
                    </div>
                )}
                {/* Analytics Section */}
                <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-8 border border-gray-200 dark:border-dark-border mb-8">
                    <div className="flex flex-wrap justify-between items-end gap-4 mb-6">
                        <div>
                            <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-2">
                                Udhari Analytics
                            </h2>
                            <p className="text-gray-600 dark:text-gray-400">
                                Insights based on your actual Udhari records
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm text-gray-600 dark:text-gray-400">Range:</span>
                            {['all', '7d', '30d', '6m', 'ytd'].map((key) => {
                                const labels = { all: 'All', '7d': '7 Days', '30d': '30 Days', '6m': '6 Months', ytd: 'Year' };
                                const active = analyticsRange === key;
                                return (
                                    <button
                                        key={key}
                                        onClick={() => setAnalyticsRange(key)}
                                        className={`px-2.5 py-1 rounded text-xs font-medium border transition-colors ${active
                                                ? 'bg-primary-500 text-white border-primary-500'
                                                : 'bg-white dark:bg-dark-bg text-gray-600 dark:text-gray-400 border-gray-300 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-gray-700'
                                            }`}
                                    >
                                        {labels[key]}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {analytics ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                            <div className="col-span-1 md:col-span-2 lg:col-span-3">
                                <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3">
                                    Lent vs Borrowed (Principal)
                                </h3>
                                <div className="h-64">
                                    <Bar
                                        data={{
                                            labels: ['Total Lent', 'Total Borrowed'],
                                            datasets: [{
                                                label: 'Amount (₹)',
                                                data: [analytics.totalLent, analytics.totalBorrowed],
                                                backgroundColor: ['#10b981', '#3b82f6'],
                                                borderColor: ['#059669', '#2563eb'],
                                                borderWidth: 2
                                            }]
                                        }}
                                        options={{
                                            responsive: true,
                                            maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: {
                                                    callbacks: {
                                                        label: (ctx) => `₹${ctx.parsed.y.toLocaleString('en-IN')}`
                                                    }
                                                }
                                            },
                                            scales: {
                                                y: {
                                                    beginAtZero: true,
                                                    ticks: { callback: (v) => '₹' + v.toLocaleString('en-IN') }
                                                }
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                            <div className="col-span-1 md:col-span-2 lg:col-span-3">
                                <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3">
                                    Received vs Repaid
                                </h3>
                                <div className="h-64">
                                    <Bar
                                        data={{
                                            labels: ['Total Received', 'Total Repaid'],
                                            datasets: [{
                                                label: 'Amount (₹)',
                                                data: [analytics.totalReceived, analytics.totalRepaid],
                                                backgroundColor: ['#059669', '#2563eb'],
                                                borderColor: ['#047857', '#1d4ed8'],
                                                borderWidth: 2
                                            }]
                                        }}
                                        options={{
                                            responsive: true,
                                            maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: {
                                                    callbacks: {
                                                        label: (ctx) => `₹${ctx.parsed.y.toLocaleString('en-IN')}`
                                                    }
                                                }
                                            },
                                            scales: {
                                                y: {
                                                    beginAtZero: true,
                                                    ticks: { callback: (v) => '₹' + v.toLocaleString('en-IN') }
                                                }
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                            <div className="col-span-1 md:col-span-2 lg:col-span-3">
                                <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3">
                                    Outstanding Balance
                                </h3>
                                <div className="h-64">
                                    <Bar
                                        data={{
                                            labels: ['Pending Receivable', 'Pending Payable'],
                                            datasets: [{
                                                label: 'Amount (₹)',
                                                data: [analytics.pendingReceivable, analytics.pendingPayable],
                                                backgroundColor: ['#059669', '#dc2626'],
                                                borderColor: ['#047857', '#b91c1c'],
                                                borderWidth: 2
                                            }]
                                        }}
                                        options={{
                                            responsive: true,
                                            maintainAspectRatio: false,
                                            plugins: {
                                                legend: { display: false },
                                                tooltip: {
                                                    callbacks: {
                                                        label: (ctx) => `₹${ctx.parsed.y.toLocaleString('en-IN')}`
                                                    }
                                                }
                                            },
                                            scales: {
                                                y: {
                                                    beginAtZero: true,
                                                    ticks: { callback: (v) => '₹' + v.toLocaleString('en-IN') }
                                                }
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    ) : (
                        <p className="text-gray-500 dark:text-gray-400 text-center py-8">No analytics data available.</p>
                    )}
                </div>
                {/* Monthly Activity & Payment Progress */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-6 border border-gray-200 dark:border-dark-border">
                        <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3">
                            Monthly Udhari Activity
                        </h3>
                        <div className="h-64">
                            {monthlyActivity.length > 0 ? (
                                <Bar
                                    data={{
                                        labels: activityMonths.map((key) => {
                                            const [year, month] = key.split('-');
                                            const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                            return `${months[month - 1]} ${year}`;
                                        }),
                                        datasets: [
                                            { type: 'lent', label: 'Lent', color: '#10b981' },
                                            { type: 'borrowed', label: 'Borrowed', color: '#3b82f6' }
                                        ].map(({ type, label, color }) => ({
                                            label,
                                            data: activityMonths.map((key) =>
                                                monthlyActivity.find((m) => m._id.type === type && monthKey(m) === key)?.total || 0),
                                            backgroundColor: color
                                        }))
                                    }}
                                    options={{
                                        responsive: true,
                                        maintainAspectRatio: false,
                                        plugins: {
                                            legend: { display: true },
                                            tooltip: {
                                                callbacks: {
                                                    label: (ctx) => `${ctx.dataset.label}: ₹${ctx.parsed.y.toLocaleString('en-IN')}`
                                                }
                                            }
                                        },
                                        scales: {
                                            y: {
                                                beginAtZero: true,
                                                ticks: { callback: (v) => '₹' + v.toLocaleString('en-IN') }
                                            }
                                        }
                                    }}
                                />
                            ) : (
                                <p className="text-gray-500 dark:text-gray-400 text-center py-16">No monthly activity.</p>
                            )}
                        </div>
                    </div>
                    <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-6 border border-gray-200 dark:border-dark-border">
                        <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-3">
                            Payment Progress
                        </h3>
                        <div className="h-64">
                            <Bar
                                data={{
                                    labels: ['Settled Records', 'Pending Records'],
                                    datasets: [{
                                        label: 'Count',
                                        data: [analytics?.settledCount || 0, analytics?.pendingCount || 0],
                                        backgroundColor: ['#059669', '#d97706'],
                                        borderColor: ['#047857', '#b45309'],
                                        borderWidth: 2
                                    }]
                                }}
                                options={{
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    plugins: {
                                        legend: { display: false },
                                        tooltip: {
                                            callbacks: {
                                                label: (ctx) => `${ctx.parsed.y} record(s)`
                                            }
                                        }
                                    },
                                    scales: {
                                        y: {
                                            beginAtZero: true,
                                            ticks: { stepSize: 1 }
                                        }
                                    }
                                }}
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Udhari;
