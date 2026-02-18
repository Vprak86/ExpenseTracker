import { useState, useEffect } from 'react';
import { FiTrendingUp, FiTrendingDown, FiDollarSign } from 'react-icons/fi';
import Navbar from '../components/Navbar';
import StatCard from '../components/StatCard';
import CategoryChart from '../components/Charts/CategoryChart';
import MonthlyChart from '../components/Charts/MonthlyChart';
import api from '../utils/api';

const Dashboard = () => {
    const [stats, setStats] = useState({
        totalIncome: 0,
        totalExpenses: 0,
        balance: 0
    });
    const [categoryData, setCategoryData] = useState([]);
    const [monthlyData, setMonthlyData] = useState([]);
    const [recentExpenses, setRecentExpenses] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);

            // Fetch all data in parallel
            const [statsRes, categoryRes, monthlyRes, expensesRes] = await Promise.all([
                api.get('/expenses/stats/dashboard'),
                api.get('/expenses/analytics/category'),
                api.get('/expenses/analytics/monthly'),
                api.get('/expenses?limit=5')
            ]);

            setStats(statsRes.data.data);
            setCategoryData(categoryRes.data.data.analytics);
            setMonthlyData(monthlyRes.data.data.analytics);
            setRecentExpenses(expensesRes.data.data.expenses.slice(0, 5));
        } catch (error) {
            console.error('Error fetching dashboard data:', error);
        } finally {
            setLoading(false);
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

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-dark-bg">
            <Navbar />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 dark:text-white mb-2">
                        Dashboard
                    </h1>
                    <p className="text-gray-600 dark:text-gray-400">
                        Overview of your financial status
                    </p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <StatCard
                        title="Total Income"
                        value={stats.totalIncome}
                        icon={FiTrendingUp}
                        color="text-green-500"
                    />
                    <StatCard
                        title="Total Expenses"
                        value={stats.totalExpenses}
                        icon={FiTrendingDown}
                        color="text-red-500"
                    />
                    <StatCard
                        title="Balance"
                        value={stats.balance}
                        icon={FiDollarSign}
                        color={stats.balance >= 0 ? 'text-blue-500' : 'text-red-500'}
                    />
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                    {/* Category Chart */}
                    <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-6 border border-gray-200 dark:border-dark-border">
                        <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
                            Expenses by Category
                        </h2>
                        <CategoryChart data={categoryData} />
                    </div>

                    {/* Monthly Chart */}
                    <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-6 border border-gray-200 dark:border-dark-border">
                        <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
                            Monthly Trends
                        </h2>
                        <MonthlyChart data={monthlyData} />
                    </div>
                </div>

                {/* Recent Expenses */}
                <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-6 border border-gray-200 dark:border-dark-border">
                    <h2 className="text-xl font-semibold text-gray-800 dark:text-white mb-4">
                        Recent Transactions
                    </h2>

                    {recentExpenses.length === 0 ? (
                        <p className="text-gray-500 dark:text-gray-400 text-center py-8">
                            No transactions yet. Add your first expense!
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-200 dark:border-dark-border">
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            Title
                                        </th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            Category
                                        </th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            Date
                                        </th>
                                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                            Amount
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentExpenses.map((expense) => (
                                        <tr
                                            key={expense._id}
                                            className="border-b border-gray-100 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg transition-colors"
                                        >
                                            <td className="py-3 px-4 text-gray-800 dark:text-gray-200">
                                                {expense.title}
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300">
                                                    {expense.category}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-gray-600 dark:text-gray-400 text-sm">
                                                {new Date(expense.date).toLocaleDateString('en-IN')}
                                            </td>
                                            <td className={`py-3 px-4 text-right font-semibold ${expense.type === 'income' ? 'text-green-500' : 'text-red-500'
                                                }`}>
                                                {expense.type === 'income' ? '+' : '-'}₹{expense.amount.toLocaleString('en-IN')}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
