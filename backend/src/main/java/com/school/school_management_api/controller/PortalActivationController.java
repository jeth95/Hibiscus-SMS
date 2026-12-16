package com.school.school_management_api.controller;

import com.school.school_management_api.dto.PortalActivationDtos.CompleteActivationRequest;
import com.school.school_management_api.dto.PortalActivationDtos.CompleteActivationResponse;
import com.school.school_management_api.dto.PortalActivationDtos.ValidateActivationRequest;
import com.school.school_management_api.dto.PortalActivationDtos.ValidateActivationResponse;
import com.school.school_management_api.service.PortalActivationService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/portal/activation")
@CrossOrigin(origins = "http://localhost:5173")
public class PortalActivationController {

    private final PortalActivationService activationService;

    public PortalActivationController(PortalActivationService activationService) {
        this.activationService = activationService;
    }

    @PostMapping("/validate")
    public ResponseEntity<ValidateActivationResponse> validateActivationKey(
            @RequestBody ValidateActivationRequest request) {
        ValidateActivationResponse response = activationService.validateActivationKey(request);
        if (!response.valid()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        return ResponseEntity.ok(response);
    }

    @PostMapping("/complete")
    public ResponseEntity<CompleteActivationResponse> completeActivation(
            @RequestBody CompleteActivationRequest request) {
        CompleteActivationResponse response = activationService.completeActivation(request);
        if (!response.activated()) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        }
        return ResponseEntity.ok(response);
    }
}