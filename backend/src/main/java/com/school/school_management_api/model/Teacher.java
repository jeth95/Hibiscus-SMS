package com.school.school_management_api.model;

import jakarta.persistence.*;

@Entity
@Table(name = "teachers")
public class Teacher {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "username", length = 50, unique = true)
    private String username;

    @Column(name = "password", length = 100)
    private String password;

    @Column(name = "email", length = 255)
    private String email;

    @Column(name = "initials", length = 255)
    private String initials;

    @Column(name = "name", length = 255)
    private String name;

    @Column(name = "gradebook_name", length = 255)
    private String gradebookName;

    @Column(name = "is_configured", nullable = false)
    private Integer isConfigured = 0;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getInitials() { return initials; }
    public void setInitials(String initials) { this.initials = initials; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getGradebookName() { return gradebookName; }
    public void setGradebookName(String gradebookName) { this.gradebookName = gradebookName; }

    public Integer getIsConfigured() { return isConfigured; }
    public void setIsConfigured(Integer isConfigured) { this.isConfigured = isConfigured; }
}