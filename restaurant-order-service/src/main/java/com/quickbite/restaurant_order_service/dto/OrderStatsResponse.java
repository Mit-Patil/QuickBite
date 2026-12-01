package com.quickbite.restaurant_order_service.dto;

import java.math.BigDecimal;
import java.util.List;

public record OrderStatsResponse(String month, Kpis kpis, List<HourBucket> ordersByHour,
                                 List<DayBucket> ordersByDay, List<TopRestaurant> topRestaurants) {
    public record Kpis(long placed, long delivered, long cancelled, long paymentFailed,
                       double cancelRate, BigDecimal revenue, BigDecimal averageOrderValue) {}
    public record HourBucket(int hour, long orders) {}
    public record DayBucket(String day, long orders) {}
    public record TopRestaurant(String name, long orders) {}
}