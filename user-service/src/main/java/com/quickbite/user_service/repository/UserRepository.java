/**
 *
 * @author patil
 */

package com.quickbite.user_service.repository;

import com.quickbite.user_service.entity.User;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User,UUID> {
    
    Optional<User> findByEmail(String email);
    
    boolean existsByEmail(String email);
    
    List<User> findByIdIn(Collection<UUID> ids);
}
