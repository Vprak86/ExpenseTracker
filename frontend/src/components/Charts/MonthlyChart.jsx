import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

const MonthlyChart = ({ data }) => {
    if (!data || data.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
                No monthly data available
            </div>
        );
    }

    // Process data to get monthly totals
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const incomeData = {};
    const expenseData = {};

    data.forEach(item => {
        const monthKey = `${item._id.year}-${item._id.month}`;
        const monthLabel = `${monthNames[item._id.month - 1]} ${item._id.year}`;

        if (item._id.type === 'income') {
            incomeData[monthKey] = { label: monthLabel, value: item.total };
        } else {
            expenseData[monthKey] = { label: monthLabel, value: item.total };
        }
    });

    // Get all unique months
    const allMonths = [...new Set([...Object.keys(incomeData), ...Object.keys(expenseData)])].sort();
    const labels = allMonths.map(key => incomeData[key]?.label || expenseData[key]?.label);

    const chartData = {
        labels,
        datasets: [
            {
                label: 'Income',
                data: allMonths.map(key => incomeData[key]?.value || 0),
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                tension: 0.4,
                fill: true
            },
            {
                label: 'Expenses',
                data: allMonths.map(key => expenseData[key]?.value || 0),
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                tension: 0.4,
                fill: true
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                labels: {
                    color: document.documentElement.classList.contains('dark') ? '#e5e7eb' : '#374151',
                    padding: 15,
                    font: {
                        size: 12
                    }
                }
            },
            tooltip: {
                callbacks: {
                    label: function (context) {
                        const label = context.dataset.label || '';
                        const value = context.parsed.y || 0;
                        return `${label}: ₹${value.toLocaleString('en-IN')}`;
                    }
                }
            }
        },
        scales: {
            y: {
                beginAtZero: true,
                ticks: {
                    color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280',
                    callback: function (value) {
                        return '₹' + value.toLocaleString('en-IN');
                    }
                },
                grid: {
                    color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
                }
            },
            x: {
                ticks: {
                    color: document.documentElement.classList.contains('dark') ? '#9ca3af' : '#6b7280'
                },
                grid: {
                    color: document.documentElement.classList.contains('dark') ? '#374151' : '#e5e7eb'
                }
            }
        }
    };

    return (
        <div className="h-64">
            <Line data={chartData} options={options} />
        </div>
    );
};

export default MonthlyChart;
