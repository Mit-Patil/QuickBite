package com.quickbite.restaurant_order_service.exception;

public class PaymentDeclinedException extends IllegalStateException {
    public PaymentDeclinedException(String message) {
        super(message);
    }
}