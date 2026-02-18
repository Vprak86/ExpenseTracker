import jsPDF from 'jspdf';
import 'jspdf-autotable';

export const exportToCSV = (expenses) => {
    if (!expenses || expenses.length === 0) {
        alert('No expenses to export');
        return;
    }

    // CSV headers
    const headers = ['Date', 'Title', 'Category', 'Type', 'Amount', 'Notes'];

    // Convert expenses to CSV rows
    const rows = expenses.map(expense => [
        new Date(expense.date).toLocaleDateString('en-IN'),
        expense.title,
        expense.category,
        expense.type,
        expense.amount,
        expense.notes || ''
    ]);

    // Combine headers and rows
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `expenses_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};

export const exportToPDF = (expenses) => {
    if (!expenses || expenses.length === 0) {
        alert('No expenses to export');
        return;
    }

    const doc = new jsPDF();

    // Add title
    doc.setFontSize(18);
    doc.text('Expense Report', 14, 20);

    // Add date
    doc.setFontSize(11);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 30);

    // Calculate totals
    const totalIncome = expenses
        .filter(e => e.type === 'income')
        .reduce((sum, e) => sum + e.amount, 0);

    const totalExpenses = expenses
        .filter(e => e.type === 'expense')
        .reduce((sum, e) => sum + e.amount, 0);

    // Add summary
    doc.setFontSize(12);
    doc.text(`Total Income: ₹${totalIncome.toLocaleString('en-IN')}`, 14, 40);
    doc.text(`Total Expenses: ₹${totalExpenses.toLocaleString('en-IN')}`, 14, 47);
    doc.text(`Balance: ₹${(totalIncome - totalExpenses).toLocaleString('en-IN')}`, 14, 54);

    // Prepare table data
    const tableData = expenses.map(expense => [
        new Date(expense.date).toLocaleDateString('en-IN'),
        expense.title,
        expense.category,
        expense.type,
        `₹${expense.amount.toLocaleString('en-IN')}`
    ]);

    // Add table
    doc.autoTable({
        startY: 62,
        head: [['Date', 'Title', 'Category', 'Type', 'Amount']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [14, 165, 233] },
        styles: { fontSize: 9 }
    });

    // Save PDF
    doc.save(`expenses_${new Date().toISOString().split('T')[0]}.pdf`);
};
