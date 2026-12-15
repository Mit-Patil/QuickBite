package com.quickbite.restaurant_order_service.util;

import com.quickbite.restaurant_order_service.dto.OrderStatsResponse;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.stream.IntStream;

public final class Months {
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private Months() {}

    public static YearMonth parse(String month) {
        if (month == null || month.isBlank()) return YearMonth.now(INDIA);
        try {
            return YearMonth.parse(month);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("month must look like 2026-10");
        }
    }

    public static List<OrderStatsResponse.DayBucket> daily(YearMonth month, Map<String, Long> counts) {
        return IntStream.rangeClosed(1, month.lengthOfMonth())
                .mapToObj(day -> month.atDay(day).toString())
                .map(key -> new OrderStatsResponse.DayBucket(key, counts.getOrDefault(key, 0L)))
                .toList();
    }
}