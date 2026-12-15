package com.quickbite.restaurant_order_service.service;

import com.quickbite.restaurant_order_service.dto.CustomerOrderSummary;
import com.quickbite.restaurant_order_service.dto.OrderHistoryResponse;
import com.quickbite.restaurant_order_service.dto.OrderResponse;
import com.quickbite.restaurant_order_service.dto.OrderStatsResponse;
import com.quickbite.restaurant_order_service.dto.OwnerOrderSummary;
import com.quickbite.restaurant_order_service.entity.Order;
import com.quickbite.restaurant_order_service.entity.Order.OrderStatus;
import com.quickbite.restaurant_order_service.entity.Restaurant;
import com.quickbite.restaurant_order_service.repository.OrderRepository;
import com.quickbite.restaurant_order_service.repository.RestaurantRepository;
import com.quickbite.restaurant_order_service.util.CancellationReasons;
import com.quickbite.restaurant_order_service.util.Months;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class OrderHistoryService {

    public static final List<OrderStatus> ACTIVE_STATUSES = List.of(
            OrderStatus.CONFIRMED, OrderStatus.ACCEPTED, OrderStatus.PREPARING,
            OrderStatus.READY_FOR_PICKUP, OrderStatus.OUT_FOR_DELIVERY);
    private static final int MAX_PAGE_SIZE = 50;
    private static final int TOP_DISHES = 5;
    private static final int FAVOURITES = 3;

    private final OrderRepository orderRepository;
    private final RestaurantRepository restaurantRepository;
    private final OrderService orderService;

    private record Span(LocalDateTime start, LocalDateTime end, YearMonth month) {
        static Span of(String month) {
            YearMonth ym = Months.parse(month);
            return new Span(ym.atDay(1).atStartOfDay(), ym.plusMonths(1).atDay(1).atStartOfDay(), ym);
        }
    }

    private record Criteria(List<OrderStatus> statuses, String reason) {}

    private static Criteria criteria(String filter) {
        String key = (filter == null || filter.isBlank()) ? "ALL" : filter.trim().toUpperCase();
        return switch (key) {
            case "DELIVERED" -> new Criteria(List.of(OrderStatus.DELIVERED), null);
            case "CANCELLED" -> new Criteria(List.of(OrderStatus.CANCELLED), null);
            case "NO_PARTNER" -> new Criteria(List.of(OrderStatus.CANCELLED), CancellationReasons.NO_PARTNER);
            case "NOT_ACCEPTED" -> new Criteria(List.of(OrderStatus.CANCELLED), CancellationReasons.RESTAURANT_TIMEOUT);
            case "ALL" -> new Criteria(List.of(OrderStatus.DELIVERED, OrderStatus.CANCELLED), null);
            default -> throw new IllegalArgumentException("Invalid filter");
        };
    }

    // ---------- restaurant owner ----------

    @Transactional(readOnly = true)
    public List<OrderResponse> activeForRestaurant(UUID restaurantId, UUID ownerId) {
        requireOwned(restaurantId, ownerId);
        return orderRepository.findByRestaurantIdAndStatusInOrderByPlacedAtDesc(restaurantId, ACTIVE_STATUSES)
                .stream().map(orderService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderHistoryResponse<OwnerOrderSummary> historyForRestaurant(
            UUID restaurantId, UUID ownerId, String month, String filter, int page, int size) {
        requireOwned(restaurantId, ownerId);
        Span span = Span.of(month);
        Criteria criteria = criteria(filter);
        Page<Order> result = orderRepository.restaurantHistory(
                restaurantId, span.start(), span.end(), criteria.statuses(), criteria.reason(), pageable(page, size));
        return toHistory(ownerSummary(restaurantId, span), result);
    }

    private OwnerOrderSummary ownerSummary(UUID restaurantId, Span span) {
        Map<OrderStatus, OrderRepository.StatusTotals> byStatus = orderRepository
                .restaurantStatusTotals(restaurantId, span.start(), span.end()).stream()
                .collect(Collectors.toMap(OrderRepository.StatusTotals::getStatus, Function.identity()));
        long delivered = ordersWith(byStatus, OrderStatus.DELIVERED);
        BigDecimal sales = delivered == 0 ? BigDecimal.ZERO : byStatus.get(OrderStatus.DELIVERED).getSubtotal();
        BigDecimal gst = delivered == 0 ? BigDecimal.ZERO : byStatus.get(OrderStatus.DELIVERED).getTax();

        Map<String, Long> reasons = orderRepository
                .restaurantCancelReasons(restaurantId, span.start(), span.end(), OrderStatus.CANCELLED).stream()
                .collect(Collectors.toMap(OrderRepository.ReasonCount::getReason, OrderRepository.ReasonCount::getOrders));

        Map<String, Long> perDay = orderRepository
                .restaurantOrdersByDay(restaurantId, span.start(), span.end()).stream()
                .collect(Collectors.toMap(OrderRepository.DayCount::getDay, OrderRepository.DayCount::getOrders));

        List<OwnerOrderSummary.DishCount> dishes = orderRepository
                .topDishes(restaurantId, span.start(), span.end(), TOP_DISHES).stream()
                .map(row -> new OwnerOrderSummary.DishCount(row.getName(), row.getQuantity())).toList();

        return new OwnerOrderSummary(
                placed(byStatus), delivered, ordersWith(byStatus, OrderStatus.CANCELLED),
                reasons.getOrDefault(CancellationReasons.NO_PARTNER, 0L),
                reasons.getOrDefault(CancellationReasons.RESTAURANT_TIMEOUT, 0L),
                sales, average(sales, delivered), gst, Months.daily(span.month(), perDay), dishes);
    }

    private void requireOwned(UUID restaurantId, UUID ownerId) {
        Restaurant restaurant = restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        if (!restaurant.getOwnerId().equals(ownerId)) {
            throw new IllegalArgumentException("You do not own this restaurant");
        }
    }

    // ---------- customer ----------

    @Transactional(readOnly = true)
    public List<OrderResponse> activeForCustomer(UUID customerId) {
        return orderRepository.findByCustomerIdAndStatusInOrderByPlacedAtDesc(customerId, ACTIVE_STATUSES)
                .stream().map(orderService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OrderHistoryResponse<CustomerOrderSummary> historyForCustomer(
            UUID customerId, String month, String filter, int page, int size) {
        Span span = Span.of(month);
        Criteria criteria = criteria(filter);
        Page<Order> result = orderRepository.customerHistory(
                customerId, span.start(), span.end(), criteria.statuses(), criteria.reason(), pageable(page, size));
        return toHistory(customerSummary(customerId, span), result);
    }

    private CustomerOrderSummary customerSummary(UUID customerId, Span span) {
        Map<OrderStatus, OrderRepository.StatusTotals> byStatus = orderRepository
                .customerStatusTotals(customerId, span.start(), span.end()).stream()
                .collect(Collectors.toMap(OrderRepository.StatusTotals::getStatus, Function.identity()));
        long delivered = ordersWith(byStatus, OrderStatus.DELIVERED);
        BigDecimal spent = delivered == 0 ? BigDecimal.ZERO : byStatus.get(OrderStatus.DELIVERED).getTotal();

        List<OrderStatsResponse.TopRestaurant> favourites = orderRepository
                .customerTopRestaurants(customerId, span.start(), span.end(), FAVOURITES).stream()
                .map(row -> new OrderStatsResponse.TopRestaurant(row.getName(), row.getOrders())).toList();

        return new CustomerOrderSummary(
                placed(byStatus), delivered, ordersWith(byStatus, OrderStatus.CANCELLED),
                spent, average(spent, delivered), favourites);
    }

    // ---------- shared ----------

    private <S> OrderHistoryResponse<S> toHistory(S summary, Page<Order> result) {
        return new OrderHistoryResponse<>(
                summary,
                result.getContent().stream().map(orderService::toResponse).toList(),
                result.getNumber(), result.getSize(), result.getTotalElements(), result.getTotalPages());
    }

    private static Pageable pageable(int page, int size) {
        return PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), MAX_PAGE_SIZE));
    }

    private static long ordersWith(Map<OrderStatus, OrderRepository.StatusTotals> byStatus, OrderStatus status) {
        OrderRepository.StatusTotals row = byStatus.get(status);
        return row == null ? 0 : row.getOrders();
    }

    private static long placed(Map<OrderStatus, OrderRepository.StatusTotals> byStatus) {
        return byStatus.entrySet().stream()
                .filter(entry -> !AdminStatsService.NOT_PLACED.contains(entry.getKey().name()))
                .mapToLong(entry -> entry.getValue().getOrders()).sum();
    }

    private static BigDecimal average(BigDecimal sum, long count) {
        return count == 0 ? BigDecimal.ZERO : sum.divide(BigDecimal.valueOf(count), 2, RoundingMode.HALF_UP);
    }
}