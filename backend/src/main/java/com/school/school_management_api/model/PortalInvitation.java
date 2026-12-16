package com.school.school_management_api.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "portal_invitations")
public class PortalInvitation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "activation_key", nullable = false, unique = true)
    private String activationKey;

    @Column(name = "portal_type", nullable = false)
    private String portalType;

    @Column(name = "student_id")
    private Long studentId;

    @Column(name = "recipient_name")
    private String recipientName;

    @Column(name = "student_name")
    private String studentName;

    @Column(name = "recipient_email")
    private String recipientEmail;

    @Column(name = "tenant_id", nullable = false)
    private String tenantId;

    @Column(name = "teacher_username")
    private String teacherUsername;

    @Column(name = "used", nullable = false)
    private boolean used = false;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getActivationKey() { return activationKey; }
    public void setActivationKey(String activationKey) { this.activationKey = activationKey; }

    public String getPortalType() { return portalType; }
    public void setPortalType(String portalType) { this.portalType = portalType; }

    public Long getStudentId() { return studentId; }
    public void setStudentId(Long studentId) { this.studentId = studentId; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getStudentName() { return studentName; }
    public void setStudentName(String studentName) { this.studentName = studentName; }

    public String getRecipientEmail() { return recipientEmail; }
    public void setRecipientEmail(String recipientEmail) { this.recipientEmail = recipientEmail; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public String getTeacherUsername() { return teacherUsername; }
    public void setTeacherUsername(String teacherUsername) { this.teacherUsername = teacherUsername; }

    public boolean isUsed() { return used; }
    public void setUsed(boolean used) { this.used = used; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}