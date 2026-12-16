package com.school.school_management_api.repository;

import com.school.school_management_api.model.Course;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {
    List<Course> findByTenantId(String tenantId);
}