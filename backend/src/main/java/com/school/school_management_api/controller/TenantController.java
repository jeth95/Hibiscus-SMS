package com.school.school_management_api.controller;

import com.school.school_management_api.model.Tenant;
import com.school.school_management_api.repository.TenantRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tenants")
public class TenantController {

    private final TenantRepository tenantRepository;

    public TenantController(TenantRepository tenantRepository) {
        this.tenantRepository = tenantRepository;
    }

    // Register a new school
    @PostMapping
    public ResponseEntity<Tenant> createTenant(@RequestBody Tenant tenant) {
        if (tenant == null) {
            return ResponseEntity.badRequest().build();
        }
        if (tenant.getDomain() != null) {
            tenant.setDomain(tenant.getDomain().trim().toLowerCase());
        }
        Tenant saved = tenantRepository.save(tenant);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    // List all schools (Super Admin)
    @GetMapping
    public ResponseEntity<List<Tenant>> getAllTenants() {
        return ResponseEntity.ok(tenantRepository.findAll());
    }

    // Public endpoint for school website content lookup
    @GetMapping("/public/lookup")
    public ResponseEntity<?> getTenantByDomain(@RequestParam String domain) {
        if (domain == null || domain.isBlank()) {
            return ResponseEntity.badRequest().body("Domain parameter is required.");
        }

        String normalizedDomain = domain.trim().toLowerCase();
        return tenantRepository.findByDomain(normalizedDomain)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body("School not found for domain: " + normalizedDomain));
    }
}