package com.school.school_management_api.controller;

import com.school.school_management_api.model.Guardian;
import com.school.school_management_api.model.ParentStudentLink;
import com.school.school_management_api.model.User;
import com.school.school_management_api.repository.GuardianRepository;
import com.school.school_management_api.repository.ParentStudentLinkRepository;
import com.school.school_management_api.repository.UserRepository;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/guardians")
@CrossOrigin(origins = "http://localhost:5173")
public class GuardianController {

    private final GuardianRepository guardianRepository;
    private final ParentStudentLinkRepository linkRepository;
    private final UserRepository userRepository;

    public GuardianController(
            GuardianRepository guardianRepository,
            ParentStudentLinkRepository linkRepository,
            UserRepository userRepository) {
        this.guardianRepository = guardianRepository;
        this.linkRepository = linkRepository;
        this.userRepository = userRepository;
    }

    public static class GuardianRequest {

        private String name;
        private String email;
        private String relationship;
        private String maritalStatus;
        private String homePhone;
        private String mobilePhone;
        private String workPhone;
        private String streetAddress1;
        private String streetAddress2;
        private String city;
        private String state;
        private String zipCode;
        private String country;

        private Long studentId;
        private Long parentUserId;
        private String tenantId;

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getRelationship() {
            return relationship;
        }

        public void setRelationship(String relationship) {
            this.relationship = relationship;
        }

        public String getMaritalStatus() {
            return maritalStatus;
        }

        public void setMaritalStatus(String maritalStatus) {
            this.maritalStatus = maritalStatus;
        }

        public String getHomePhone() {
            return homePhone;
        }

        public void setHomePhone(String homePhone) {
            this.homePhone = homePhone;
        }

        public String getMobilePhone() {
            return mobilePhone;
        }

        public void setMobilePhone(String mobilePhone) {
            this.mobilePhone = mobilePhone;
        }

        public String getWorkPhone() {
            return workPhone;
        }

        public void setWorkPhone(String workPhone) {
            this.workPhone = workPhone;
        }

        public String getStreetAddress1() {
            return streetAddress1;
        }

        public void setStreetAddress1(String streetAddress1) {
            this.streetAddress1 = streetAddress1;
        }

        public String getStreetAddress2() {
            return streetAddress2;
        }

        public void setStreetAddress2(String streetAddress2) {
            this.streetAddress2 = streetAddress2;
        }

        public String getCity() {
            return city;
        }

        public void setCity(String city) {
            this.city = city;
        }

        public String getState() {
            return state;
        }

        public void setState(String state) {
            this.state = state;
        }

        public String getZipCode() {
            return zipCode;
        }

        public void setZipCode(String zipCode) {
            this.zipCode = zipCode;
        }

        public String getCountry() {
            return country;
        }

        public void setCountry(String country) {
            this.country = country;
        }

        public Long getStudentId() {
            return studentId;
        }

        public void setStudentId(Long studentId) {
            this.studentId = studentId;
        }

        public Long getParentUserId() {
            return parentUserId;
        }

        public void setParentUserId(Long parentUserId) {
            this.parentUserId = parentUserId;
        }

        public String getTenantId() {
            return tenantId;
        }

        public void setTenantId(String tenantId) {
            this.tenantId = tenantId;
        }
    }

    @GetMapping
    public ResponseEntity<List<Guardian>> getAllGuardians() {
        return ResponseEntity.ok(guardianRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getGuardianById(@PathVariable Long id) {
        return guardianRepository.findById(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createGuardian(
            @RequestBody GuardianRequest req,
            @RequestParam(required = false) String tenantId,
            HttpServletRequest request) {
        if (req == null) {
            return ResponseEntity.badRequest().body("Guardian payload is required.");
        }

        String cleanName = trimToNull(req.getName());
        String cleanEmail = trimToNull(req.getEmail());
        if (cleanName == null && cleanEmail == null) {
            return ResponseEntity.badRequest().body("Guardian name or email is required.");
        }

        Guardian guardian = (cleanEmail != null)
                ? guardianRepository.findByEmailIgnoreCase(cleanEmail).orElseGet(Guardian::new)
                : new Guardian();

        applyFields(guardian, req, cleanName, cleanEmail);
        Guardian saved = guardianRepository.save(guardian);

        linkParentIfRequested(req, saved, tenantId, request);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateGuardian(
            @PathVariable Long id,
            @RequestBody GuardianRequest req,
            @RequestParam(required = false) String tenantId,
            HttpServletRequest request) {
        Optional<Guardian> existingOpt = guardianRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        if (req == null) {
            return ResponseEntity.badRequest().body("Guardian payload is required.");
        }

        Guardian guardian = existingOpt.get();
        String cleanName = req.getName() != null ? trimToNull(req.getName()) : guardian.getName();
        String cleanEmail = req.getEmail() != null ? trimToNull(req.getEmail()) : guardian.getEmail();

        applyFields(guardian, req, cleanName, cleanEmail);
        Guardian saved = guardianRepository.save(guardian);

        linkParentIfRequested(req, saved, tenantId, request);

        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteGuardian(@PathVariable Long id) {
        if (!guardianRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        guardianRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void applyFields(Guardian guardian, GuardianRequest req, String cleanName, String cleanEmail) {
        if (cleanName != null) {
            guardian.setName(cleanName);
        }
        if (cleanEmail != null) {
            guardian.setEmail(cleanEmail);
        }
        if (req.getRelationship() != null) {
            guardian.setRelationship(trimToNull(req.getRelationship()));
        }
        if (req.getMaritalStatus() != null) {
            guardian.setMaritalStatus(trimToNull(req.getMaritalStatus()));
        }
        if (req.getHomePhone() != null) {
            guardian.setHomePhone(trimToNull(req.getHomePhone()));
        }
        if (req.getMobilePhone() != null) {
            guardian.setMobilePhone(trimToNull(req.getMobilePhone()));
        }
        if (req.getWorkPhone() != null) {
            guardian.setWorkPhone(trimToNull(req.getWorkPhone()));
        }
        if (req.getStreetAddress1() != null) {
            guardian.setStreetAddress1(trimToNull(req.getStreetAddress1()));
        }
        if (req.getStreetAddress2() != null) {
            guardian.setStreetAddress2(trimToNull(req.getStreetAddress2()));
        }
        if (req.getCity() != null) {
            guardian.setCity(trimToNull(req.getCity()));
        }
        if (req.getState() != null) {
            guardian.setState(trimToNull(req.getState()));
        }
        if (req.getZipCode() != null) {
            guardian.setZipCode(trimToNull(req.getZipCode()));
        }
        if (req.getCountry() != null) {
            guardian.setCountry(trimToNull(req.getCountry()));
        }
    }

    private void linkParentIfRequested(
            GuardianRequest req,
            Guardian savedGuardian,
            String queryTenantId,
            HttpServletRequest request) {
        if (req.getStudentId() == null) {
            return;
        }

        String cleanEmail = trimToNull(savedGuardian != null ? savedGuardian.getEmail() : req.getEmail());
        String cleanName = trimToNull(savedGuardian != null ? savedGuardian.getName() : req.getName());
        if (cleanEmail == null && cleanName == null && req.getParentUserId() == null) {
            return;
        }

        Long resolvedParentUserId = req.getParentUserId();
        if (resolvedParentUserId == null) {
            resolvedParentUserId = findMatchingGuardianUserId(cleanEmail, cleanName).orElse(null);
        }

        String resolvedTenant = resolveTenantId(
                req.getTenantId() != null ? req.getTenantId() : queryTenantId,
                request
        );

        Long guardianId = savedGuardian != null ? savedGuardian.getId() : null;
        String normalizedEmail = cleanEmail != null ? cleanEmail.toLowerCase() : null;

        boolean alreadyLinked =
                (resolvedParentUserId != null && linkRepository.existsByParentUserIdAndStudentIdAndTenantId(
                        resolvedParentUserId, req.getStudentId(), resolvedTenant))
                || (normalizedEmail != null && linkRepository.existsByStudentIdAndGuardianEmailIgnoreCaseAndTenantId(
                        req.getStudentId(), normalizedEmail, resolvedTenant))
                || (guardianId != null && linkRepository.existsByStudentIdAndGuardianIdAndTenantId(
                        req.getStudentId(), guardianId, resolvedTenant));

        if (!alreadyLinked) {
            linkRepository.save(new ParentStudentLink(
                    resolvedParentUserId,
                    guardianId,
                    cleanEmail,
                    req.getStudentId(),
                    resolvedTenant
            ));
        }
    }

    private Optional<Long> findMatchingGuardianUserId(String cleanEmail, String cleanName) {
        List<User> users = userRepository.findAll();
        if (users == null) {
            return Optional.empty();
        }

        if (cleanEmail != null) {
            Optional<Long> byEmail = users.stream()
                    .filter(u -> u != null && isGuardianUser(u) && u.getId() != null)
                    .filter(u -> u.getUsername() != null
                    && u.getUsername().trim().equalsIgnoreCase(cleanEmail))
                    .map(u -> u.getId())
                    .findFirst();
            if (byEmail.isPresent()) {
                return byEmail;
            }
        }

        if (cleanName != null) {
            String target = cleanName.toLowerCase().replaceAll("[^a-z0-9]", "");
            return users.stream()
                    .filter(u -> u != null && isGuardianUser(u) && u.getId() != null && u.getUsername() != null)
                    .filter(u -> u.getUsername().toLowerCase().replaceAll("[^a-z0-9]", "").equals(target))
                    .map(User::getId)
                    .findFirst();
        }

        return Optional.empty();
    }

    private boolean isGuardianUser(User u) {
        String role = u.getRole() != null ? u.getRole().trim().toUpperCase() : "";
        return "GUARDIAN".equals(role) || "PARENT".equals(role);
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

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}