const Payment = require('../models/Payment');
const { publish } = require('../kafka/paymentEventPublisher');
const mongoose = require('mongoose');
const PaymentMethod = require('../models/PaymentMethod');

const FAILURE_REASONS = {
    DECLINED: 'Payment declined by the bank',
    INSUFFICIENT_FUNDS: 'Insufficient funds',
};

function chargeFor(outcome, refPrefix) {
    if (outcome === 'SUCCESS') {
        return { status: 'SUCCESS', transactionRef: `${refPrefix}_${Date.now()}`, failureReason: null };
    }
    return { status: 'FAILED', transactionRef: null, failureReason: FAILURE_REASONS[outcome] ?? 'Payment declined' };
}

function claimPaymentMethod(paymentMethodId, customerId, type) {
    if (!paymentMethodId || !mongoose.isValidObjectId(paymentMethodId)) return null;
    return PaymentMethod.findOneAndUpdate(
        { _id: paymentMethodId, customerId, type, used: false, expiresAt: { $gt: new Date() } },
        { used: true },
        { new: true }
    );
}

async function createPayment(req, res, next){
    try {
        const {orderId, restaurantId, amount, method, idempotencyKey, paymentMethodId} = req.body;
        const customerId = req.userId;

        if(!idempotencyKey){
            return res.status(400).json({error : 'idempotencyKey is required'});
        }

        const existing = await Payment.findOne({idempotencyKey});
        if(existing){
            console.log('Idempotent replay detected for key: ', idempotencyKey, ' - returning existing result');
            return res.status(200).json(existing);
        }


        let chargeResult;
        let methodLabel = null;

        if (method === 'COD') {
            chargeResult = chargeFor('SUCCESS', 'cod');
        } else {
            const claimed = await claimPaymentMethod(paymentMethodId, customerId, method);
            if (!claimed) {
                return res.status(400).json({ error: 'Payment details are missing or expired, please enter them again' });
            }
            chargeResult = chargeFor(claimed.outcome, 'sim_txn');
            methodLabel = claimed.label;
        }

        const payment = await Payment.create({
            orderId,
            customerId,
            restaurantId,
            amount,
            method,
            idempotencyKey,
            status: chargeResult.status,
            transactionRef: chargeResult.transactionRef,
            failureReason: chargeResult.failureReason
        });

        await publish(buildPaymentEvent({
            eventType: chargeResult.status === 'SUCCESS' ? 'PAYMENT_CHARGED' : 'PAYMENT_FAILED',
            orderId: payment.orderId,
            customerId: payment.customerId,
            amount: payment.amount,
            method: payment.method,
            failureReason: payment.failureReason,
        }));

        // console.log('Simulating slow response for testing...');
        // await new Promise(resolve => setTimeout(resolve, 15000));

        res.status(201).json(payment);
    } catch (err) {
        console.error('createPayment error:', err.message);
        next(err);
    }
}


async function refundPayment(req,res,next){
    try {
        const {orderId} = req.params;

        const payment = await Payment.findOne({orderId, status: 'SUCCESS'});

        if(!payment){
            return res.status(404).json({error: 'No Successful payment found for this order'});
        }

        payment.status = 'REFUNDED';
        await payment.save();

        await publish(buildPaymentEvent({
            eventType: 'REFUND_SUCCEEDED',
            orderId: payment.orderId,
            customerId: payment.customerId,
            amount: payment.amount,
            method: payment.method,
        }));

        console.log('Refund processed for order: ', orderId);
        res.status(200).json(payment);

    } catch (err) {
        await publish(buildPaymentEvent({
            eventType: 'REFUND_FAILED',
            orderId: req.params.orderId,
            failureReason: err.message,
        }));
         console.error('refundPayment error:', err.message);
        next(err);
    }
}

async function getPaymentByKey(req,res,next){
    try {
        const {idempotencyKey} = req.params;
        const payment = await Payment.findOne({idempotencyKey});

        if(!payment){
            return res.status(404).json({error: 'No payment found for this key'});
        }

        res.status(200).json(payment);
    } catch (err) {
        next(err);        
    }
}

function buildPaymentEvent({ eventType, orderId, customerId, amount, method, failureReason, occurredAt }){
    return {
        eventType,
        orderId,
        customerId: customerId ?? null,
        amount: amount ?? null,
        method: method ?? null,
        failureReason: failureReason ?? null,
        occurredAt: occurredAt ?? new Date().toISOString(),
    };
}

module.exports = {createPayment, refundPayment, getPaymentByKey, buildPaymentEvent};