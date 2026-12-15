package com.quickbite.restaurant_order_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Data;
import java.time.LocalDateTime;
import java.util.UUID;

@JsonIgnoreProperties({"open", "active"})
@Data
@Builder
public class RestaurantResponse {
    private UUID id;
    private String name;
    private String description;
    private String cuisineType;
    private String restaurantType;
    private String addressLine;
    private String city;
    private String pincode;
    private boolean twentyFourSeven;
    private String openingTime;
    private String closingTime;
    private Double latitude;
    private Double longitude;
    private String imageUrl;
    
    @JsonProperty("isOpen")
    private boolean isOpen;
    
    @JsonProperty("isActive")
    private boolean isActive;

    private boolean adminSuspended;
    private boolean listed;
    
    private LocalDateTime createdAt;
}