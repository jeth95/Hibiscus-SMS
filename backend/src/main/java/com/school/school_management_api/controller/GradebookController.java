package com.school.school_management_api.controller;

import com.school.school_management_api.service.GradebookService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/gradebook")
@CrossOrigin(origins = "*")
public class GradebookController {

    private final GradebookService gradebookService;

    public GradebookController(GradebookService gradebookService) {
        this.gradebookService = gradebookService;
    }

    @GetMapping("/report-card/{studentId}")
    public ResponseEntity<?> getReportCard(
            @PathVariable Long studentId,
            @RequestParam(required = false) String tenantId,
            @RequestHeader(value = "X-Tenant-Id", required = false) String headerTenantId,
            HttpServletRequest request) {

        String attrTenantId = (String) request.getAttribute("currentTenantId");
        String resolvedTenant = firstNonBlank(attrTenantId, headerTenantId, tenantId, "DEFAULT");

        String userRole = (String) request.getAttribute("currentUserRole");
        if (userRole == null || userRole.isBlank()) {
            userRole = "ROLE_ADMIN";
        }

        Long currentUserId = (Long) request.getAttribute("currentUserId");
        if (currentUserId == null) {
            currentUserId = 1L;
        }

        try {
            Map<String, Object> reportCard = gradebookService.generateReportCard(
                    studentId,
                    resolvedTenant,
                    userRole,
                    currentUserId
            );
            return ResponseEntity.ok(reportCard);
        } catch (RuntimeException ex) {
            String msg = ex.getMessage() != null ? ex.getMessage() : "Unable to generate report card.";
            if (msg.toLowerCase().contains("access denied")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body(msg);
            }
            if (msg.toLowerCase().contains("not found")) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(msg);
            }
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(msg);
        }
    }

    private String firstNonBlank(String... values) {
        if (values == null) {
            return null;
        }
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v.trim();
            }
        }
        return null;
    }
}