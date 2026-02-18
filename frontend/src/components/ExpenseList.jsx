import { FiEdit2, FiTrash2 } from 'react-icons/fi';

const ExpenseList = ({ expenses, onEdit, onDelete }) => {
    if (!expenses || expenses.length === 0) {
        return (
            <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-8 border border-gray-200 dark:border-dark-border text-center">
                <p className="text-gray-500 dark:text-gray-400">
                    No transactions found. Add your first transaction above!
                </p>
            </div>
        );
    }

    return (
        <div className="bg-white dark:bg-dark-card rounded-xl shadow-md border border-gray-200 dark:border-dark-border overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full">
                    <thead className="bg-gray-50 dark:bg-dark-bg">
                        <tr>
                            <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Date
                            </th>
                            <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Title
                            </th>
                            <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Category
                            </th>
                            <th className="text-left py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Type
                            </th>
                            <th className="text-right py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Amount
                            </th>
                            <th className="text-center py-4 px-6 text-sm font-semibold text-gray-700 dark:text-gray-300">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {expenses.map((expense) => (
                            <tr
                                key={expense._id}
                                className="border-t border-gray-100 dark:border-dark-border hover:bg-gray-50 dark:hover:bg-dark-bg transition-colors"
                            >
                                <td className="py-4 px-6 text-sm text-gray-600 dark:text-gray-400">
                                    {new Date(expense.date).toLocaleDateString('en-IN')}
                                </td>
                                <td className="py-4 px-6">
                                    <div>
                                        <p className="text-gray-800 dark:text-gray-200 font-medium">
                                            {expense.title}
                                        </p>
                                        {expense.notes && (
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                {expense.notes}
                                            </p>
                                        )}
                                    </div>
                                </td>
                                <td className="py-4 px-6">
                                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300">
                                        {expense.category}
                                    </span>
                                </td>
                                <td className="py-4 px-6">
                                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${expense.type === 'income'
                                            ? 'bg-green-100 dark:bg-green-900 text-green-700 dark:text-green-300'
                                            : 'bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300'
                                        }`}>
                                        {expense.type}
                                    </span>
                                </td>
                                <td className={`py-4 px-6 text-right font-semibold ${expense.type === 'income' ? 'text-green-500' : 'text-red-500'
                                    }`}>
                                    {expense.type === 'income' ? '+' : '-'}₹{expense.amount.toLocaleString('en-IN')}
                                </td>
                                <td className="py-4 px-6">
                                    <div className="flex items-center justify-center space-x-2">
                                        <button
                                            onClick={() => onEdit(expense)}
                                            className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                                            title="Edit"
                                        >
                                            <FiEdit2 />
                                        </button>
                                        <button
                                            onClick={() => onDelete(expense._id)}
                                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                            title="Delete"
                                        >
                                            <FiTrash2 />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default ExpenseList;
