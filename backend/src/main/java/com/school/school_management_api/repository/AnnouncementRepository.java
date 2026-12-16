package com.school.school_management_api.repository;

import com.school.school_management_api.model.Announcement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AnnouncementRepository extends JpaRepository<Announcement, Long> {
    List<Announcement> findByTenantIdAndCourseIdIsNull(String tenantId);
    List<Announcement> findByTenantIdAndCourseId(String tenantId, Long courseId);
}