package com.school.school_management_api.controller;



import com.school.school_management_api.model.PortalInvitation;
import com.school.school_management_api.repository.PortalInvitationRepository;
import com.school.school_management_api.service.PortalInvitationMailService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/communications/invitations")
@CrossOrigin(origins = "http://localhost:5173")
public class PortalInvitationController {

    private final PortalInvitationMailService mailService;
    private final PortalInvitationRepository invitationRepository;

    public PortalInvitationController(
            PortalInvitationMailService mailService,
            PortalInvitationRepository invitationRepository) {
        this.mailService = mailService;
        this.invitationRepository = invitationRepository;
    }

    public static class RecipientPayload {
        private String recipientName;
        private Long studentId;
        private String studentName;
        private String email;
        private String activationKey;
        private String tenantId;

        public String getRecipientName() { return recipientName; }
        public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

        public Long getStudentId() { return studentId; }
        public void setStudentId(Long studentId) { this.studentId = studentId; }

        public String getStudentName() { return studentName; }
        public void setStudentName(String studentName) { this.studentName = studentName; }

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }

        public String getActivationKey() { return activationKey; }
        public void setActivationKey(String activationKey) { this.activationKey = activationKey; }

        public String getTenantId() { return tenantId; }
        public void setTenantId(String tenantId) { this.tenantId = tenantId; }
    }

    public static class SendInvitationRequest {
        private String portalType;
        private String tenantId;
        private String teacherUsername;
        private String senderName;
        private String subject;
        private String message;
        private List<RecipientPayload> recipients;

        public String getPortalType() { return portalType; }
        public void setPortalType(String portalType) { this.portalType = portalType; }

        public String getTenantId() { return tenantId; }
        public void setTenantId(String tenantId) { this.tenantId = tenantId; }

        public String getTeacherUsername() { return teacherUsername; }
        public void setTeacherUsername(String teacherUsername) { this.teacherUsername = teacherUsername; }

        public String getSenderName() { return senderName; }
        public void setSenderName(String senderName) { this.senderName = senderName; }

        public String getSubject() { return subject; }
        public void setSubject(String subject) { this.subject = subject; }

        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }

        public List<RecipientPayload> getRecipients() { return recipients; }
        public void setRecipients(List<RecipientPayload> recipients) { this.recipients = recipients; }
    }

    public static class SendInvitationResponse {
        private int sentCount;
        private int skippedCount;

        public SendInvitationResponse(int sentCount, int skippedCount) {
            this.sentCount = sentCount;
            this.skippedCount = skippedCount;
        }

        public int getSentCount() { return sentCount; }
        public void setSentCount(int sentCount) { this.sentCount = sentCount; }

        public int getSkippedCount() { return skippedCount; }
        public void setSkippedCount(int skippedCount) { this.skippedCount = skippedCount; }
    }

    private String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v.trim();
            }
        }
        return null;
    }

    @PostMapping("/email")
    public ResponseEntity<SendInvitationResponse> sendEmailInvitations(
            @RequestBody SendInvitationRequest req) {
        int sentCount = 0;
        int skippedCount = 0;

        String defaultTenant = firstNonBlank(
                req != null ? req.getTenantId() : null,
                req != null ? req.getTeacherUsername() : null,
                "default_school"
        );
        String defaultPortalType = firstNonBlank(
                req != null ? req.getPortalType() : null,
                "STUDENT"
        ).toUpperCase();

        if (req != null && req.getRecipients() != null) {
            for (RecipientPayload r : req.getRecipients()) {
                if (r == null || r.getEmail() == null || r.getEmail().isBlank()
                        || r.getActivationKey() == null || r.getActivationKey().isBlank()) {
                    skippedCount++;
                    continue;
                }

                String cleanKey = r.getActivationKey().trim().toUpperCase();
                PortalInvitation inv = invitationRepository
                        .findByActivationKeyIgnoreCase(cleanKey)
                        .orElseGet(PortalInvitation::new);

                inv.setActivationKey(cleanKey);
                inv.setPortalType(defaultPortalType);
                inv.setStudentId(r.getStudentId());
                inv.setRecipientName(r.getRecipientName());
                inv.setStudentName(r.getStudentName());
                inv.setRecipientEmail(r.getEmail().trim());
                inv.setTenantId(firstNonBlank(r.getTenantId(), defaultTenant));
                inv.setTeacherUsername(firstNonBlank(req.getTeacherUsername(), req.getSenderName()));
                inv.setUsed(false);
                invitationRepository.save(inv);

                mailService.sendActivationEmail(
                        r.getEmail(),
                        req.getSenderName(),
                        defaultPortalType,
                        r.getStudentName(),
                        cleanKey,
                        req.getSubject(),
                        req.getMessage()
                );
                sentCount++;
            }
        }

        return ResponseEntity.ok(new SendInvitationResponse(sentCount, skippedCount));
    }
}