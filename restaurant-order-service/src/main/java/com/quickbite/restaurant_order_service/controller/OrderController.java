package com.quickbite.restaurant_order_service.controller;

import com.quickbite.restaurant_order_service.dto.*;
import com.quickbite.restaurant_order_service.service.OrderHistoryService;
import com.quickbite.restaurant_order_service.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
@PreAuthorize("hasRole('CUSTOMER')")
public class OrderController {

    private final OrderService orderService;
    private final OrderHistoryService orderHistoryService;

    @PostMapping
    public ResponseEntity<OrderResponse> placeOrder(
            @RequestHeader("Authorization") String authHeader,
            @Valid @RequestBody PlaceOrderRequest request) {
        UUID customerId = getCurrentUserId();
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.placeOrder(customerId, authHeader, request));
    }

    @GetMapping
    public ResponseEntity<List<OrderResponse>> getMyOrders() {
        UUID customerId = getCurrentUserId();
        return ResponseEntity.ok(orderService.getMyOrders(customerId));
    }

    @GetMapping("/delivery-quote")
    public ResponseEntity<DeliveryQuoteResponse> deliveryQuote(
            @RequestHeader("Authorization") String authHeader,
            @RequestParam UUID addressId) {
        return ResponseEntity.ok(orderService.getDeliveryQuote(getCurrentUserId(), authHeader, addressId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrderResponse> getById(@PathVariable UUID id) {
        UUID customerId = getCurrentUserId();
        return ResponseEntity.ok(orderService.getById(id, customerId));
    }

    @GetMapping("/{id}/tracking")
    public ResponseEntity<TrackingInfoResponse> getTracking(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.getTrackingInfo(id, getCurrentUserId()));
    }

    @GetMapping("/{id}/route")
    @PreAuthorize("hasRole('DELIVERY_PARTNER')")
    public ResponseEntity<TrackingInfoResponse> getRoute(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.getRouteForPartner(id, getCurrentUserId()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<OrderResponse> updateStatus(@PathVariable UUID id, @Valid @RequestBody UpdateOrderStatusRequest request){
        UUID ownerId = getCurrentUserId();
        return ResponseEntity.ok(orderService.updateOrderStatus(id, ownerId, request));
    }
    
    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<OrderResponse> cancelOrder(@PathVariable UUID id, @Valid @RequestBody CancelOrderRequest request){
        UUID ownerId = getCurrentUserId();
        return ResponseEntity.ok(orderService.cancelOrder(id, ownerId, request));
    }
    
    @PatchMapping("/{id}/accept")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<OrderResponse> acceptOrder(@PathVariable UUID id){
        return ResponseEntity.ok(orderService.acceptOrder(id, getCurrentUserId()));
    }
    
    @PatchMapping("/{id}/reject")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<OrderResponse> rejectOrder(@PathVariable UUID id, @Valid @RequestBody CancelOrderRequest request){
        return ResponseEntity.ok(orderService.rejectOrder(id, getCurrentUserId(), request));
    }

    @PatchMapping("/{id}/pickup")
    @PreAuthorize("hasRole('DELIVERY_PARTNER')")
    public ResponseEntity<OrderResponse> pickUp(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.pickUpOrder(id, getCurrentUserId()));
    }

    @PatchMapping("/{id}/deliver")
    @PreAuthorize("hasRole('DELIVERY_PARTNER')")
    public ResponseEntity<OrderResponse> deliver(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.deliverOrder(id, getCurrentUserId()));
    }
    
    private UUID getCurrentUserId() {
        return (UUID) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }
    
        @GetMapping("/active")
    public ResponseEntity<List<OrderResponse>> getActive() {
        return ResponseEntity.ok(orderHistoryService.activeForCustomer(getCurrentUserId()));
    }

    @GetMapping("/history")
    public ResponseEntity<OrderHistoryResponse<CustomerOrderSummary>> getHistory(
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String filter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(orderHistoryService.historyForCustomer(getCurrentUserId(), month, filter, page, size));
    }

    @PatchMapping("/{id}/customer-cancel")
    public ResponseEntity<OrderResponse> customerCancel(@PathVariable UUID id) {
        return ResponseEntity.ok(orderService.cancelOrderByCustomer(id, getCurrentUserId()));
    }
}