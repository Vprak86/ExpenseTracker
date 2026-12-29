import { toInputDate } from './date';

// Quote a CSV cell, and stop spreadsheet apps from running user text as a formula
const csvCell = (value) => {
    let text = String(value ?? '');
    if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
};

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
        ...rows.map(row => row.map(csvCell).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);

    link.setAttribute('href', url);
    link.setAttribute('download', `expenses_${toInputDate()}.csv`);
    link.style.visibility = 'hidden';

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
};

export const exportToPDF = async (expenses) => {
    if (!expenses || expenses.length === 0) {
        alert('No expenses to export');
        return;
    }

    // Loaded only when needed, so the app starts faster
    const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
        import('jspdf'),
        import('jspdf-autotable')
    ]);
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
    doc.text(`Total Income: Rs. ${totalIncome.toLocaleString('en-IN')}`, 14, 40);
    doc.text(`Total Expenses: Rs. ${totalExpenses.toLocaleString('en-IN')}`, 14, 47);
    doc.text(`Balance: Rs. ${(totalIncome - totalExpenses).toLocaleString('en-IN')}`, 14, 54);

    // Prepare table data
    const tableData = expenses.map(expense => [
        new Date(expense.date).toLocaleDateString('en-IN'),
        expense.title,
        expense.category,
        expense.type,
        `Rs. ${expense.amount.toLocaleString('en-IN')}`
    ]);

    // Add table
    autoTable(doc, {
        startY: 62,
        head: [['Date', 'Title', 'Category', 'Type', 'Amount']],
        body: tableData,
        theme: 'striped',
        headStyles: { fillColor: [14, 165, 233] },
        styles: { fontSize: 9 }
    });

    // Save PDF
    doc.save(`expenses_${toInputDate()}.pdf`);
};
