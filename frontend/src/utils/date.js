// YYYY-MM-DD in the user's own timezone (toISOString() gives the UTC day, which is wrong near midnight)
export const toInputDate = (date = new Date()) => {
    const d = new Date(date);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
