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
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User,UUID> {
    
    Optional<User> findByEmail(String email);
    
    boolean existsByEmail(String email);
    
    List<User> findByIdIn(Collection<UUID> ids);
    
    @Query("""
        select u from User u
        where (:role is null or u.role = :role)
          and (lower(u.fullName) like lower(concat('%', :q, '%'))
               or lower(u.email) like lower(concat('%', :q, '%')))
        """)
    Page<User> search(@Param("role") User.Role role,
                      @Param("q") String q,
                      Pageable pageable);
}
