import { Link } from 'react-router-dom';
import { FiSun, FiMoon, FiLogOut, FiHome, FiDollarSign } from 'react-icons/fi';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const { isDark, toggleTheme } = useTheme();
    const { user, logout } = useAuth();

    return (
        <nav className="bg-white dark:bg-dark-card shadow-md border-b border-gray-200 dark:border-dark-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center h-16">
                    {/* Logo */}
                    <Link to="/dashboard" className="flex items-center space-x-2">
                        <FiDollarSign className="text-3xl text-primary-500" />
                        <span className="text-xl font-bold text-gray-800 dark:text-white">
                            Expense Tracker
                        </span>
                    </Link>

                    {/* Navigation Links */}
                    <div className="flex items-center space-x-6">
                        <Link
                            to="/dashboard"
                            className="flex items-center space-x-1 text-gray-700 dark:text-gray-300 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
                        >
                            <FiHome />
                            <span className="hidden sm:inline">Dashboard</span>
                        </Link>

                        <Link
                            to="/expenses"
                            className="flex items-center space-x-1 text-gray-700 dark:text-gray-300 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
                        >
                            <FiDollarSign />
                            <span className="hidden sm:inline">Expenses</span>
                        </Link>

                        {/* Theme Toggle */}
                        <button
                            onClick={toggleTheme}
                            className="p-2 rounded-lg bg-gray-100 dark:bg-dark-bg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                            aria-label="Toggle theme"
                        >
                            {isDark ? (
                                <FiSun className="text-yellow-400 text-xl" />
                            ) : (
                                <FiMoon className="text-gray-700 text-xl" />
                            )}
                        </button>

                        {/* User Info & Logout */}
                        <div className="flex items-center space-x-3">
                            <span className="hidden md:inline text-sm text-gray-700 dark:text-gray-300">
                                {user?.name}
                            </span>
                            <button
                                onClick={logout}
                                className="flex items-center space-x-1 px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                            >
                                <FiLogOut />
                                <span className="hidden sm:inline">Logout</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
