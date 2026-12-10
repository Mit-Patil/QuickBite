const PaymentMethod = require('../models/PaymentMethod');
const rules = require('../utils/paymentRules');

const TOKEN_LIFETIME_MS = 15 * 60 * 1000;
const WALLETS = { PAYTM: 'Paytm', PHONEPE: 'PhonePe', AMAZONPAY: 'Amazon Pay', MOBIKWIK: 'MobiKwik' };

function fromCard(body) {
    const number = rules.digitsOnly(body.cardNumber);
    if (!String(body.cardHolder ?? '').trim()) return { error: 'Card holder name is required' };
    if (number.length !== 16 || !rules.passesLuhn(number)) return { error: 'Enter a valid 16-digit card number' };
    if (!rules.isExpiryValid(body.expiry)) return { error: 'Card expiry is invalid or in the past' };
    if (!/^\d{3}$/.test(String(body.cvv ?? ''))) return { error: 'CVV must be 3 digits' };

    const brand = rules.detectBrand(number);
    const last4 = number.slice(-4);
    return {
        details: { type: 'CARD', brand, last4, label: `${brand} ending ${last4}`, outcome: rules.cardOutcome(number) },
    };
}

function fromUpi(body) {
    const upiId = String(body.upiId ?? '').trim().toLowerCase();
    if (!rules.isValidUpiId(upiId)) return { error: 'Enter a valid UPI ID like name@bank' };
    return {
        details: { type: 'UPI', label: `UPI ${rules.maskUpiId(upiId)}`, outcome: rules.upiOutcome(upiId) },
    };
}

function fromWallet(body) {
    const provider = String(body.walletProvider ?? '').toUpperCase();
    if (!WALLETS[provider]) return { error: `walletProvider must be one of ${Object.keys(WALLETS).join(', ')}` };
    return { details: { type: 'WALLET', label: `${WALLETS[provider]} wallet`, outcome: 'SUCCESS' } };
}

const BUILDERS = { CARD: fromCard, UPI: fromUpi, WALLET: fromWallet };

async function createPaymentMethod(req, res, next) {
    try {
        const build = BUILDERS[req.body.type];
        if (!build) return res.status(400).json({ error: 'type must be CARD, UPI or WALLET' });

        const result = build(req.body);
        if (result.error) return res.status(400).json({ error: result.error });

        const method = await PaymentMethod.create({
            ...result.details,
            customerId: req.userId,
            expiresAt: new Date(Date.now() + TOKEN_LIFETIME_MS),
        });

        // The outcome is deliberately not returned: the browser must not learn it before the charge.
        res.status(201).json({ paymentMethodId: method._id, type: method.type, label: method.label });
    } catch (err) {
        console.error('createPaymentMethod error:', err.message);
        next(err);
    }
}

module.exports = { createPaymentMethod };