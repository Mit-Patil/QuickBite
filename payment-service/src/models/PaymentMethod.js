const mongoose = require('mongoose');

const paymentMethodSchema = new mongoose.Schema({
    customerId: { type: String, required: true, index: true },
    type: { type: String, enum: ['CARD', 'UPI', 'WALLET'], required: true },
    label: { type: String, required: true },
    brand: { type: String },
    last4: { type: String },
    outcome: { type: String, enum: ['SUCCESS', 'DECLINED', 'INSUFFICIENT_FUNDS'], required: true },
    used: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
}, { timestamps: true });

module.exports = mongoose.model('PaymentMethod', paymentMethodSchema);