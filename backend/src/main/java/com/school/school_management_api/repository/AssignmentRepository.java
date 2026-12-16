package com.school.school_management_api.repository;

import com.school.school_management_api.model.Assignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AssignmentRepository extends JpaRepository<Assignment, Long> {
    List<Assignment> findByCourseIdAndTenantId(Long courseId, String tenantId);
    List<Assignment> findByTenantId(String tenantId);
}