package com.quickbite.restaurant_order_service.repository;

import com.quickbite.restaurant_order_service.entity.Order;
import com.quickbite.restaurant_order_service.entity.Order.OrderStatus;
import jakarta.persistence.LockModeType;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import java.math.BigDecimal;
import java.util.Collection;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface OrderRepository extends JpaRepository<Order, UUID> {
    List<Order> findByCustomerIdOrderByPlacedAtDesc(UUID customerId);
    List<Order> findByRestaurantIdAndStatus(UUID restaurantId, OrderStatus status);
    List<Order> findByRestaurantIdOrderByPlacedAtDesc(UUID restaurantId);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Order> findWithLockById(UUID id);
    List<Order> findByStatusAndPlacedAtBefore(OrderStatus status, LocalDateTime cutoff);
    boolean existsByRestaurantIdAndStatusIn(UUID restaurantId, Collection<OrderStatus> statuses);

    String PLACED_ONLY = "status NOT IN ('PENDING', 'PAYMENT_PROCESSING', 'PAYMENT_FAILED')";

interface HourCount { Integer getHour(); Long getOrders(); }
interface DayCount { String getDay(); Long getOrders(); }
interface StatusTotal { String getStatus(); Long getOrders(); BigDecimal getTax(); BigDecimal getTotal(); }
interface RestaurantCount { String getName(); Long getOrders(); }

@Query(value = "SELECT status AS status, COUNT(*) AS orders, COALESCE(SUM(total_amount), 0) AS total "
        + "FROM orders WHERE placed_at >= :start AND placed_at < :end GROUP BY status", nativeQuery = true)
List<StatusTotal> statusTotals(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

@Query(value = "SELECT CAST(EXTRACT(HOUR FROM placed_at) AS integer) AS hour, COUNT(*) AS orders "
        + "FROM orders WHERE placed_at >= :start AND placed_at < :end AND " + PLACED_ONLY
        + " GROUP BY 1 ORDER BY 1", nativeQuery = true)
List<HourCount> ordersByHour(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

@Query(value = "SELECT TO_CHAR(placed_at, 'YYYY-MM-DD') AS day, COUNT(*) AS orders "
        + "FROM orders WHERE placed_at >= :start AND placed_at < :end AND " + PLACED_ONLY
        + " GROUP BY 1 ORDER BY 1", nativeQuery = true)
List<DayCount> ordersByDay(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

@Query(value = "SELECT r.name AS name, COUNT(*) AS orders FROM orders o JOIN restaurants r ON r.id = o.restaurant_id "
        + "WHERE o.placed_at >= :start AND o.placed_at < :end "
        + "AND o.status NOT IN ('PENDING', 'PAYMENT_PROCESSING', 'PAYMENT_FAILED') "
        + "GROUP BY r.id, r.name ORDER BY orders DESC LIMIT :limit", nativeQuery = true)
List<RestaurantCount> topRestaurants(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
                                     @Param("limit") int limit);

interface RestaurantStatusCount {
    UUID getRestaurantId();
    Order.OrderStatus getStatus();
    long getOrders();
}

@Query("""
        select o.restaurant.id as restaurantId, o.status as status, count(o) as orders
        from com.quickbite.restaurant_order_service.entity.Order o
        where o.restaurant.id in :ids
        group by o.restaurant.id, o.status
        """)
List<RestaurantStatusCount> countByRestaurantAndStatus(@Param("ids") Collection<UUID> ids);

List<Order> findByRestaurantIdAndStatusNotOrderByPlacedAtDesc(UUID restaurantId, OrderStatus status);
List<Order> findByCustomerIdAndStatusNotOrderByPlacedAtDesc(UUID customerId, OrderStatus status);

    List<Order> findByRestaurantIdAndStatusInOrderByPlacedAtDesc(UUID restaurantId, Collection<OrderStatus> statuses);
    List<Order> findByCustomerIdAndStatusInOrderByPlacedAtDesc(UUID customerId, Collection<OrderStatus> statuses);

    interface StatusTotals { OrderStatus getStatus(); long getOrders(); BigDecimal getSubtotal(); BigDecimal getTax(); BigDecimal getTotal(); }
    interface ReasonCount { String getReason(); long getOrders(); }
    interface DishQuantity { String getName(); long getQuantity(); }

    @Query("""
            select o from com.quickbite.restaurant_order_service.entity.Order o
            where o.restaurant.id = :restaurantId
              and o.placedAt >= :start and o.placedAt < :end
              and o.status in :statuses
              and (:reason is null or o.cancellationReason = :reason)
            order by o.placedAt desc
            """)
    Page<Order> restaurantHistory(@Param("restaurantId") UUID restaurantId,
                                  @Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
                                  @Param("statuses") Collection<OrderStatus> statuses,
                                  @Param("reason") String reason, Pageable pageable);

    @Query("""
            select o from com.quickbite.restaurant_order_service.entity.Order o
            where o.customerId = :customerId
              and o.placedAt >= :start and o.placedAt < :end
              and o.status in :statuses
              and (:reason is null or o.cancellationReason = :reason)
            order by o.placedAt desc
            """)
    Page<Order> customerHistory(@Param("customerId") UUID customerId,
                                @Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
                                @Param("statuses") Collection<OrderStatus> statuses,
                                @Param("reason") String reason, Pageable pageable);

    @Query("""
            select o.status as status, count(o) as orders, sum(o.subtotal) as subtotal, sum(o.taxAmount) as tax, sum(o.totalAmount) as total
            from com.quickbite.restaurant_order_service.entity.Order o
            where o.restaurant.id = :restaurantId and o.placedAt >= :start and o.placedAt < :end
            group by o.status
            """)
    List<StatusTotals> restaurantStatusTotals(@Param("restaurantId") UUID restaurantId,
                                              @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("""
            select o.status as status, count(o) as orders, sum(o.subtotal) as subtotal, sum(o.taxAmount) as tax, sum(o.totalAmount) as total
            from com.quickbite.restaurant_order_service.entity.Order o
            where o.customerId = :customerId and o.placedAt >= :start and o.placedAt < :end
            group by o.status
            """)
    List<StatusTotals> customerStatusTotals(@Param("customerId") UUID customerId,
                                            @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query("""
            select o.cancellationReason as reason, count(o) as orders
            from com.quickbite.restaurant_order_service.entity.Order o
            where o.restaurant.id = :restaurantId and o.status = :status and o.cancellationReason is not null
              and o.placedAt >= :start and o.placedAt < :end
            group by o.cancellationReason
            """)
    List<ReasonCount> restaurantCancelReasons(@Param("restaurantId") UUID restaurantId,
                                              @Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
                                              @Param("status") OrderStatus status);

    @Query(value = "SELECT TO_CHAR(placed_at, 'YYYY-MM-DD') AS day, COUNT(*) AS orders FROM orders "
            + "WHERE restaurant_id = :restaurantId AND placed_at >= :start AND placed_at < :end AND " + PLACED_ONLY
            + " GROUP BY 1 ORDER BY 1", nativeQuery = true)
    List<DayCount> restaurantOrdersByDay(@Param("restaurantId") UUID restaurantId,
                                         @Param("start") LocalDateTime start, @Param("end") LocalDateTime end);

    @Query(value = "SELECT oi.item_name AS name, SUM(oi.quantity) AS quantity "
            + "FROM order_items oi JOIN orders o ON o.id = oi.order_id "
            + "WHERE o.restaurant_id = :restaurantId AND o.status = 'DELIVERED' "
            + "AND o.placed_at >= :start AND o.placed_at < :end "
            + "GROUP BY oi.item_name ORDER BY SUM(oi.quantity) DESC, oi.item_name LIMIT :limit", nativeQuery = true)
    List<DishQuantity> topDishes(@Param("restaurantId") UUID restaurantId,
                                 @Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
                                 @Param("limit") int limit);

    @Query(value = "SELECT r.name AS name, COUNT(*) AS orders FROM orders o JOIN restaurants r ON r.id = o.restaurant_id "
            + "WHERE o.customer_id = :customerId AND o.placed_at >= :start AND o.placed_at < :end "
            + "AND o.status NOT IN ('PENDING', 'PAYMENT_PROCESSING', 'PAYMENT_FAILED') "
            + "GROUP BY r.id, r.name ORDER BY COUNT(*) DESC, r.name LIMIT :limit", nativeQuery = true)
    List<RestaurantCount> customerTopRestaurants(@Param("customerId") UUID customerId,
                                                 @Param("start") LocalDateTime start, @Param("end") LocalDateTime end,
                                                 @Param("limit") int limit);
}
