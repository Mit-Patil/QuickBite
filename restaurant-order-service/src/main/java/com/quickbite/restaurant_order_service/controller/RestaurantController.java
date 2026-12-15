package com.quickbite.restaurant_order_service.controller;

import com.quickbite.restaurant_order_service.dto.CreateRestaurantRequest;
import com.quickbite.restaurant_order_service.dto.OrderHistoryResponse;
import com.quickbite.restaurant_order_service.dto.OrderResponse;
import com.quickbite.restaurant_order_service.dto.OwnerOrderSummary;
import com.quickbite.restaurant_order_service.dto.RestaurantResponse;
import com.quickbite.restaurant_order_service.dto.SetActiveRequest;
import com.quickbite.restaurant_order_service.dto.UpdateRestaurantRequest;
import com.quickbite.restaurant_order_service.service.OrderHistoryService;
import com.quickbite.restaurant_order_service.service.OrderService;
import com.quickbite.restaurant_order_service.service.RestaurantService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;


@RestController
@RequestMapping("/api/restaurants")
@RequiredArgsConstructor
public class RestaurantController {
    
    private final RestaurantService restaurantService;
    private final OrderService orderService;
    private final OrderHistoryService orderHistoryService;
    
    private UUID getCurrentUserId(){
        return (UUID) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    }
    
    @PostMapping
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<RestaurantResponse> create(@Valid @RequestBody CreateRestaurantRequest request){
        RestaurantResponse response = restaurantService.createRestaurant(getCurrentUserId(), request);
        return ResponseEntity.status(201).body(response);
    }
    
    @GetMapping("/my")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<List<RestaurantResponse>> getMyRestaurants(){
        UUID ownerId = getCurrentUserId();
        return ResponseEntity.ok(restaurantService.getMyRestaurants(ownerId));
    }
    
    @GetMapping("/{id}")
    public ResponseEntity<RestaurantResponse> getById(@PathVariable UUID id){
        return ResponseEntity.ok(restaurantService.getById(id));
    }
    
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<RestaurantResponse> update(@PathVariable UUID id, @RequestBody UpdateRestaurantRequest request){
        RestaurantResponse response = restaurantService.updateRestaurant(id, getCurrentUserId(), request);
        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/{restaurantId}/orders")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<List<OrderResponse>> getRestaurantOrders(@PathVariable UUID restaurantId) {
        UUID ownerId = getCurrentUserId();
        return ResponseEntity.ok(orderService.getOrdersForRestaurant(restaurantId, ownerId));
    }
    
    @GetMapping
    public ResponseEntity<Page<RestaurantResponse>> browse(
            @RequestParam(required = false) String city,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ){
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(restaurantService.browseRestaurants(city, pageable));
    }
    
    @PostMapping("/{restaurantId}/restaurant-picture")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<RestaurantResponse> uploadRestaurantPicture(@PathVariable UUID restaurantId, @RequestParam("file") MultipartFile file){
        return ResponseEntity.ok(restaurantService.uploadRestaurantPicture(restaurantId, getCurrentUserId(), file));
    }
    
    
    @GetMapping("/{restaurantId}/orders/active")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<List<OrderResponse>> getActiveOrders(@PathVariable UUID restaurantId) {
        return ResponseEntity.ok(orderHistoryService.activeForRestaurant(restaurantId, getCurrentUserId()));
    }

    @GetMapping("/{restaurantId}/orders/history")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<OrderHistoryResponse<OwnerOrderSummary>> getOrderHistory(
            @PathVariable UUID restaurantId,
            @RequestParam(required = false) String month,
            @RequestParam(required = false) String filter,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(orderHistoryService.historyForRestaurant(
                restaurantId, getCurrentUserId(), month, filter, page, size));
    }
    
    @PatchMapping("/{id}/active")
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    public ResponseEntity<RestaurantResponse> setActive(@PathVariable UUID id, @Valid @RequestBody SetActiveRequest request) {
        return ResponseEntity.ok(restaurantService.setActive(id, getCurrentUserId(), request.active()));
    }
    
}
