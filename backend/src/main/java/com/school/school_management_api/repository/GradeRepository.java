package com.school.school_management_api.repository;

import com.school.school_management_api.model.Grade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface GradeRepository extends JpaRepository<Grade, Long> {
    List<Grade> findByStudentIdAndTenantId(Long studentId, String tenantId);
    List<Grade> findByAssignmentIdAndTenantId(Long assignmentId, String tenantId);
}