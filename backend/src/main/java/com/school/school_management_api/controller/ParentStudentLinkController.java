package com.school.school_management_api.controller;

import com.school.school_management_api.model.ParentStudentLink;
import com.school.school_management_api.model.User;
import com.school.school_management_api.repository.ParentStudentLinkRepository;
import com.school.school_management_api.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/parents")
@CrossOrigin(origins = "http://localhost:5173")
public class ParentStudentLinkController {

    private final ParentStudentLinkRepository linkRepository;
    private final UserRepository userRepository;

    public ParentStudentLinkController(
            ParentStudentLinkRepository linkRepository,
            UserRepository userRepository) {
        this.linkRepository = linkRepository;
        this.userRepository = userRepository;
    }

    public static class ParentLinkDto {
        private Long id;
        private Long studentId;
        private Long parentUserId;
        private String tenantId;
        private boolean hasAccount;
        private String parentUsername;
        private Integer visitCount;
        private LocalDateTime lastVisit;

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }

        public Long getStudentId() { return studentId; }
        public void setStudentId(Long studentId) { this.studentId = studentId; }

        public Long getParentUserId() { return parentUserId; }
        public void setParentUserId(Long parentUserId) { this.parentUserId = parentUserId; }

        public String getTenantId() { return tenantId; }
        public void setTenantId(String tenantId) { this.tenantId = tenantId; }

        public boolean isHasAccount() { return hasAccount; }
        public void setHasAccount(boolean hasAccount) { this.hasAccount = hasAccount; }

        public String getParentUsername() { return parentUsername; }
        public void setParentUsername(String parentUsername) { this.parentUsername = parentUsername; }

        public Integer getVisitCount() { return visitCount; }
        public void setVisitCount(Integer visitCount) { this.visitCount = visitCount; }

        public LocalDateTime getLastVisit() { return lastVisit; }
        public void setLastVisit(LocalDateTime lastVisit) { this.lastVisit = lastVisit; }
    }

    private String resolveTenantId(String requestedTenantId, HttpServletRequest request) {
        if (requestedTenantId != null && !requestedTenantId.isBlank()) {
            return requestedTenantId.trim();
        }
        Object attr = request.getAttribute("currentTenantId");
        if (attr != null && !String.valueOf(attr).isBlank()) {
            return String.valueOf(attr).trim();
        }
        String header = request.getHeader("X-Tenant-Id");
        if (header != null && !header.isBlank()) {
            return header.trim();
        }
        return "default_school";
    }

    private boolean isParentOrGuardianRole(String role) {
        if (role == null) {
            return false;
        }
        String upper = role.trim().toUpperCase();
        return upper.contains("PARENT") || upper.contains("GUARDIAN");
    }

    @PostMapping("/link")
    public ResponseEntity<?> linkParentToStudent(
            @RequestBody ParentStudentLink link,
            @RequestParam(required = false) String tenantId,
            HttpServletRequest request) {
        String resolvedTenant = resolveTenantId(
                link.getTenantId() != null ? link.getTenantId() : tenantId,
                request
        );
        link.setTenantId(resolvedTenant);
        ParentStudentLink saved = linkRepository.save(link);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/my-children")
    public ResponseEntity<?> getMyChildren(
            @RequestParam Long parentUserId,
            @RequestParam(required = false) String tenantId,
            HttpServletRequest request) {
        String resolvedTenant = resolveTenantId(tenantId, request);
        List<ParentStudentLink> links =
                linkRepository.findByTenantIdAndParentUserId(resolvedTenant, parentUserId);

        if ((links == null || links.isEmpty()) && !"default_school".equalsIgnoreCase(resolvedTenant)) {
            links = linkRepository.findByTenantIdAndParentUserId("default_school", parentUserId);
        }

        if (links == null || links.isEmpty()) {
            links = linkRepository.findByParentUserId(parentUserId);
        }

        return ResponseEntity.ok(links);
    }

    @GetMapping("/links")
    public ResponseEntity<List<ParentLinkDto>> getParentLinksForTenant(
            @RequestParam(required = false) String tenantId,
            HttpServletRequest request) {
        String resolvedTenant = resolveTenantId(tenantId, request).toLowerCase();

        Map<Long, User> parentUserById = new HashMap<>();
        List<User> allUsers = userRepository.findAll();
        if (allUsers != null) {
            for (int i = 0; i < allUsers.size(); i++) {
                User u = allUsers.get(i);
                if (u != null && u.getId() != null && isParentOrGuardianRole(u.getRole())) {
                    if (!parentUserById.containsKey(u.getId())) {
                        parentUserById.put(u.getId(), u);
                    }
                }
            }
        }

        List<ParentStudentLink> filteredLinks = new ArrayList<>();
        List<ParentStudentLink> allLinks = linkRepository.findAll();
        if (allLinks != null) {
            for (int i = 0; i < allLinks.size(); i++) {
                ParentStudentLink link = allLinks.get(i);
                if (link == null) {
                    continue;
                }
                String linkTenant = link.getTenantId() != null
                        ? link.getTenantId().trim().toLowerCase()
                        : "";
                if (linkTenant.isEmpty()
                        || linkTenant.equals(resolvedTenant)
                        || "default_school".equals(linkTenant)
                        || "mrwoo".equals(resolvedTenant)) {
                    filteredLinks.add(link);
                }
            }
        }

        List<ParentLinkDto> result = new ArrayList<>();
        for (int i = 0; i < filteredLinks.size(); i++) {
            ParentStudentLink link = filteredLinks.get(i);
            User parentUser = parentUserById.get(link.getParentUserId());
            ParentLinkDto dto = new ParentLinkDto();
            dto.setId(link.getId());
            dto.setStudentId(link.getStudentId());
            dto.setParentUserId(link.getParentUserId());
            dto.setTenantId(link.getTenantId());
            dto.setHasAccount(parentUser != null);
            dto.setParentUsername(parentUser != null ? parentUser.getUsername() : null);
            dto.setVisitCount(parentUser != null ? parentUser.getVisitCount() : 0);
            dto.setLastVisit(parentUser != null ? parentUser.getLastVisit() : null);
            result.add(dto);
        }

        return ResponseEntity.ok(result);
    }
}