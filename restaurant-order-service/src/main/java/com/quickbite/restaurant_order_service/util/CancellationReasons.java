package com.quickbite.restaurant_order_service.util;

public final class CancellationReasons {
    public static final String RESTAURANT_TIMEOUT = "Restaurant did not respond in time";
    public static final String NO_PARTNER = "No delivery partner available";
    public static final String REJECTED_PREFIX = "Rejected by restaurant: ";
    public static final String CUSTOMER = "Requested by the customer";

    private CancellationReasons() {}
}