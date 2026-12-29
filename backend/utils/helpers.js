// Round money to 2 decimals so floating point error never leaves a record "pending" by 0.0000001
export const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

// Treat user search text literally inside a MongoDB regex
export const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Make a YYYY-MM-DD end date include the whole day
export const endOfDay = (value) => {
    const date = new Date(value);
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) date.setUTCHours(23, 59, 59, 999);
    return date;
};
