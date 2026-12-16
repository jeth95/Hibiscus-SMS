package com.school.school_management_api.model;

import jakarta.persistence.*;

@Entity
@Table(name = "parent_student_links")
public class ParentStudentLink {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "parent_user_id", nullable = true)
    private Long parentUserId;

    @Column(name = "guardian_id", nullable = true)
    private Long guardianId;

    @Column(name = "guardian_email", nullable = true)
    private String guardianEmail;

    @Column(name = "student_id", nullable = false)
    private Long studentId;

    @Column(name = "tenant_id", nullable = false)
    private String tenantId;

    public ParentStudentLink() {}

    public ParentStudentLink(Long parentUserId, Long studentId, String tenantId) {
        this.parentUserId = parentUserId;
        this.studentId = studentId;
        this.tenantId = tenantId;
    }

    public ParentStudentLink(Long parentUserId, Long guardianId, String guardianEmail, Long studentId, String tenantId) {
        this.parentUserId = parentUserId;
        this.guardianId = guardianId;
        this.guardianEmail = guardianEmail;
        this.studentId = studentId;
        this.tenantId = tenantId;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getParentUserId() {
        return parentUserId;
    }

    public void setParentUserId(Long parentUserId) {
        this.parentUserId = parentUserId;
    }

    public Long getGuardianId() {
        return guardianId;
    }

    public void setGuardianId(Long guardianId) {
        this.guardianId = guardianId;
    }

    public String getGuardianEmail() {
        return guardianEmail;
    }

    public void setGuardianEmail(String guardianEmail) {
        this.guardianEmail = guardianEmail;
    }

    public Long getStudentId() {
        return studentId;
    }

    public void setStudentId(Long studentId) {
        this.studentId = studentId;
    }

    public String getTenantId() {
        return tenantId;
    }

    public void setTenantId(String tenantId) {
        this.tenantId = tenantId;
    }
}