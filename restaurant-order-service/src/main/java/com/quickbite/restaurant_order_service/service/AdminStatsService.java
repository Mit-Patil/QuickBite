package com.quickbite.restaurant_order_service.service;

import com.quickbite.restaurant_order_service.dto.OrderStatsResponse;
import com.quickbite.restaurant_order_service.repository.OrderRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminStatsService {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");
    private static final Set<String> NOT_PLACED = Set.of("PENDING", "PAYMENT_PROCESSING", "PAYMENT_FAILED");
    private static final int TOP_RESTAURANTS = 5;

    private final OrderRepository orderRepository;

    @Transactional(readOnly = true)
    public OrderStatsResponse orderStats(String month) {
        YearMonth yearMonth = parseMonth(month);
        LocalDateTime start = yearMonth.atDay(1).atStartOfDay();
        LocalDateTime end = yearMonth.plusMonths(1).atDay(1).atStartOfDay();

        Map<String, OrderRepository.StatusTotal> byStatus = orderRepository.statusTotals(start, end).stream()
                .collect(Collectors.toMap(OrderRepository.StatusTotal::getStatus, Function.identity()));
        long delivered = ordersWith(byStatus, "DELIVERED");
        long cancelled = ordersWith(byStatus, "CANCELLED");
        long paymentFailed = ordersWith(byStatus, "PAYMENT_FAILED");
        long placed = byStatus.entrySet().stream()
                .filter(entry -> !NOT_PLACED.contains(entry.getKey()))
                .mapToLong(entry -> entry.getValue().getOrders()).sum();
        BigDecimal revenue = byStatus.containsKey("DELIVERED") ? byStatus.get("DELIVERED").getTotal() : BigDecimal.ZERO;
        BigDecimal average = delivered == 0 ? BigDecimal.ZERO
                : revenue.divide(BigDecimal.valueOf(delivered), 2, RoundingMode.HALF_UP);
        double cancelRate = placed == 0 ? 0 : Math.round(cancelled * 1000.0 / placed) / 10.0;

        long[] perHour = new long[24];
        orderRepository.ordersByHour(start, end).forEach(row -> perHour[row.getHour()] = row.getOrders());
        List<OrderStatsResponse.HourBucket> hours = IntStream.range(0, 24)
                .mapToObj(hour -> new OrderStatsResponse.HourBucket(hour, perHour[hour])).toList();

        Map<String, Long> perDay = orderRepository.ordersByDay(start, end).stream()
                .collect(Collectors.toMap(OrderRepository.DayCount::getDay, OrderRepository.DayCount::getOrders));
        List<OrderStatsResponse.DayBucket> days = IntStream.rangeClosed(1, yearMonth.lengthOfMonth())
                .mapToObj(day -> yearMonth.atDay(day).toString())
                .map(key -> new OrderStatsResponse.DayBucket(key, perDay.getOrDefault(key, 0L))).toList();

        List<OrderStatsResponse.TopRestaurant> top = orderRepository.topRestaurants(start, end, TOP_RESTAURANTS).stream()
                .map(row -> new OrderStatsResponse.TopRestaurant(row.getName(), row.getOrders())).toList();

        return new OrderStatsResponse(yearMonth.toString(),
                new OrderStatsResponse.Kpis(placed, delivered, cancelled, paymentFailed, cancelRate, revenue, average),
                hours, days, top);
    }

    private long ordersWith(Map<String, OrderRepository.StatusTotal> byStatus, String status) {
        OrderRepository.StatusTotal row = byStatus.get(status);
        return row == null ? 0 : row.getOrders();
    }

    private YearMonth parseMonth(String month) {
        if (month == null || month.isBlank()) return YearMonth.now(INDIA);
        try {
            return YearMonth.parse(month);
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("month must look like 2026-10");
        }
    }
}