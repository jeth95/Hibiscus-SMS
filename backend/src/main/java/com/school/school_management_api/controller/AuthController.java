package com.school.school_management_api.controller;

import com.school.school_management_api.model.Teacher;
import com.school.school_management_api.model.User;
import com.school.school_management_api.repository.TeacherRepository;
import com.school.school_management_api.repository.UserRepository;
import com.school.school_management_api.security.JwtUtil;
import com.school.school_management_api.security.SecurityService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.lang.reflect.Method;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final SecurityService securityService;
    private final JwtUtil jwtUtil;
    private final UserRepository userRepository;
    private final TeacherRepository teacherRepository;

    public AuthController(
            SecurityService securityService,
            JwtUtil jwtUtil,
            UserRepository userRepository,
            TeacherRepository teacherRepository) {
        this.securityService = securityService;
        this.jwtUtil = jwtUtil;
        this.userRepository = userRepository;
        this.teacherRepository = teacherRepository;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String rawUsername = credentials.get("username");
        String password = credentials.get("password");

        if (rawUsername == null || rawUsername.isBlank() || password == null || password.isBlank()) {
            return ResponseEntity.status(401).body("Invalid username or password.");
        }

        String normalizedUsername = rawUsername.trim();

        Optional<User> optionalUser = userRepository.findByUsername(normalizedUsername);
        if (optionalUser.isEmpty()) {
            return ResponseEntity.status(401).body("Invalid username or password.");
        }

        User user = optionalUser.get();

        if (!password.equals(user.getPassword())) {
            return ResponseEntity.status(401).body("Invalid username or password.");
        }

        int currentVisits = user.getVisitCount() != null ? user.getVisitCount() : 0;
        user.setVisitCount(currentVisits + 1);
        user.setLastVisit(LocalDateTime.now());
        userRepository.save(user);

        String tenantId = (user.getTenantId() != null && !user.getTenantId().isBlank())
                ? user.getTenantId().trim()
                : user.getUsername().trim();

        String role = (user.getRole() != null && !user.getRole().isBlank())
                ? user.getRole().trim()
                : "TEACHER";

        String token = jwtUtil.generateToken(user.getUsername(), tenantId, role);

        String displayName = firstNonBlank(
                invokeStringGetter(user, "getFullName"),
                invokeStringGetter(user, "getName"),
                invokeStringGetter(user, "getDisplayName")
        );

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("id", user.getId());
        response.put("userId", user.getId());
        response.put("username", user.getUsername());
        response.put("tenantId", tenantId);
        response.put("role", role);
        response.put("visitCount", user.getVisitCount());
        response.put("lastVisit", user.getLastVisit());
        if (displayName != null) {
            response.put("fullName", displayName);
            response.put("name", displayName);
        }

        if ("TEACHER".equalsIgnoreCase(role) || "ROLE_TEACHER".equalsIgnoreCase(role)) {
            Optional<Teacher> optionalTeacher = teacherRepository.findByUsername(user.getUsername());
            if (optionalTeacher.isPresent()) {
                Teacher teacher = optionalTeacher.get();
                boolean configured = teacher.getIsConfigured() != null && teacher.getIsConfigured() == 1;
                response.put("isConfigured", configured);
                response.put("gradebookName", teacher.getGradebookName());
                response.put("teacherName", teacher.getName());
            } else {
                response.put("isConfigured", false);
                response.put("gradebookName", null);
                response.put("teacherName", user.getUsername());
            }
        }

        return ResponseEntity.ok(response);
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