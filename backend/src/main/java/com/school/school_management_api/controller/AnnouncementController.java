package com.school.school_management_api.controller;

import com.school.school_management_api.model.Announcement;
import com.school.school_management_api.repository.AnnouncementRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/billboard")
public class AnnouncementController {

    private final AnnouncementRepository announcementRepository;

    public AnnouncementController(AnnouncementRepository announcementRepository) {
        this.announcementRepository = announcementRepository;
    }

    @PostMapping("/post")
    public ResponseEntity<?> postAnnouncement(@RequestBody Announcement announcement, HttpServletRequest request) {
        String tenantId = (String) request.getAttribute("currentTenantId");
        if (tenantId == null) tenantId = "DEFAULT";

        announcement.setTenantId(tenantId);
        Announcement saved = announcementRepository.save(announcement);
        return ResponseEntity.ok(saved);
    }

    @GetMapping
    public ResponseEntity<?> getAnnouncements(
            @RequestParam(required = false) Long courseId,
            HttpServletRequest request) {

        String tenantId = (String) request.getAttribute("currentTenantId");
        if (tenantId == null) tenantId = "DEFAULT";

        List<Announcement> announcements;
        if (courseId != null) {
            announcements = announcementRepository.findByTenantIdAndCourseId(tenantId, courseId);
        } else {
            announcements = announcementRepository.findByTenantIdAndCourseIdIsNull(tenantId);
        }

        return ResponseEntity.ok(announcements);
    }
}