package com.quickbite.restaurant_order_service.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.quickbite.restaurant_order_service.dto.CreateRestaurantRequest;
import com.quickbite.restaurant_order_service.dto.RestaurantResponse;
import com.quickbite.restaurant_order_service.dto.UpdateRestaurantRequest;
import com.quickbite.restaurant_order_service.entity.Restaurant;
import com.quickbite.restaurant_order_service.entity.Restaurant.RestaurantType;
import com.quickbite.restaurant_order_service.repository.OrderRepository;
import com.quickbite.restaurant_order_service.repository.RestaurantRepository;
import com.quickbite.restaurant_order_service.util.GeoValidator;
import java.io.IOException;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;


@Service
@RequiredArgsConstructor
public class RestaurantService {
    
    private final RestaurantRepository restaurantRepository;
    private final Cloudinary cloudinary;
    private final OrderRepository orderRepository;
    
    public RestaurantResponse createRestaurant(UUID ownerId, CreateRestaurantRequest request){
    
        GeoValidator.validateCoordinates(request.getLatitude(), request.getLongitude());
        GeoValidator.validatePincode(request.getPincode());

        Restaurant restaurant = Restaurant.builder()
                .ownerId(ownerId)
                .name(request.getName())
                .description(request.getDescription())
                .cuisineType(request.getCuisineType())
                .restaurantType(RestaurantType.valueOf(request.getRestaurantType().toUpperCase()))
                .addressLine(request.getAddressLine())
                .city(request.getCity())
                .pincode(request.getPincode())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .twentyFourSeven(request.isTwentyFourSeven())
                .openingTime(request.getOpeningTime() != null ? LocalTime.parse(request.getOpeningTime()) : null)
                .closingTime(request.getClosingTime() != null ? LocalTime.parse(request.getClosingTime()) : null)
                .isOpen(true)
                .isActive(true)
                .build();
        
        if (!restaurant.isTwentyFourSeven() && (restaurant.getOpeningTime() == null || restaurant.getClosingTime() == null)) {
            throw new IllegalArgumentException("Opening and closing time are required unless the restaurant is open 24/7");
        }
        
        Restaurant saved = restaurantRepository.save(restaurant);
        return toResponse(saved);  
    }
    
    public List<RestaurantResponse> getMyRestaurants(UUID ownerId){
        return restaurantRepository.findByOwnerId(ownerId)
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }
    
    public RestaurantResponse getById(UUID restaurantId){
        Restaurant restaurant  = restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        return toResponse(restaurant);
    }
    
    public RestaurantResponse updateRestaurant(UUID restaurantId, UUID ownerId, UpdateRestaurantRequest request){
        Restaurant restaurant = restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));
        
        if(!restaurant.getOwnerId().equals(ownerId)){
            throw new IllegalArgumentException("You Do not own this Restaurant");
        }
        
        if (request.getName() != null && !request.getName().isBlank()) {
            restaurant.setName(request.getName());
        }
        if (request.getDescription() != null) restaurant.setDescription(request.getDescription());
        if (request.getCuisineType() != null) restaurant.setCuisineType(request.getCuisineType());
        if (request.getAddressLine() != null && !request.getAddressLine().isBlank()) {
            restaurant.setAddressLine(request.getAddressLine());
        }
        if (request.getCity() != null && !request.getCity().isBlank()) {
            restaurant.setCity(request.getCity());
        }
        if (request.getPincode() != null && !request.getPincode().isBlank()) {
            GeoValidator.validatePincode(request.getPincode());
            restaurant.setPincode(request.getPincode());
        }
        if (request.getLatitude() != null || request.getLongitude() != null) {
            GeoValidator.validateCoordinates(request.getLatitude(), request.getLongitude());
            restaurant.setLatitude(request.getLatitude());
            restaurant.setLongitude(request.getLongitude());
        }
        if (request.getOpeningTime() != null && !request.getOpeningTime().isBlank()){
            restaurant.setOpeningTime(LocalTime.parse(request.getOpeningTime()));
        }
        if (request.getClosingTime() != null && !request.getClosingTime().isBlank()){
            restaurant.setClosingTime(LocalTime.parse(request.getClosingTime()));
        }
        if (request.getIsOpen() != null) restaurant.setOpen(request.getIsOpen());
        if (request.getTwentyFourSeven() != null) restaurant.setTwentyFourSeven(request.getTwentyFourSeven());
        if (request.getRestaurantType() != null) {
            restaurant.setRestaurantType(RestaurantType.valueOf(request.getRestaurantType().toUpperCase()));
        }
        
        if (!restaurant.isTwentyFourSeven() && (restaurant.getOpeningTime() == null || restaurant.getClosingTime() == null)) {
            throw new IllegalArgumentException("Opening and closing time are required unless the restaurant is open 24/7");
        }

        Restaurant saved = restaurantRepository.save(restaurant);
        
        return toResponse(saved);
    }
    
    public RestaurantResponse setActive(UUID restaurantId, UUID ownerId, boolean active) {
        Restaurant restaurant = restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found"));

        if (!restaurant.getOwnerId().equals(ownerId)) {
            throw new IllegalArgumentException("You do not own this restaurant");
        }
        if (active && restaurant.isAdminSuspended()) {
            throw new IllegalStateException("This restaurant was suspended by an admin and only an admin can restore it");
        }
        if (!active && orderRepository.existsByRestaurantIdAndStatusIn(restaurantId, OrderHistoryService.ACTIVE_STATUSES)) {
            throw new IllegalStateException("You still have active orders. Finish or cancel them before deactivating");
        }

        restaurant.setActive(active);
        return toResponse(restaurantRepository.save(restaurant));
    }
    
    public RestaurantResponse uploadRestaurantPicture(UUID restaurantId, UUID ownerId, MultipartFile file){
        Restaurant restaurant = restaurantRepository.findById(restaurantId)
                .orElseThrow(() -> new IllegalArgumentException("Restaurant not found."));
    
        if(!restaurant.getOwnerId().equals(ownerId)){
            throw new IllegalArgumentException("Your not owner of this restaurant.");
        }
        
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please choose an image");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.startsWith("image/")) {
            throw new IllegalArgumentException("Only image files are allowed");
        }

        Map uploadResult;
        
        try {
            uploadResult = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap("folder", "quickbite/restaurant-picture"));
        } catch (IOException e) {
            throw new IllegalArgumentException("Failed to upload Image");
        }
        
        String imageUrl = (String) uploadResult.get("secure_url");
        
        restaurant.setImageUrl(imageUrl);
        restaurantRepository.save(restaurant);
        
        return toResponse(restaurant);
    }
    
    public Page<RestaurantResponse> browseRestaurants(String city, Pageable pageable) {
        Page<Restaurant> restaurants;
        if (city == null || city.isBlank()) {
            restaurants = restaurantRepository.findByIsActiveTrueAndAdminSuspendedFalse(pageable);
        } else {
            restaurants = restaurantRepository.findByCityIgnoreCaseAndIsActiveTrueAndAdminSuspendedFalse(city, pageable);
        }
        return restaurants.map(this::toResponse);
    }
    
    private RestaurantResponse toResponse(Restaurant r) {
        return RestaurantResponse.builder()
                .id(r.getId())
                .name(r.getName())
                .description(r.getDescription())
                .cuisineType(r.getCuisineType())
                .restaurantType(r.getRestaurantType().name())
                .addressLine(r.getAddressLine())
                .city(r.getCity())
                .pincode(r.getPincode())
                .latitude(r.getLatitude())
                .longitude(r.getLongitude())
                .twentyFourSeven(r.isTwentyFourSeven())
                .openingTime(r.getOpeningTime() != null ? r.getOpeningTime().toString() : null)
                .closingTime(r.getClosingTime() != null ? r.getClosingTime().toString() : null)
                .isOpen(r.isOpen())
                .isActive(r.isActive())
                .listed(r.isListed())
                .adminSuspended(r.isAdminSuspended())
                .imageUrl(r.getImageUrl())
                .createdAt(r.getCreatedAt())
                .build();
    }
    
}
