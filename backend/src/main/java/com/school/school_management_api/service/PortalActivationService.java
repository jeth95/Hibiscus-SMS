package com.school.school_management_api.service;

import com.school.school_management_api.dto.PortalActivationDtos.CompleteActivationRequest;
import com.school.school_management_api.dto.PortalActivationDtos.CompleteActivationResponse;
import com.school.school_management_api.dto.PortalActivationDtos.ValidateActivationRequest;
import com.school.school_management_api.dto.PortalActivationDtos.ValidateActivationResponse;
import com.school.school_management_api.model.ParentStudentLink;
import com.school.school_management_api.model.PortalInvitation;
import com.school.school_management_api.model.Student;
import com.school.school_management_api.model.User;
import com.school.school_management_api.repository.ParentStudentLinkRepository;
import com.school.school_management_api.repository.PortalInvitationRepository;
import com.school.school_management_api.repository.StudentRepository;
import com.school.school_management_api.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Service
public class PortalActivationService {

    private final PortalInvitationRepository invitationRepository;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final ParentStudentLinkRepository linkRepository;

    public PortalActivationService(
            PortalInvitationRepository invitationRepository,
            UserRepository userRepository,
            StudentRepository studentRepository,
            ParentStudentLinkRepository linkRepository) {
        this.invitationRepository = invitationRepository;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.linkRepository = linkRepository;
    }

    public ValidateActivationResponse validateActivationKey(ValidateActivationRequest req) {
        String rawKey = req != null ? req.activationKey() : null;
        if (rawKey == null || rawKey.isBlank()) {
            return new ValidateActivationResponse(
                    false, "", "", "", "", "", "", "", "Activation key is required."
            );
        }

        String cleanKey = rawKey.trim().toUpperCase();
        Optional<PortalInvitation> found = invitationRepository.findByActivationKeyIgnoreCase(cleanKey);
        if (found.isEmpty()) {
            return new ValidateActivationResponse(
                    false, cleanKey, "", "", "", "", "", "", "Invalid activation key."
            );
        }

        PortalInvitation inv = found.get();
        if (inv.isUsed()) {
            return new ValidateActivationResponse(
                    false, cleanKey, inv.getPortalType(), "", "", "", "", "", "This activation key has already been used."
            );
        }

        if (req.portalType() != null && !req.portalType().isBlank()
                && !inv.getPortalType().equalsIgnoreCase(req.portalType().trim())) {
            return new ValidateActivationResponse(
                    false, cleanKey, inv.getPortalType(), "", "", "", "", "", "Activation key does not match this portal type."
            );
        }

        return new ValidateActivationResponse(
                true,
                cleanKey,
                inv.getPortalType(),
                inv.getRecipientName() != null ? inv.getRecipientName() : "",
                inv.getStudentName() != null ? inv.getStudentName() : "",
                inv.getRecipientEmail() != null ? inv.getRecipientEmail() : "",
                inv.getTenantId() != null ? inv.getTenantId() : "default_school",
                inv.getTeacherUsername() != null ? inv.getTeacherUsername() : "",
                "Activation key accepted."
        );
    }

    @Transactional
    public CompleteActivationResponse completeActivation(CompleteActivationRequest req) {
        if (req == null || req.username() == null || req.username().isBlank()) {
            return new CompleteActivationResponse(
                    false, "", "", "", "Username is required."
            );
        }
        if (req.password() == null || req.password().isBlank()) {
            return new CompleteActivationResponse(
                    false, req.username().trim(), "", "", "Password is required."
            );
        }

        PortalInvitation invite = null;
        if (req.activationKey() != null && !req.activationKey().isBlank()) {
            invite = invitationRepository
                    .findByActivationKeyIgnoreCase(req.activationKey().trim().toUpperCase())
                    .orElse(null);
        }

        String effectivePortalType = firstNonBlank(
                req.portalType(),
                invite != null ? invite.getPortalType() : null,
                "STUDENT"
        ).toUpperCase();

        String role = "PARENT".equalsIgnoreCase(effectivePortalType) ? "GUARDIAN" : "STUDENT";
        String effectiveTenant = firstNonBlank(
                invite != null ? invite.getTenantId() : null,
                invite != null ? invite.getTeacherUsername() : null,
                "default_school"
        );

        String cleanUsername = req.username().trim();
        User user = findExistingUserByUsername(cleanUsername).orElseGet(User::new);

        user.setUsername(cleanUsername);
        user.setPassword(req.password());
        user.setRole(role);

        if (user.getTenantId() == null || user.getTenantId().isBlank()) {
            user.setTenantId(effectiveTenant);
        }

        User savedUser = userRepository.save(user);

        if ("PARENT".equalsIgnoreCase(effectivePortalType)) {
            Set<Long> resolvedStudentIds = resolveStudentIdsForParent(invite);
            for (Long sid : resolvedStudentIds) {
                linkUserToStudent(savedUser.getId(), sid, effectiveTenant);
            }
        }

        if (invite != null) {
            invite.setUsed(true);
            invitationRepository.save(invite);
        }

        return new CompleteActivationResponse(
                true,
                savedUser.getUsername(),
                savedUser.getRole(),
                effectivePortalType,
                "Account activated successfully."
        );
    }

    private Set<Long> resolveStudentIdsForParent(PortalInvitation invite) {
        Set<Long> ids = new LinkedHashSet<>();
        if (invite != null && invite.getStudentId() != null) {
            ids.add(invite.getStudentId());
        }

        List<Student> students = studentRepository.findAll();
        if (students == null) {
            return ids;
        }

        String studentName = invite != null ? invite.getStudentName() : null;
        String normalizedTarget = (studentName != null && !studentName.isBlank())
                ? studentName.trim().toLowerCase()
                : null;

        for (Student s : students) {
            if (s == null || s.getId() == null) {
                continue;
            }
            if (normalizedTarget != null) {
                String lastFirst = ((s.getLastName() != null ? s.getLastName() : "") + ", "
                        + (s.getFirstName() != null ? s.getFirstName() : "")).trim().toLowerCase();
                String firstLast = ((s.getFirstName() != null ? s.getFirstName() : "") + " "
                        + (s.getLastName() != null ? s.getLastName() : "")).trim().toLowerCase();
                if (normalizedTarget.equals(lastFirst) || normalizedTarget.equals(firstLast)) {
                    ids.add(s.getId());
                }
            }
        }

        return ids;
    }

    @Transactional
    public void linkUserToStudent(Long parentUserId, Long studentId, String tenantId) {
        if (parentUserId == null || studentId == null) {
            return;
        }

        List<ParentStudentLink> allLinks = linkRepository.findAll();
        if (allLinks != null) {
            for (ParentStudentLink link : allLinks) {
                if (link != null && studentId.equals(link.getStudentId())) {
                    if (link.getParentUserId() == null || parentUserId.equals(link.getParentUserId())) {
                        link.setParentUserId(parentUserId);
                        linkRepository.save(link);
                        return;
                    }
                }
            }
        }

        String cleanTenant = firstNonBlank(tenantId, "default_school");
        if (!linkRepository.existsByParentUserIdAndStudentIdAndTenantId(parentUserId, studentId, cleanTenant)) {
            linkRepository.save(new ParentStudentLink(parentUserId, studentId, cleanTenant));
        }
    }

    private Optional<User> findExistingUserByUsername(String username) {
        List<User> users = userRepository.findAll();
        if (users == null) {
            return Optional.empty();
        }
        return users.stream()
                .filter(u -> u != null && u.getUsername() != null
                && u.getUsername().equalsIgnoreCase(username))
                .findFirst();
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v.trim();
            }
        }
        return null;
    }
}