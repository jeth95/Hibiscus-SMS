package com.school.school_management_api.model;

import jakarta.persistence.*;

@Entity
@Table(name = "tenants")
public class Tenant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String tenantId; // e.g., "coastal-prep" or "lincoln-high"

    @Column(nullable = false)
    private String schoolName;

    private String domain; // e.g., "coastalprep.com" or "coastal-prep.yoursystem.com"
    private String primaryColor; // e.g., "#003366" for website/portal styling
    private String logoUrl;
    private String contactEmail;
    
    @Column(columnDefinition = "TEXT")
    private String aboutText; // Used for their public landing page

    public Tenant() {}

    public Tenant(String tenantId, String schoolName, String domain) {
        this.tenantId = tenantId;
        this.schoolName = schoolName;
        this.domain = domain;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public String getSchoolName() { return schoolName; }
    public void setSchoolName(String schoolName) { this.schoolName = schoolName; }

    public String getDomain() { return domain; }
    public void setDomain(String domain) { this.domain = domain; }

    public String getPrimaryColor() { return primaryColor; }
    public void setPrimaryColor(String primaryColor) { this.primaryColor = primaryColor; }

    public String getLogoUrl() { return logoUrl; }
    public void setLogoUrl(String logoUrl) { this.logoUrl = logoUrl; }

    public String getContactEmail() { return contactEmail; }
    public void setContactEmail(String contactEmail) { this.contactEmail = contactEmail; }

    public String getAboutText() { return aboutText; }
    public void setAboutText(String aboutText) { this.aboutText = aboutText; }
}