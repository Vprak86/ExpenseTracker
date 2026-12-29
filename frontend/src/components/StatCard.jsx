const StatCard = ({ title, value, icon, color, trend }) => {
    const Icon = icon;
    return (
        <div className="bg-white dark:bg-dark-card rounded-xl shadow-md p-6 border border-gray-200 dark:border-dark-border hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-1">
                        {title}
                    </p>
                    <p className={`text-2xl font-bold ${color}`}>
                        ₹{value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    {trend && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {trend}
                        </p>
                    )}
                </div>
                <div className={`p-4 rounded-full ${color} bg-opacity-10`}>
                    <Icon className={`text-3xl ${color}`} />
                </div>
            </div>
        </div>
    );
};

export default StatCard;
