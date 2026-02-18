import { useState, useEffect } from 'react';
import { FiDownload, FiPlus } from 'react-icons/fi';
import Navbar from '../components/Navbar';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';
import ExpenseFilters from '../components/ExpenseFilters';
import { exportToCSV, exportToPDF } from '../utils/exportUtils';
import api from '../utils/api';

const Expenses = () => {
    const [expenses, setExpenses] = useState([]);
    const [filteredExpenses, setFilteredExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editingExpense, setEditingExpense] = useState(null);
    const [filters, setFilters] = useState({
        search: '',
        category: '',
        startDate: '',
        endDate: ''
    });

    useEffect(() => {
        fetchExpenses();
    }, []);

    useEffect(() => {
        applyFilters();
    }, [expenses, filters]);

    const fetchExpenses = async () => {
        try {
            setLoading(true);
            const response = await api.get('/expenses');
            setExpenses(response.data.data.expenses);
        } catch (error) {
            console.error('Error fetching expenses:', error);
            alert('Failed to fetch expenses');
        } finally {
            setLoading(false);
        }
    };

    const applyFilters = () => {
        let filtered = [...expenses];

        // Search filter
        if (filters.search) {
            filtered = filtered.filter(exp =>
                exp.title.toLowerCase().includes(filters.search.toLowerCase())
            );
        }

        // Category filter
        if (filters.category) {
            filtered = filtered.filter(exp => exp.category === filters.category);
        }

        // Date range filter
        if (filters.startDate) {
            filtered = filtered.filter(exp =>
                new Date(exp.date) >= new Date(filters.startDate)
            );
        }

        if (filters.endDate) {
            filtered = filtered.filter(exp =>
                new Date(exp.date) <= new Date(filters.endDate)
            );
        }

        setFilteredExpenses(filtered);
    };

    const handleAddExpense = async (expenseData) => {
        try {
            await api.post('/expenses', expenseData);
            await fetchExpenses();
            setShowForm(false);
            alert('Transaction added successfully!');
        } catch (error) {
            console.error('Error adding expense:', error);
            alert(error.response?.data?.message || 'Failed to add transaction');
        }
    };

    const handleUpdateExpense = async (expenseData) => {
        try {
            await api.put(`/expenses/${editingExpense._id}`, expenseData);
            await fetchExpenses();
            setEditingExpense(null);
            setShowForm(false);
            alert('Transaction updated successfully!');
        } catch (error) {
            console.error('Error updating expense:', error);
            alert(error.response?.data?.message || 'Failed to update transaction');
        }
    };

    const handleDeleteExpense = async (id) => {
        if (!window.confirm('Are you sure you want to delete this transaction?')) {
            return;
        }

        try {
            await api.delete(`/expenses/${id}`);
            await fetchExpenses();
            alert('Transaction deleted successfully!');
        } catch (error) {
            console.error('Error deleting expense:', error);
            alert('Failed to delete transaction');
        }
    };

    const handleEdit = (expense) => {
        setEditingExpense(expense);
        setShowForm(true);
    };

    const handleCancelForm = () => {
        setShowForm(false);
        setEditingExpense(null);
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

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-dark-bg">
            <Navbar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">
                            Transactions
                        </h1>
                        <p className="text-gray-600 dark:text-gray-400">
                            Manage your income and expenses
                        </p>
                    </div>

                    <div className="flex space-x-3">
                        <button
                            onClick={() => exportToCSV(filteredExpenses)}
                            className="flex items-center space-x-2 px-4 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
                        >
                            <FiDownload />
                            <span className="hidden sm:inline">Export CSV</span>
                        </button>
                        <button
                            onClick={() => exportToPDF(filteredExpenses)}
                            className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                        >
                            <FiDownload />
                            <span className="hidden sm:inline">Export PDF</span>
                        </button>
                        {!showForm && (
                            <button
                                onClick={() => setShowForm(true)}
                                className="flex items-center space-x-2 px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                            >
                                <FiPlus />
                                <span className="hidden sm:inline">Add Transaction</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Form */}
                {showForm && (
                    <ExpenseForm
                        expense={editingExpense}
                        onSubmit={editingExpense ? handleUpdateExpense : handleAddExpense}
                        onCancel={handleCancelForm}
                    />
                )}

                {/* Filters */}
                <ExpenseFilters filters={filters} onFilterChange={setFilters} />

                {/* Stats Summary */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                    <div className="bg-white dark:bg-dark-card rounded-lg shadow p-4 border border-gray-200 dark:border-dark-border">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Transactions</p>
                        <p className="text-2xl font-bold text-gray-800 dark:text-white">
                            {filteredExpenses.length}
                        </p>
                    </div>
                    <div className="bg-white dark:bg-dark-card rounded-lg shadow p-4 border border-gray-200 dark:border-dark-border">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Income</p>
                        <p className="text-2xl font-bold text-green-500">
                            ₹{filteredExpenses
                                .filter(e => e.type === 'income')
                                .reduce((sum, e) => sum + e.amount, 0)
                                .toLocaleString('en-IN')}
                        </p>
                    </div>
                    <div className="bg-white dark:bg-dark-card rounded-lg shadow p-4 border border-gray-200 dark:border-dark-border">
                        <p className="text-sm text-gray-600 dark:text-gray-400">Total Expenses</p>
                        <p className="text-2xl font-bold text-red-500">
                            ₹{filteredExpenses
                                .filter(e => e.type === 'expense')
                                .reduce((sum, e) => sum + e.amount, 0)
                                .toLocaleString('en-IN')}
                        </p>
                    </div>
                </div>

                {/* Expense List */}
                <ExpenseList
                    expenses={filteredExpenses}
                    onEdit={handleEdit}
                    onDelete={handleDeleteExpense}
                />
            </div>
        </div>
    );
};

export default Expenses;
