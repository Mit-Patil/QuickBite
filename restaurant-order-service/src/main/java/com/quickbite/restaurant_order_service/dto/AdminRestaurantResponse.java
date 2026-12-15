package com.quickbite.restaurant_order_service.dto;

import java.time.LocalDateTime;
import java.util.UUID;

public record AdminRestaurantResponse(
        UUID id,
        String name,
        UUID ownerId,
        String city,
        String cuisineType,
        String restaurantType,
        boolean open,
        boolean active,
        boolean adminSuspended,
        LocalDateTime createdAt,
        long orders,
        long delivered) {
}