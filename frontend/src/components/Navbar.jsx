import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FiSun, FiMoon, FiLogOut, FiHome, FiDollarSign, FiCreditCard, FiUser, FiX } from 'react-icons/fi';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const { isDark, toggleTheme } = useTheme();
    const { user, logout, updateProfile } = useAuth();
    const [profileModalOpen, setProfileModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editName, setEditName] = useState(user?.name || '');
    const [editGender, setEditGender] = useState('');
    const [editDob, setEditDob] = useState('');

    const saveProfile = async () => {
        if (!editName.trim()) return;

        const result = await updateProfile({
            name: editName.trim(),
            gender: editGender,
            dateOfBirth: editDob
        });

        if (result.success) {
            setIsEditing(false);
            setProfileModalOpen(false);
        } else {
            alert(result.message || 'Failed to update profile');
        }
    };

    return (
        <>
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

                        <Link
                            to="/udhari"
                            className="flex items-center space-x-1 text-gray-700 dark:text-gray-300 hover:text-primary-500 dark:hover:text-primary-400 transition-colors"
                        >
                            <FiCreditCard />
                            <span className="hidden sm:inline">Udhari</span>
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

                        {/* User Profile Icon */}
                        <button
                            onClick={() => {
                                setEditName(user?.name || '');
                                setEditGender(user?.gender || '');
                                setEditDob(user?.dateOfBirth ? user.dateOfBirth.split('T')[0] : '');
                                setIsEditing(false);
                                setProfileModalOpen(true);
                            }}
                            className="p-2 rounded-lg bg-gray-100 dark:bg-dark-card hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                            aria-label="Profile"
                        >
                            <FiUser className="text-gray-700 dark:text-gray-300" />
                        </button>
                    </div>
                </div>
            </div>
        </nav>

        {/* Profile Modal (center of screen) */}
        {profileModalOpen && (
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
                onClick={() => setProfileModalOpen(false)}
            >
                <div
                    className="bg-white dark:bg-dark-card rounded-2xl shadow-2xl p-6 w-full max-w-md border border-gray-200 dark:border-dark-border"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-semibold text-gray-800 dark:text-white">My Profile</h2>
                        <button
                            onClick={() => setProfileModalOpen(false)}
                            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                        >
                            <FiX className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Avatar + Name */}
                    <div className="flex items-center space-x-4 mb-6">
                        <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-full text-primary-500 dark:text-primary-400">
                            <FiUser className="w-8 h-8" />
                        </div>
                        <div>
                            {isEditing ? (
                                <input
                                    type="text"
                                    value={editName}
                                    onChange={(e) => setEditName(e.target.value)}
                                    className="text-lg font-medium text-gray-800 dark:text-white border border-gray-300 dark:border-dark-border rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-primary-500 bg-transparent"
                                    autoFocus
                                />
                            ) : (
                                <p className="text-lg font-medium text-gray-800 dark:text-white">{user?.name || ''}</p>
                            )}
                            <p className="text-sm text-gray-500 dark:text-gray-400">{user?.email || ''}</p>
                        </div>
                    </div>

                    {/* Profile Fields (View / Edit) */}
                    <div className="space-y-4">
                        {isEditing ? (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        value={editName}
                                        onChange={(e) => setEditName(e.target.value)}
                                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white border-gray-300 dark:border-dark-border"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Gender (Optional)
                                    </label>
                                    <select
                                        value={editGender}
                                        onChange={(e) => setEditGender(e.target.value)}
                                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white border-gray-300 dark:border-dark-border"
                                    >
                                        <option value="">Select gender</option>
                                        <option value="male">Male</option>
                                        <option value="female">Female</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Date of Birth (Optional)
                                    </label>
                                    <input
                                        type="date"
                                        value={editDob}
                                        onChange={(e) => setEditDob(e.target.value)}
                                        className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white dark:bg-dark-bg text-gray-800 dark:text-white border-gray-300 dark:border-dark-border"
                                    />
                                </div>
                                <div className="flex justify-end space-x-3 pt-6">
                                    <button
                                        onClick={() => {
                                            setEditName(user?.name || '');
                                            setEditGender(user?.gender || '');
                                            setEditDob(user?.dateOfBirth?.split('T')[0] || '');
                                            setIsEditing(false);
                                        }}
                                        className="px-6 py-2 border border-gray-300 dark:border-dark-border text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={saveProfile}
                                        className="px-6 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
                                    >
                                        Save Changes
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                {user?.gender && (
                                    <div className="flex items-center space-x-3">
                                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            Gender
                                        </span>
                                        <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{user.gender}</span>
                                    </div>
                                )}
                                {user?.dateOfBirth && (
                                    <div className="flex items-center space-x-3">
                                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                            Date of Birth
                                        </span>
                                        <span className="text-sm text-gray-700 dark:text-gray-300">
                                            {new Date(user.dateOfBirth).toLocaleDateString('en-IN')}
                                        </span>
                                    </div>
                                )}
                                <div className="pt-6 border-t border-gray-200 dark:border-dark-border">
                                    <button
                                        onClick={() => {
                                            setEditName(user?.name || '');
                                            setEditGender(user?.gender || '');
                                            setEditDob(user?.dateOfBirth?.split('T')[0] || '');
                                            setIsEditing(true);
                                        }}
                                        className="w-full py-2.5 border border-gray-300 dark:border-dark-border text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                                    >
                                        Edit Profile
                                    </button>
                                    <button
                                        onClick={() => {
                                            setProfileModalOpen(false);
                                            logout();
                                        }}
                                        className="w-full py-2.5 mt-3 text-red-500 dark:text-red-400 font-medium hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                    >
                                        Logout
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            </div>
        )}
        </>
    );
};

export default Navbar;
