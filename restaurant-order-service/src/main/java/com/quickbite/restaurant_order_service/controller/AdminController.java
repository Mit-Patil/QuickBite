package com.quickbite.restaurant_order_service.controller;

import com.quickbite.restaurant_order_service.dto.AdminRestaurantResponse;
import com.quickbite.restaurant_order_service.dto.OrderStatsResponse;
import com.quickbite.restaurant_order_service.dto.PageResponse;
import com.quickbite.restaurant_order_service.service.AdminRestaurantService;
import com.quickbite.restaurant_order_service.service.AdminStatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminStatsService adminStatsService;
    private final AdminRestaurantService adminRestaurantService;
    
    @GetMapping("/orders/stats")
    public ResponseEntity<OrderStatsResponse> orderStats(@RequestParam(required = false) String month) {
        return ResponseEntity.ok(adminStatsService.orderStats(month));
    }
    
    @GetMapping("/restaurants")
    public ResponseEntity<PageResponse<AdminRestaurantResponse>> restaurants(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(adminRestaurantService.list(q, page, size));
    }
}