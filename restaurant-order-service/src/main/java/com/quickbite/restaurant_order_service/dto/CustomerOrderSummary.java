package com.quickbite.restaurant_order_service.dto;

import java.math.BigDecimal;
import java.util.List;

public record CustomerOrderSummary(
        long placed, long delivered, long cancelled,
        BigDecimal totalSpent, BigDecimal averageOrder,
        List<OrderStatsResponse.TopRestaurant> favourites) {
}