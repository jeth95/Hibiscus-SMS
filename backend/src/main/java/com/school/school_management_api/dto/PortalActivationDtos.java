package com.school.school_management_api.dto;

public class PortalActivationDtos {

    public record ValidateActivationRequest(
            String activationKey,
            String portalType
    ) {}

    public record ValidateActivationResponse(
            boolean valid,
            String activationKey,
            String portalType,
            String recipientName,
            String studentName,
            String email,
            String tenantId,
            String teacherUsername,
            String message
    ) {}

    public record CompleteActivationRequest(
            String activationKey,
            String portalType,
            String username,
            String password
    ) {}

    public record CompleteActivationResponse(
            boolean activated,
            String username,
            String role,
            String portalType,
            String message
    ) {}
}