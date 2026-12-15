package com.quickbite.restaurant_order_service.service;

import com.quickbite.restaurant_order_service.dto.AdminRestaurantResponse;
import com.quickbite.restaurant_order_service.dto.PageResponse;
import com.quickbite.restaurant_order_service.entity.Restaurant;
import com.quickbite.restaurant_order_service.entity.Order.OrderStatus;
import com.quickbite.restaurant_order_service.repository.OrderRepository;
import com.quickbite.restaurant_order_service.repository.RestaurantRepository;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AdminRestaurantService {

    private final RestaurantRepository restaurantRepository;
    private final OrderRepository orderRepository;

    private record Counts(long orders, long delivered) {}
    
    @Transactional
    public void setSuspended(UUID restaurantId, boolean suspended) {
        Restaurant restaurant = restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        restaurant.setAdminSuspended(suspended);
        restaurantRepository.save(restaurant);
    }

    @Transactional
    public void setOwnerSuspended(UUID ownerId, boolean suspended) {
        List<Restaurant> restaurants = restaurantRepository.findByOwnerId(ownerId);
        restaurants.forEach(restaurant -> restaurant.setAdminSuspended(suspended));
        restaurantRepository.saveAll(restaurants);
    }
    
    @Transactional(readOnly = true)
    public PageResponse<AdminRestaurantResponse> list(String q, int page, int size) {
        String term = (q == null) ? "" : q.trim();
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);

        Pageable pageable = PageRequest.of(safePage, safeSize,
                Sort.by("createdAt").descending().and(Sort.by("id")));
        Page<Restaurant> result = restaurantRepository.adminSearch(term, pageable);

        List<UUID> ids = result.getContent().stream().map(Restaurant::getId).toList();
        Map<UUID, Counts> counts = new HashMap<>();
        if (!ids.isEmpty()) {
            for (OrderRepository.RestaurantStatusCount row : orderRepository.countByRestaurantAndStatus(ids)) {
                long placed = AdminStatsService.NOT_PLACED.contains(row.getStatus().name()) ? 0 : row.getOrders();
                long delivered = row.getStatus() == OrderStatus.DELIVERED ? row.getOrders() : 0;
                counts.merge(row.getRestaurantId(), new Counts(placed, delivered),
                        (a, b) -> new Counts(a.orders() + b.orders(), a.delivered() + b.delivered()));
            }
        }

        List<AdminRestaurantResponse> items = result.getContent().stream()
                .map(r -> {
                    Counts c = counts.getOrDefault(r.getId(), new Counts(0, 0));
                    return new AdminRestaurantResponse(
                            r.getId(), r.getName(), r.getOwnerId(), r.getCity(),
                            r.getCuisineType(), r.getRestaurantType().name(),
                            r.isOpen(), r.isActive(), r.isAdminSuspended(), r.getCreatedAt(),
                            c.orders(), c.delivered());
                })
                .toList();

        return new PageResponse<>(items, result.getNumber(), result.getSize(),
                result.getTotalElements(), result.getTotalPages());
    }
}