package com.school.school_management_api.controller;

import com.school.school_management_api.model.Guardian;
import com.school.school_management_api.model.ParentStudentLink;
import com.school.school_management_api.model.Student;
import com.school.school_management_api.model.User;
import com.school.school_management_api.repository.GuardianRepository;
import com.school.school_management_api.repository.ParentStudentLinkRepository;
import com.school.school_management_api.repository.StudentRepository;
import com.school.school_management_api.repository.UserRepository;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/students")
@CrossOrigin(origins = "http://localhost:5173")
public class StudentController {

    private final StudentRepository studentRepository;
    private final GuardianRepository guardianRepository;
    private final UserRepository userRepository;
    private final ParentStudentLinkRepository linkRepository;

    public StudentController(
            StudentRepository studentRepository,
            GuardianRepository guardianRepository,
            UserRepository userRepository,
            ParentStudentLinkRepository linkRepository) {
        this.studentRepository = studentRepository;
        this.guardianRepository = guardianRepository;
        this.userRepository = userRepository;
        this.linkRepository = linkRepository;
    }

    @GetMapping
    public ResponseEntity<List> getAllStudents(
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String teacherUsername) {
        try {
            String resolvedTenant = resolveTenant(tenantId, teacherUsername);
            List<Student> students;

            if (resolvedTenant != null && !resolvedTenant.isBlank()) {
                students = studentRepository.findAll().stream()
                        .filter(s -> matchesStudentTenant(s, resolvedTenant))
                        .collect(Collectors.toList());
            } else {
                students = studentRepository.findAll();
            }

            List<User> studentUsers = userRepository.findAll().stream()
                    .filter(u -> u != null && isStudentUser(u))
                    .collect(Collectors.toList());

            List payload = new ArrayList<>();
            for (Student s : students) {
                payload.add(toStudentPortalMap(s, studentUsers));
            }

            return ResponseEntity.ok(payload);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body(new ArrayList<>());
        }
    }

    private Map<String, Object> toStudentPortalMap(Student s, List<User> studentUsers) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", s.getId());
        map.put("firstName", s.getFirstName());
        map.put("lastName", s.getLastName());
        map.put("middleName", s.getMiddleName());
        map.put("suffix", s.getSuffix());
        map.put("nickname", s.getNickname());
        map.put("gradeLevel", s.getGradeLevel());
        map.put("email", s.getEmail());
        map.put("gender", s.getGender());
        map.put("teacherUsername", s.getTeacherUsername());
        map.put("tenantId", s.getTenantId());

        map.put("g1Name", s.getG1Name());
        map.put("g1Email", s.getG1Email());
        map.put("g1Relationship", s.getG1Relationship());
        map.put("g1MaritalStatus", s.getG1MaritalStatus());
        map.put("g1HomePhone", s.getG1HomePhone());
        map.put("g1MobilePhone", s.getG1MobilePhone());
        map.put("g1WorkPhone", s.getG1WorkPhone());
        map.put("g1Address1", s.getG1Address1());
        map.put("g1Address2", s.getG1Address2());
        map.put("g1City", s.getG1City());
        map.put("g1State", s.getG1State());
        map.put("g1Zip", s.getG1Zip());
        map.put("g1Country", s.getG1Country());

        Optional<User> matchedUser = findMatchingStudentUser(s, studentUsers);
        if (matchedUser.isPresent()) {
            User u = matchedUser.get();
            int visits = u.getVisitCount() != null ? u.getVisitCount() : 0;
            map.put("hasPortalAccount", true);
            map.put("portalActive", true);
            map.put("studentUserId", u.getId());
            map.put("portalUsername", u.getUsername());
            map.put("visitCount", visits);
            map.put("visits", visits);
            map.put("lastVisit", u.getLastVisit());
            map.put("lastPortalVisit", u.getLastVisit());
        } else {
            map.put("hasPortalAccount", false);
            map.put("portalActive", false);
            map.put("visitCount", 0);
            map.put("visits", 0);
            map.put("lastVisit", null);
        }
        return map;
    }

    private Optional<User> findMatchingStudentUser(Student s, List<User> studentUsers) {
        if (s == null || studentUsers == null || studentUsers.isEmpty()) {
            return Optional.empty();
        }

        String email = trimToNull(s.getEmail());
        if (email != null) {
            String lowerEmail = email.toLowerCase();
            int atIdx = lowerEmail.indexOf('@');
            String emailLocal = atIdx > 0 ? lowerEmail.substring(0, atIdx) : lowerEmail;

            Optional<User> byEmailOrLocal = studentUsers.stream()
                    .filter(u -> u.getUsername() != null)
                    .filter(u -> {
                        String uname = u.getUsername().trim().toLowerCase();
                        return uname.equals(lowerEmail) || uname.equals(emailLocal);
                    })
                    .findFirst();
            if (byEmailOrLocal.isPresent()) {
                return byEmailOrLocal;
            }
        }

        String first = trimToNull(s.getFirstName());
        String last = trimToNull(s.getLastName());
        if (first != null && last != null) {
            String f = first.toLowerCase().replaceAll("[^a-z0-9]", "");
            String l = last.toLowerCase().replaceAll("[^a-z0-9]", "");
            if (!f.isEmpty() && !l.isEmpty()) {
                String fDotL = f + "." + l;
                String lDotF = l + "." + f;
                String fInitDotL = f.charAt(0) + "." + l;
                String lInitDotF = l.charAt(0) + "." + f;

                return studentUsers.stream()
                        .filter(u -> u.getUsername() != null)
                        .filter(u -> {
                            String uname = u.getUsername().trim().toLowerCase();
                            return uname.equals(fDotL)
                                    || uname.equals(lDotF)
                                    || uname.equals(fInitDotL)
                                    || uname.equals(lInitDotF);
                        })
                        .findFirst();
            }
        }

        return Optional.empty();
    }

    @PostMapping
    public ResponseEntity<?> createStudent(
            @RequestBody Student student,
            @RequestParam(required = false) String tenantId,
            @RequestParam(required = false) String teacherUsername) {
        try {
            if (student.getFirstName() == null || student.getFirstName().trim().isEmpty()
                    || student.getLastName() == null || student.getLastName().trim().isEmpty()) {
                return ResponseEntity.badRequest().body("First and Last name are required.");
            }

            if (student.getEmail() == null || student.getEmail().trim().isEmpty()) {
                student.setEmail(student.getFirstName().trim().toLowerCase() + "."
                        + student.getLastName().trim().toLowerCase() + "@school.com");
            }

            String resolvedTeacher = firstNonBlank(student.getTeacherUsername(), teacherUsername,
                    currentPrincipalName(), "mrwoo");
            String resolvedTenant = firstNonBlank(student.getTenantId(), tenantId, resolvedTeacher);

            student.setTeacherUsername(resolvedTeacher);
            student.setTenantId(resolvedTenant);
            student.setId(null);

            Student saved = studentRepository.save(student);
            syncGuardianFromStudent(saved);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error saving student: " + e.getMessage());
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateStudent(@PathVariable Long id, @RequestBody Student studentDetails) {
        try {
            Optional<Student> optionalStudent = studentRepository.findById(id);
            if (!optionalStudent.isPresent()) {
                return ResponseEntity.notFound().build();
            }

            Student student = optionalStudent.get();
            student.setFirstName(studentDetails.getFirstName());
            student.setLastName(studentDetails.getLastName());
            student.setMiddleName(studentDetails.getMiddleName());
            student.setSuffix(studentDetails.getSuffix());
            student.setNickname(studentDetails.getNickname());
            student.setGradeLevel(studentDetails.getGradeLevel());
            student.setEmail(studentDetails.getEmail());
            student.setGender(studentDetails.getGender());

            student.setG1Name(studentDetails.getG1Name());
            student.setG1Email(studentDetails.getG1Email());
            student.setG1Relationship(studentDetails.getG1Relationship());
            student.setG1MaritalStatus(studentDetails.getG1MaritalStatus());
            student.setG1HomePhone(studentDetails.getG1HomePhone());
            student.setG1MobilePhone(studentDetails.getG1MobilePhone());
            student.setG1WorkPhone(studentDetails.getG1WorkPhone());
            student.setG1Address1(studentDetails.getG1Address1());
            student.setG1Address2(studentDetails.getG1Address2());
            student.setG1City(studentDetails.getG1City());
            student.setG1State(studentDetails.getG1State());
            student.setG1Zip(studentDetails.getG1Zip());
            student.setG1Country(studentDetails.getG1Country());

            if (studentDetails.getTeacherUsername() != null && !studentDetails.getTeacherUsername().isBlank()) {
                student.setTeacherUsername(studentDetails.getTeacherUsername());
            }
            if (studentDetails.getTenantId() != null && !studentDetails.getTenantId().isBlank()) {
                student.setTenantId(studentDetails.getTenantId());
            }

            Student updatedStudent = studentRepository.save(student);
            syncGuardianFromStudent(updatedStudent);
            return ResponseEntity.ok(updatedStudent);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.status(500).body("Error updating student: " + e.getMessage());
        }
    }

    private void syncGuardianFromStudent(Student s) {
        if (s == null) {
            return;
        }
        String cleanName = trimToNull(s.getG1Name());
        String cleanEmail = trimToNull(s.getG1Email());
        if (cleanName == null && cleanEmail == null) {
            return;
        }

        Guardian guardian = (cleanEmail != null)
                ? guardianRepository.findByEmailIgnoreCase(cleanEmail).orElseGet(Guardian::new)
                : guardianRepository.findFirstByNameIgnoreCase(cleanName).orElseGet(Guardian::new);

        if (cleanName != null) {
            guardian.setName(cleanName);
        }
        if (cleanEmail != null) {
            guardian.setEmail(cleanEmail);
        }
        if (s.getG1Relationship() != null) {
            guardian.setRelationship(trimToNull(s.getG1Relationship()));
        }
        if (s.getG1MaritalStatus() != null) {
            guardian.setMaritalStatus(trimToNull(s.getG1MaritalStatus()));
        }
        if (s.getG1HomePhone() != null) {
            guardian.setHomePhone(trimToNull(s.getG1HomePhone()));
        }
        if (s.getG1MobilePhone() != null) {
            guardian.setMobilePhone(trimToNull(s.getG1MobilePhone()));
        }
        if (s.getG1WorkPhone() != null) {
            guardian.setWorkPhone(trimToNull(s.getG1WorkPhone()));
        }
        if (s.getG1Address1() != null) {
            guardian.setStreetAddress1(trimToNull(s.getG1Address1()));
        }
        if (s.getG1Address2() != null) {
            guardian.setStreetAddress2(trimToNull(s.getG1Address2()));
        }
        if (s.getG1City() != null) {
            guardian.setCity(trimToNull(s.getG1City()));
        }
        if (s.getG1State() != null) {
            guardian.setState(trimToNull(s.getG1State()));
        }
        if (s.getG1Zip() != null) {
            guardian.setZipCode(trimToNull(s.getG1Zip()));
        }
        if (s.getG1Country() != null) {
            guardian.setCountry(trimToNull(s.getG1Country()));
        }

        guardianRepository.save(guardian);

        if (s.getId() != null) {
            Optional<User> matchingParentUser = findMatchingGuardianUser(cleanEmail, cleanName);
            if (matchingParentUser.isPresent() && matchingParentUser.get().getId() != null) {
                Long parentUserId = matchingParentUser.get().getId();
                String resolvedTenant = firstNonBlank(
                        s.getTenantId(),
                        s.getTeacherUsername(),
                        matchingParentUser.get().getTenantId(),
                        "default_school"
                );
                if (!linkRepository.existsByParentUserIdAndStudentIdAndTenantId(
                        parentUserId, s.getId(), resolvedTenant)) {
                    linkRepository.save(new ParentStudentLink(parentUserId, s.getId(), resolvedTenant));
                }
            }
        }
    }

    private Optional<User> findMatchingGuardianUser(String cleanEmail, String cleanName) {
        List<User> users = userRepository.findAll();
        if (users == null) {
            return Optional.empty();
        }

        if (cleanEmail != null) {
            Optional<User> byEmail = users.stream()
                    .filter(u -> u != null && isGuardianUser(u))
                    .filter(u -> u.getUsername() != null
                    && u.getUsername().trim().equalsIgnoreCase(cleanEmail))
                    .findFirst();
            if (byEmail.isPresent()) {
                return byEmail;
            }
        }

        if (cleanName != null) {
            String normalizedTarget = normalizeNameKey(cleanName);
            return users.stream()
                    .filter(u -> u != null && isGuardianUser(u))
                    .filter(u -> u.getUsername() != null
                    && normalizeNameKey(u.getUsername()).equals(normalizedTarget))
                    .findFirst();
        }

        return Optional.empty();
    }

    private boolean isGuardianUser(User u) {
        String role = u.getRole() != null ? u.getRole().trim().toUpperCase() : "";
        return "GUARDIAN".equals(role) || "PARENT".equals(role);
    }

    private boolean isStudentUser(User u) {
        String role = u.getRole() != null ? u.getRole().trim().toUpperCase() : "";
        return role.contains("STUDENT");
    }

    private String normalizeNameKey(String raw) {
        return raw.toLowerCase()
                .replace(".", "")
                .replace("_", " ")
                .replace("-", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private String trimToNull(String val) {
        if (val == null) {
            return null;
        }
        String t = val.trim();
        return t.isEmpty() ? null : t;
    }

    private boolean matchesStudentTenant(Student s, String tenant) {
        if (s == null || tenant == null) {
            return false;
        }
        String target = tenant.trim().toLowerCase();
        String sTenant = s.getTenantId() != null ? s.getTenantId().trim().toLowerCase() : "";
        String sOwner = s.getTeacherUsername() != null ? s.getTeacherUsername().trim().toLowerCase() : "";

        if (target.equals(sTenant) || target.equals(sOwner)) {
            return true;
        }
        if ("mrwoo".equals(target) || "default".equals(target)) {
            return (sTenant.isEmpty() && sOwner.isEmpty()) || "default".equals(sTenant) || "mrwoo".equals(sTenant);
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