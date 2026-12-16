package com.school.school_management_api.controller;

import com.school.school_management_api.model.Assignment;
import com.school.school_management_api.model.Course;
import com.school.school_management_api.repository.AssignmentRepository;
import com.school.school_management_api.repository.CourseRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/assignments")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:3000"})
public class AssignmentController {

    private final AssignmentRepository assignmentRepository;
    private final CourseRepository courseRepository;

    public AssignmentController(AssignmentRepository assignmentRepository, CourseRepository courseRepository) {
        this.assignmentRepository = assignmentRepository;
        this.courseRepository = courseRepository;
    }

    @GetMapping
    public List<Assignment> getAllAssignments(
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String teacherUsername) {
        String resolvedTenant = resolveTenant(tenantId, teacherUsername);
        List<Assignment> assignments;

        if (resolvedTenant != null && !resolvedTenant.isBlank()) {
            assignments = assignmentRepository.findAll().stream()
                    .filter(a -> matchesTenant(a, resolvedTenant))
                    .collect(Collectors.toList());
        } else {
            assignments = assignmentRepository.findAll();
        }

        for (Assignment a : assignments) {
            if (a.getCourse() != null) {
                a.getCourse().getTitle();
            }
        }
        return assignments;
    }

    @PostMapping
    public Assignment createAssignment(
            @RequestBody Assignment assignment,
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String teacherUsername) {
        String resolvedTenant = firstNonBlank(
                assignment.getTenantId(),
                tenantId,
                teacherUsername,
                currentPrincipalName(),
                "mrwoo"
        );

        if (resolvedTenant != null) {
            assignment.setTenantId(resolvedTenant);
        }
        if (assignment.getCounts() == null) {
            assignment.setCounts(true);
        }
        if (assignment.getShareOnPortals() == null) {
            assignment.setShareOnPortals(true);
        }
        if (assignment.getCourse() != null && assignment.getCourse().getId() != null) {
            Course dbCourse = courseRepository.findById(assignment.getCourse().getId()).orElse(null);
            if (dbCourse != null) {
                assignment.setCourse(dbCourse);
            }
        }

        return assignmentRepository.save(assignment);
    }

    @PutMapping("/{id}")
    public Assignment updateAssignment(@PathVariable Long id, @RequestBody Assignment details) {
        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Assignment not found with id: " + id));

        if (details.getTitle() != null) {
            assignment.setTitle(details.getTitle());
        }
        if (details.getDescription() != null) {
            assignment.setDescription(details.getDescription());
        }
        if (details.getCategory() != null) {
            assignment.setCategory(details.getCategory());
        }
        if (details.getType() != null) {
            assignment.setType(details.getType());
        }
        if (details.getMaxScore() > 0) {
            assignment.setMaxScore(details.getMaxScore());
        }
        if (details.getDateAssigned() != null) {
            assignment.setDateAssigned(details.getDateAssigned());
        }
        if (details.getDueDate() != null) {
            assignment.setDueDate(details.getDueDate());
        }
        if (details.getGradingPeriod() != null) {
            assignment.setGradingPeriod(details.getGradingPeriod());
        }
        if (details.getGradeScale() != null) {
            assignment.setGradeScale(details.getGradeScale());
        }
        if (details.getCounts() != null) {
            assignment.setCounts(details.getCounts());
        }
        if (details.getShareOnPortals() != null) {
            assignment.setShareOnPortals(details.getShareOnPortals());
        }
        if (details.getScores() != null) {
            assignment.setScores(details.getScores());
        }
        if (details.getScoreDetails() != null) {
            assignment.setScoreDetails(details.getScoreDetails());
        }
        if (details.getCourse() != null && details.getCourse().getId() != null) {
            Course dbCourse = courseRepository.findById(details.getCourse().getId()).orElse(null);
            if (dbCourse != null) {
                assignment.setCourse(dbCourse);
            }
        }
        if (details.getTenantId() != null && !details.getTenantId().isBlank()) {
            assignment.setTenantId(details.getTenantId().trim());
        }

        return assignmentRepository.save(assignment);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteAssignment(@PathVariable Long id) {
        if (!assignmentRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        assignmentRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private boolean matchesTenant(Assignment a, String tenant) {
        if (a == null || tenant == null) return false;
        String target = tenant.trim().toLowerCase();
        String aTenant = a.getTenantId() != null ? a.getTenantId().trim().toLowerCase() : "";
        String cTenant = (a.getCourse() != null && a.getCourse().getTenantId() != null)
                ? a.getCourse().getTenantId().trim().toLowerCase()
                : "";

        if (target.equals(aTenant) || (!cTenant.isEmpty() && target.equals(cTenant))) {
            return true;
        }
        if ("mrwoo".equals(target) || "default".equals(target)) {
            boolean unassignedAssignment = aTenant.isEmpty() || "default".equals(aTenant) || "mrwoo".equals(aTenant);
            boolean unassignedCourse = cTenant.isEmpty() || "default".equals(cTenant) || "mrwoo".equals(cTenant);
            return unassignedAssignment && unassignedCourse;
        }
        return false;
    }

    private String resolveTenant(String tenantId, String teacherUsername) {
        return firstNonBlank(tenantId, teacherUsername, currentPrincipalName());
    }

    private String currentPrincipalName() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getName())) {
            return auth.getName();
        }
        return null;
    }

    private String firstNonBlank(String... values) {
        if (values == null) return null;
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v.trim();
            }
        }
        return null;
    }
}