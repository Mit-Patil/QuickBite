function digitsOnly(value) {
    return String(value ?? '').replace(/\D/g, '');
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

function detectBrand(number) {
    if (/^4/.test(number)) return 'Visa';
    if (/^(5[1-5]|2[2-7])/.test(number)) return 'Mastercard';
    if (/^(60|65|81|82|508)/.test(number)) return 'RuPay';
    return 'Card';
}

function isExpiryValid(expiry, now = new Date()) {
    const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(String(expiry ?? '').trim());
    if (!match) return false;
    const month = Number(match[1]);
    const year = 2000 + Number(match[2]);
    if (month < 1 || month > 12) return false;
    if (year > now.getFullYear() + 20) return false;
    return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

const TEST_CARD_OUTCOMES = {
    '4000000000000002': 'DECLINED',
    '4000000000009995': 'INSUFFICIENT_FUNDS',
};

function cardOutcome(number) {
    return TEST_CARD_OUTCOMES[number] ?? 'SUCCESS';
}

const UPI_PATTERN = /^[a-z0-9._-]{2,64}@[a-z]{2,32}$/;

function isValidUpiId(upiId) {
    return UPI_PATTERN.test(upiId);
}

function upiOutcome(upiId) {
    return upiId.split('@')[0] === 'failure' ? 'DECLINED' : 'SUCCESS';
}

function maskUpiId(upiId) {
    const [local, handle] = upiId.split('@');
    return `${local.slice(0, 2)}***@${handle}`;
}

module.exports = {
    digitsOnly, passesLuhn, detectBrand, isExpiryValid,
    cardOutcome, isValidUpiId, upiOutcome, maskUpiId,
};