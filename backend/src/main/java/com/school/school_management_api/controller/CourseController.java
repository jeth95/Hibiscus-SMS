package com.school.school_management_api.controller;

import com.school.school_management_api.model.Course;
import com.school.school_management_api.model.Student;
import com.school.school_management_api.repository.CourseRepository;
import com.school.school_management_api.repository.StudentRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/courses")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:3000", "http://localhost:8080"}, allowCredentials = "true")
public class CourseController {

    private static final Logger log = LoggerFactory.getLogger(CourseController.class);

    private final CourseRepository courseRepository;
    private final StudentRepository studentRepository;

    public CourseController(CourseRepository courseRepository, StudentRepository studentRepository) {
        this.courseRepository = courseRepository;
        this.studentRepository = studentRepository;
    }

    @GetMapping
    public List<Course> getAllCourses(
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String teacherUsername) {
        String resolvedTenant = resolveTenant(tenantId, teacherUsername);
        if (resolvedTenant != null && !resolvedTenant.isBlank()) {
            return courseRepository.findAll().stream()
                    .filter(c -> matchesCourseTenant(c, resolvedTenant))
                    .collect(Collectors.toList());
        }
        return courseRepository.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Course createCourse(
            @RequestBody Course course,
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String teacherUsername) {
        if (course.getTitle() == null || course.getTitle().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Course title is required");
        }
        course.setTitle(course.getTitle().trim());

        if (course.getCredits() == null) {
            course.setCredits(1);
        }

        String resolvedTenant = firstNonBlank(
                course.getTenantId(),
                tenantId,
                teacherUsername,
                currentPrincipalName(),
                "mrwoo"
        );
        course.setTenantId(resolvedTenant);

        log.info("Creating course -> title={}, courseCode={}, credits={}, tenantId={}",
                course.getTitle(), course.getCourseCode(), course.getCredits(), course.getTenantId());

        return courseRepository.save(course);
    }

    @PutMapping("/{courseId}/students/{studentId}")
    public Course enrollStudentToCourse(
            @PathVariable Long courseId,
            @PathVariable Long studentId
    ) {
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found with id: " + courseId));

        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found with id: " + studentId));

        course.getStudents().add(student);
        return courseRepository.save(course);
    }

    @PutMapping("/{id}")
    public Course updateCourse(@PathVariable Long id, @RequestBody Course courseDetails) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found with id: " + id));

        if (courseDetails.getTitle() != null && !courseDetails.getTitle().isBlank()) {
            course.setTitle(courseDetails.getTitle().trim());
        }
        course.setCourseCode(courseDetails.getCourseCode());
        course.setDescription(courseDetails.getDescription());
        if (courseDetails.getCredits() != null) {
            course.setCredits(courseDetails.getCredits());
        }
        if (courseDetails.getTenantId() != null && !courseDetails.getTenantId().isBlank()) {
            course.setTenantId(courseDetails.getTenantId().trim());
        }

        return courseRepository.save(course);
    }

    @DeleteMapping("/{id}")
    public String deleteCourse(@PathVariable Long id) {
        Course course = courseRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Course not found with id: " + id));

        courseRepository.delete(course);
        return "Course with ID " + id + " has been deleted successfully.";
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<?> handleDataIntegrity(DataIntegrityViolationException ex) {
        Throwable root = getRootCause(ex);
        String detail = (root != null && root.getMessage() != null) ? root.getMessage() : ex.toString();
        log.warn("Database constraint violation in CourseController: {}", detail);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", HttpStatus.CONFLICT.value());
        body.put("error", "Conflict");
        body.put("message", "A class with that value already exists or violates a database constraint: " + detail);
        return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> handleResponseStatus(ResponseStatusException ex) {
        HttpStatus status = HttpStatus.valueOf(ex.getStatusCode().value());
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("message", ex.getReason() != null ? ex.getReason() : status.getReasonPhrase());
        return ResponseEntity.status(status).body(body);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleAnyException(Exception ex) {
        Throwable root = getRootCause(ex);
        String detail = (root != null && root.getMessage() != null) ? root.getMessage() : ex.toString();
        log.error("Unhandled error in CourseController: {}", detail, ex);

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", HttpStatus.INTERNAL_SERVER_ERROR.value());
        body.put("error", "Internal Server Error");
        body.put("message", detail);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(body);
    }

    private Throwable getRootCause(Throwable throwable) {
        Throwable current = throwable;
        while (current != null && current.getCause() != null && current.getCause() != current) {
            current = current.getCause();
        }
        return current;
    }

    private boolean matchesCourseTenant(Course c, String tenant) {
        if (c == null || tenant == null) return false;
        String target = tenant.trim().toLowerCase();
        String cTenant = c.getTenantId() != null ? c.getTenantId().trim().toLowerCase() : "";

        if (target.equals(cTenant)) {
            return true;
        }
        if ("mrwoo".equals(target) || "default".equals(target)) {
            return cTenant.isEmpty() || "default".equals(cTenant) || "mrwoo".equals(cTenant);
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