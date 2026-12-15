package com.quickbite.restaurant_order_service.repository;

import com.quickbite.restaurant_order_service.entity.Restaurant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RestaurantRepository extends JpaRepository<Restaurant,UUID> {
    
    List<Restaurant> findByOwnerId(UUID ownerId);
    Page<Restaurant> findByCityIgnoreCaseAndIsActiveTrue(String city, Pageable pageable);
    Page<Restaurant> findByIsActiveTrue(Pageable pageable);
    
    Page<Restaurant> findByIsActiveTrueAndAdminSuspendedFalse(Pageable pageable);
    Page<Restaurant> findByCityIgnoreCaseAndIsActiveTrueAndAdminSuspendedFalse(String city, Pageable pageable);
    
    @Query("""
        select r from Restaurant r
        where lower(r.name) like lower(concat('%', :q, '%'))
           or lower(r.city) like lower(concat('%', :q, '%'))
        """)
    Page<Restaurant> adminSearch(@Param("q") String q, Pageable pageable);
}
