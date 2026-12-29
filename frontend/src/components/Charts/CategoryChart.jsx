import { Pie } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { CATEGORY_COLORS } from '../../constants/categories';
import { useTheme } from '../../context/ThemeContext';

ChartJS.register(ArcElement, Tooltip, Legend);

const CategoryChart = ({ data }) => {
    const { isDark } = useTheme(); // redraws the chart when the theme is switched
    if (!data || data.length === 0) {
        return (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
                No expense data available
            </div>
        );
    }

    const chartData = {
        labels: data.map(item => item._id),
        datasets: [
            {
                data: data.map(item => item.total),
                backgroundColor: data.map(item => CATEGORY_COLORS[item._id] || '#6b7280'),
                borderColor: data.map(item => CATEGORY_COLORS[item._id] || '#6b7280'),
                borderWidth: 2,
            }
        ]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'bottom',
                labels: {
                    color: isDark ? '#e5e7eb' : '#374151',
                    padding: 15,
                    font: {
                        size: 12
                    }
                }
            },
            tooltip: {
                callbacks: {
                    label: function (context) {
                        const label = context.label || '';
                        const value = context.parsed || 0;
                        return `${label}: ₹${value.toLocaleString('en-IN')}`;
                    }
                }
            }
        }
    };

    return (
        <div className="h-64">
            <Pie data={chartData} options={options} />
        </div>
    );
};

export default CategoryChart;
