package com.quickbite.restaurant_order_service.dto;

import java.math.BigDecimal;
import java.util.List;

public record OwnerOrderSummary(
        long received, long delivered, long cancelled, long noPartner, long notAccepted,
        BigDecimal sales, BigDecimal averageOrder,
        BigDecimal gst,
        List<OrderStatsResponse.DayBucket> perDay,
        List<DishCount> topDishes) {

    public record DishCount(String name, long quantity) {}
}