package com.school.school_management_api.controller;

import com.school.school_management_api.model.Assignment;
import com.school.school_management_api.model.Course;
import com.school.school_management_api.model.Student;
import com.school.school_management_api.model.Teacher;
import com.school.school_management_api.repository.AssignmentRepository;
import com.school.school_management_api.repository.CourseRepository;
import com.school.school_management_api.repository.StudentRepository;
import com.school.school_management_api.repository.TeacherRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.lang.reflect.Method;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/teacher")
@CrossOrigin(origins = "*")
public class TeacherDashboardController {

    private final CourseRepository courseRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final AssignmentRepository assignmentRepository;

    public TeacherDashboardController(
            CourseRepository courseRepository,
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            AssignmentRepository assignmentRepository) {
        this.courseRepository = courseRepository;
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.assignmentRepository = assignmentRepository;
    }

    @PostMapping("/setup")
    public ResponseEntity<?> setupGradebook(
            @RequestBody Map<String, Object> payload,
            @RequestHeader(value = "X-Tenant-Id", required = false) String headerTenantId) {

        String username = firstNonBlank(
                stringValue(payload.get("username")),
                stringValue(payload.get("teacherUsername")),
                stringValue(payload.get("tenantId")),
                headerTenantId
        );

        String tenantId = firstNonBlank(
                stringValue(payload.get("tenantId")),
                headerTenantId,
                username
        );

        String gradebookName = firstNonBlank(
                stringValue(payload.get("gradebookName")),
                stringValue(payload.get("gradebook_name"))
        );

        String primarySubject = firstNonBlank(
                stringValue(payload.get("primarySubject")),
                stringValue(payload.get("primary_subject")),
                stringValue(payload.get("subject"))
        );

        if (gradebookName == null || gradebookName.isBlank()) {
            return ResponseEntity.badRequest().body("Gradebook title is required.");
        }

        List<Teacher> allTeachers = teacherRepository.findAll();
        Teacher teacherEntity = resolveTeacher(allTeachers, username, tenantId);

        if (teacherEntity == null) {
            teacherEntity = new Teacher();
            if (username != null && !username.isBlank()) {
                teacherEntity.setUsername(username.trim());
            }
            String displayName = (username != null && !username.isBlank()) ? username.trim() : "Teacher";
            teacherEntity.setName(displayName);
            teacherEntity.setInitials(buildInitials(displayName));
        }

        teacherEntity.setGradebookName(gradebookName.trim());
        teacherEntity.setIsConfigured(1);
        invokeStringSetter(teacherEntity, "setTenantId", tenantId);
        if (primarySubject != null && !primarySubject.isBlank()) {
            invokeStringSetter(teacherEntity, "setPrimarySubject", primarySubject.trim());
            invokeStringSetter(teacherEntity, "setSubject", primarySubject.trim());
        }

        Teacher saved = teacherRepository.save(teacherEntity);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("id", saved.getId());
        response.put("username", saved.getUsername());
        response.put("tenantId", firstNonBlank(invokeStringGetter(saved, "getTenantId"), tenantId, saved.getUsername()));
        response.put("gradebookName", saved.getGradebookName());
        response.put("isConfigured", saved.getIsConfigured() != null && saved.getIsConfigured() == 1);
        response.put("teacherName", saved.getName());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/dashboard")
    public Map<String, Object> getDashboardData(
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String teacherUsername,
            @RequestHeader(value = "X-Tenant-Id", required = false) String headerTenantId) {

        String resolvedTenant = firstNonBlank(tenantId, headerTenantId, teacherUsername);
        String resolvedUsername = firstNonBlank(teacherUsername, tenantId, headerTenantId);

        List<Course> allCourses = courseRepository.findAll();
        List<Student> allStudents = studentRepository.findAll();
        List<Assignment> allAssignments = assignmentRepository.findAll();
        List<Teacher> allTeachers = teacherRepository.findAll();

        List<Course> filteredCourses = filterByTenant(allCourses, resolvedTenant, resolvedUsername);
        List<Student> filteredStudents = filterByTenant(allStudents, resolvedTenant, resolvedUsername);
        List<Assignment> filteredAssignments = filterByTenant(allAssignments, resolvedTenant, resolvedUsername);

        Teacher teacherEntity = resolveTeacher(allTeachers, resolvedUsername, resolvedTenant);

        Map<String, Object> response = new HashMap<>();

        String defaultDisplayName = (resolvedUsername != null && !resolvedUsername.isBlank())
                ? resolvedUsername
                : "Teacher";

        Map<String, Object> teacher = new HashMap<>();
        teacher.put("name", (teacherEntity != null && teacherEntity.getName() != null && !teacherEntity.getName().isBlank())
                ? teacherEntity.getName()
                : defaultDisplayName);
        teacher.put("email", (teacherEntity != null && teacherEntity.getEmail() != null)
                ? teacherEntity.getEmail()
                : "");
        teacher.put("initials", (teacherEntity != null && teacherEntity.getInitials() != null && !teacherEntity.getInitials().isBlank())
                ? teacherEntity.getInitials()
                : buildInitials(defaultDisplayName));
        teacher.put("gradebookName", (teacherEntity != null && teacherEntity.getGradebookName() != null && !teacherEntity.getGradebookName().isBlank())
                ? teacherEntity.getGradebookName()
                : defaultDisplayName + "'s Gradebook");
        teacher.put("isConfigured", teacherEntity != null && teacherEntity.getIsConfigured() != null && teacherEntity.getIsConfigured() == 1);
        teacher.put("tenantId", resolvedTenant);

        Map<String, Object> stats = new HashMap<>();
        stats.put("classes", filteredCourses.size());
        stats.put("assignments", filteredAssignments.size());
        stats.put("students", filteredStudents.size());
        teacher.put("stats", stats);
        response.put("teacher", teacher);

        List classesList = new ArrayList<>();
        for (Course course : filteredCourses) {
            Map<String, Object> classData = new HashMap<>();
            classData.put("id", course.getId());
            classData.put("className", course.getTitle());
            int studentCount = (course.getStudents() != null) ? course.getStudents().size() : 0;
            classData.put("students", studentCount);

            int alertCount = (course.getTitle() != null && course.getTitle().contains("Science 8")) ? 1 : 0;
            classData.put("alerts", alertCount);
            classesList.add(classData);
        }
        response.put("classes", classesList);

        List attendanceList = new ArrayList<>();
        attendanceList.add(createRow("Absent", 0, 0, 0));
        attendanceList.add(createRow("Tardy", 0, 0, 0));
        attendanceList.add(createRow("Nurse", 0, 0, 0));
        attendanceList.add(createRow("Excused", 0, 0, 0));
        response.put("attendance", attendanceList);

        List behaviorList = new ArrayList<>();
        behaviorList.add(createRow("Major Incident", 0, 0, 0));
        behaviorList.add(createRow("Minor Incident", 0, 0, 0));
        response.put("behavior", behaviorList);

        List newsFeed = new ArrayList<>();
        Map<String, Object> news = new HashMap<>();
        news.put("id", 1);
        news.put("authorBadge", "HB");
        news.put("title", "Reports Email and Export as PDFs Now");
        news.put("date", "October 31, 2026");
        news.put("content", "You can now easily email student grade reports directly or export batches as fully formatted PDFs.");
        newsFeed.add(news);
        response.put("newsFeed", newsFeed);

        List events = new ArrayList<>();
        events.add(createEvent("Trimester 1 Ends", "November 13, 2026 • All Day Event"));
        events.add(createEvent("Trimester 2 Begins", "November 16, 2026 • All Day Event"));
        events.add(createEvent("Trimester 2 Ends", "January 22, 2027 • All Day Event"));
        events.add(createEvent("Trimester 3 Begins", "January 25, 2027 • All Day Event"));
        events.add(createEvent("Trimester 3 Ends", "April 02, 2027 • All Day Event"));
        response.put("upcomingEvents", events);

        return response;
    }

    private Teacher resolveTeacher(List<Teacher> teachers, String username, String tenantId) {
        if (teachers == null || teachers.isEmpty()) {
            return null;
        }
        if (username != null && !username.isBlank()) {
            for (Teacher t : teachers) {
                if (t.getUsername() != null && username.equalsIgnoreCase(t.getUsername().trim())) {
                    return t;
                }
            }
        }
        if (tenantId != null && !tenantId.isBlank()) {
            for (Teacher t : teachers) {
                String tTenant = invokeStringGetter(t, "getTenantId");
                if (tTenant != null && tenantId.equalsIgnoreCase(tTenant.trim())) {
                    return t;
                }
            }
        }
        return (username == null && tenantId == null) ? teachers.get(0) : null;
    }

    private <T> List<T> filterByTenant(List<T> items, String tenantId, String teacherUsername) {
        if (items == null) {
            return Collections.emptyList();
        }
        Set<String> targets = new HashSet<>();
        if (tenantId != null && !tenantId.isBlank()) {
            targets.add(tenantId.trim().toLowerCase());
        }
        if (teacherUsername != null && !teacherUsername.isBlank()) {
            targets.add(teacherUsername.trim().toLowerCase());
        }
        if (targets.isEmpty()) {
            return items;
        }

        boolean includeLegacyDefault = targets.contains("mrwoo") || targets.contains("default");

        return items.stream().filter(item -> {
            String itemTenant = invokeStringGetter(item, "getTenantId");
            String itemOwner = firstNonBlank(
                    invokeStringGetter(item, "getTeacherUsername"),
                    invokeStringGetter(item, "getUsername"),
                    invokeStringGetter(item, "getOwnerUsername"),
                    invokeStringGetter(item, "getCreatedBy")
            );

            String normTenant = itemTenant != null ? itemTenant.trim().toLowerCase() : "";
            String normOwner = itemOwner != null ? itemOwner.trim().toLowerCase() : "";

            if (!normTenant.isEmpty() && targets.contains(normTenant)) {
                return true;
            }
            if (!normOwner.isEmpty() && targets.contains(normOwner)) {
                return true;
            }
            if (includeLegacyDefault && normTenant.isEmpty() && normOwner.isEmpty()) {
                return true;
            }
            if (includeLegacyDefault && ("default".equals(normTenant) || "mrwoo".equals(normTenant))) {
                return true;
            }
            return false;
        }).collect(Collectors.toList());
    }

    private String invokeStringGetter(Object obj, String methodName) {
        if (obj == null) {
            return null;
        }
        try {
            Method method = obj.getClass().getMethod(methodName);
            Object val = method.invoke(obj);
            return val != null ? val.toString() : null;
        } catch (Exception ignored) {
            return null;
        }
    }

    private void invokeStringSetter(Object obj, String methodName, String value) {
        if (obj == null || value == null) {
            return;
        }
        try {
            Method method = obj.getClass().getMethod(methodName, String.class);
            method.invoke(obj, value);
        } catch (Exception ignored) {
            // optional setter not present on model
        }
    }

    private String stringValue(Object val) {
        return val != null ? val.toString() : null;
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

    private String buildInitials(String name) {
        if (name == null || name.isBlank()) {
            return "HB";
        }
        String[] parts = name.trim().split("\\s+");
        if (parts.length == 1) {
            return parts[0].substring(0, Math.min(2, parts[0].length())).toUpperCase();
        }
        return ("" + parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
    }

    private Map<String, Object> createRow(String label, int t, int y, int w) {
        Map<String, Object> row = new HashMap<>();
        row.put("label", label);
        row.put("t", t);
        row.put("y", y);
        row.put("w", w);
        return row;
    }

    private Map<String, Object> createEvent(String title, String date) {
        Map<String, Object> ev = new HashMap<>();
        ev.put("title", title);
        ev.put("date", date);
        return ev;
    }
}