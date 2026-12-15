
package com.quickbite.user_service.controller;

import com.quickbite.user_service.dto.AddressRequest;
import com.quickbite.user_service.dto.AddressResponse;
import com.quickbite.user_service.dto.CustomerProfileResponse;
import com.quickbite.user_service.dto.DeliveryPartnerProfileResponse;
import com.quickbite.user_service.dto.LoginRequest;
import com.quickbite.user_service.dto.LoginResponse;
import com.quickbite.user_service.dto.PageResponse;
import com.quickbite.user_service.dto.RegisterDeliveryPartnerRequest;
import com.quickbite.user_service.dto.RegisterRequest;
import com.quickbite.user_service.dto.RegisterRestaurantOwnerRequest;
import com.quickbite.user_service.dto.RestaurantOwnerProfileResponse;
import com.quickbite.user_service.dto.SetActiveRequest;
import com.quickbite.user_service.dto.UpdateCustomerProfileRequest;
import com.quickbite.user_service.dto.UpdateDeliveryPartnerProfileRequest;
import com.quickbite.user_service.dto.UpdateLocationRequest;
import com.quickbite.user_service.dto.UpdateRestaurantOwnerProfileRequest;
import com.quickbite.user_service.dto.UserResponse;
import com.quickbite.user_service.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/users")
public class UserController {
    
    private final UserService userService;
    
    
    public UserController(UserService userService)
    {
        this.userService = userService;
    }
    
    private UUID getCurrentUserId(){
        var authentication = org.springframework.security.core.context.SecurityContextHolder
                .getContext()
                .getAuthentication();
        
        return UUID.fromString((String) authentication.getPrincipal());
    }
    
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request){
        UserResponse response  = userService.register(request);
        return ResponseEntity.status(201).body(response);
    }
    
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request){
        LoginResponse response = userService.login(request);
        return ResponseEntity.ok(response);
    }
    
    @GetMapping("/me")
    public ResponseEntity<?> me(){
      return ResponseEntity.ok(userService.getProfile(getCurrentUserId()));
    }
    
    
    @PostMapping("/register/restaurant-owner")
    public ResponseEntity<UserResponse> registerRestaurantOwner(@Valid @RequestBody RegisterRestaurantOwnerRequest request){
        UserResponse response = userService.registerRestaurantOwner(request);
        return ResponseEntity.status(201).body(response);
    }
    
    @PostMapping("/register/delivery-partner")
    public ResponseEntity<UserResponse> registerDeliveryPartner(@Valid @RequestBody RegisterDeliveryPartnerRequest request){
        
        UserResponse response = userService.registerDeliveryPartner(request);
        return ResponseEntity.status(201).body(response);
        
    }
    
    @PreAuthorize("hasRole('CUSTOMER')")
    @PutMapping("/me/customer")
    public ResponseEntity<CustomerProfileResponse> updateCustomerProfile(@RequestBody UpdateCustomerProfileRequest request){
        return ResponseEntity.ok(userService.updateCustomerProfile(getCurrentUserId(), request));
    }
    
    @PreAuthorize("hasRole('DELIVERY_PARTNER')")
    @PutMapping("/me/delivery-partner")
    public ResponseEntity<DeliveryPartnerProfileResponse> updateDeliveryPartnerProfile(@RequestBody UpdateDeliveryPartnerProfileRequest request){
        return ResponseEntity.ok(userService.updateDeliveryPartnerProfile(getCurrentUserId(), request));
    }
    
    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    @PutMapping("/me/restaurant-owner")
    public ResponseEntity<RestaurantOwnerProfileResponse> updateRestaunrantOwnerProfile(@RequestBody UpdateRestaurantOwnerProfileRequest request){
        return ResponseEntity.ok(userService.updateRestaunrantOwnerProfile(getCurrentUserId(), request));
    }
    
    @PostMapping("/me/addresses")
    public ResponseEntity<AddressResponse> addAddress(@Valid @RequestBody AddressRequest request){
        AddressResponse response = userService.addAddress(getCurrentUserId(), request);
        return ResponseEntity.status(201).body(response);
    }
    
    @GetMapping("/me/addresses")
    public ResponseEntity<List<AddressResponse>> getAddresses(){
        return ResponseEntity.ok(userService.getAddresses(getCurrentUserId()));
    }
    
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/names")
    public ResponseEntity<Map<UUID, String>> getNames(@RequestParam List<UUID> ids) {
        return ResponseEntity.ok(userService.getNames(ids));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/admin/users/{id}/active")
    public ResponseEntity<UserResponse> setActive(@PathVariable UUID id, @Valid @RequestBody SetActiveRequest request) {
        return ResponseEntity.ok(userService.setActive(id, getCurrentUserId(), request.active()));
    }

    @GetMapping("/session")
    public ResponseEntity<Void> session() {
        // reaching this method already proves the token is valid and the account is active
        return ResponseEntity.noContent().build();
    }
    
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/admin/users")
    public ResponseEntity<PageResponse<UserResponse>> listUsers(
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(userService.listUsers(role, q, page, size));
    }
    
    @DeleteMapping("/me/addresses/{addressId}")
    public ResponseEntity<Void> deleteAddress(@PathVariable UUID addressId){
        userService.deleteAddress(getCurrentUserId(), addressId);
        return ResponseEntity.noContent().build();
    }
    
    @PutMapping("/me/addresses/{addressId}")
    public ResponseEntity<AddressResponse> updateAddress(@PathVariable UUID addressId,@RequestBody AddressRequest request){
        return  ResponseEntity.ok(userService.updateAddress(getCurrentUserId(), addressId, request));
    }
    
    @PreAuthorize("hasRole('CUSTOMER')")
    @PostMapping("/me/profile-picture")
    public ResponseEntity<CustomerProfileResponse> uploadProfilePicture(@RequestParam("file") MultipartFile file){
        return ResponseEntity.ok(userService.uploadProfilePicture(getCurrentUserId(), file));
    }

    @PreAuthorize("hasRole('DELIVERY_PARTNER')")
    @PostMapping("/me/delivery-partner-picture")
    public ResponseEntity<DeliveryPartnerProfileResponse> uploadDeliveryPartnerPicture(@RequestParam("file") MultipartFile file){
        return ResponseEntity.ok(userService.uploadDeliveryPartnerPicture(getCurrentUserId(), file));
    }

    @PreAuthorize("hasRole('RESTAURANT_OWNER')")
    @PostMapping("/me/restaurant-logo")
    public ResponseEntity<RestaurantOwnerProfileResponse> uploadRestaurantLogo(@RequestParam("file") MultipartFile file){
        return ResponseEntity.ok(userService.uploadRestaurantLogo(getCurrentUserId(), file));
    }
    
    
    @PutMapping("/me/delivery-partner/location")
    @PreAuthorize("hasRole('DELIVERY_PARTNER')")
    public ResponseEntity<DeliveryPartnerProfileResponse> updateLocation(
    @Valid @RequestBody UpdateLocationRequest request){
        return ResponseEntity.ok(userService.updateDeliveryPartnerLocation(getCurrentUserId(), request));
    }
    
}
