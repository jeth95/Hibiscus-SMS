package com.school.school_management_api.repository;

import com.school.school_management_api.model.Guardian;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface GuardianRepository extends JpaRepository<Guardian, Long> {
    Optional<Guardian> findByEmailIgnoreCase(String email);
    Optional<Guardian> findFirstByNameIgnoreCase(String name);
}