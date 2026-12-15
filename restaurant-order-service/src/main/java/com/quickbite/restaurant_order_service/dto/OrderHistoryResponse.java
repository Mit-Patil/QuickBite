package com.quickbite.restaurant_order_service.dto;

import java.util.List;

public record OrderHistoryResponse<S>(
        S summary,
        List<OrderResponse> items,
        int page,
        int size,
        long totalElements,
        int totalPages) {
}