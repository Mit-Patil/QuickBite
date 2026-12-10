export const digitsOnly = (value) => String(value ?? '').replace(/\D/g, '');

export function formatCardNumber(value) {
  return digitsOnly(value).slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ');
}

export function formatExpiry(value) {
  const digits = digitsOnly(value).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

function passesLuhn(number) {
  let sum = 0;
  let shouldDouble = false;
  for (let i = number.length - 1; i >= 0; i--) {
    let digit = Number(number[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function isExpiryValid(expiry, now = new Date()) {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  if (year > now.getFullYear() + 20) return false;
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

const UPI_PATTERN = /^[a-z0-9._-]{2,64}@[a-z]{2,32}$/;

export function validatePayment(method, fields) {
  const errors = {};
  if (method === 'CARD') {
    const number = digitsOnly(fields.cardNumber);
    if (!fields.cardHolder.trim()) errors.cardHolder = 'Enter the name on the card';
    if (number.length !== 16 || !passesLuhn(number)) errors.cardNumber = 'Enter a valid 16-digit card number';
    if (!isExpiryValid(fields.expiry)) errors.expiry = 'Enter a future expiry as MM/YY';
    if (!/^\d{3}$/.test(fields.cvv)) errors.cvv = 'CVV must be 3 digits';
  }
  if (method === 'UPI') {
    if (!UPI_PATTERN.test(fields.upiId.trim().toLowerCase())) errors.upiId = 'Enter a valid UPI ID like name@bank';
  }
  return errors;
}