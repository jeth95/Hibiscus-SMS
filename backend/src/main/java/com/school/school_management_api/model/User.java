package com.school.school_management_api.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String username;

    @Column(nullable = false)
    private String password; // Will be hashed with Spring Security

    @Column(nullable = false)
    private String role; // e.g., "ROLE_ADMIN", "ROLE_TEACHER", "ROLE_STUDENT", "ROLE_PARENT"

    @Column(nullable = false)
    private String tenantId; // Links user to a specific school (e.g., "coastal-prep")

    @Column(name = "visit_count", nullable = false)
    private Integer visitCount = 0;

    @Column(name = "last_visit")
    private LocalDateTime lastVisit;

    public User() {}

    public User(String username, String password, String role, String tenantId) {
        this.username = username;
        this.password = password;
        this.role = role;
        this.tenantId = tenantId;
        this.visitCount = 0;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public Integer getVisitCount() { return visitCount != null ? visitCount : 0; }
    public void setVisitCount(Integer visitCount) { this.visitCount = visitCount != null ? visitCount : 0; }

    public LocalDateTime getLastVisit() { return lastVisit; }
    public void setLastVisit(LocalDateTime lastVisit) { this.lastVisit = lastVisit; }
}