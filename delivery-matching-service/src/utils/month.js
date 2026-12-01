const { ValidationError } = require('../errors/AppError');

const MONTH_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])$/;

function currentMonthIST() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit',
  }).formatToParts(new Date());
  const year = parts.find((p) => p.type === 'year').value;
  const month = parts.find((p) => p.type === 'month').value;
  return `${year}-${month}`;
}

function parseMonth(month) {
  const monthText = month || currentMonthIST();
  const match = MONTH_PATTERN.exec(monthText);
  if (!match) throw new ValidationError('month must look like 2026-10');

  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  const next = monthNumber === 12 ? { year: year + 1, month: 1 } : { year, month: monthNumber + 1 };

  return {
    monthText,
    range: { startYear: year, startMonth: monthNumber, endYear: next.year, endMonth: next.month },
  };
}

module.exports = { parseMonth };