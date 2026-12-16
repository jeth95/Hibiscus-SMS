package com.school.school_management_api.security;

import org.springframework.stereotype.Service;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.UUID;

@Service
public class SecurityService {

    // Thread-safe active session store mapping tokens to user details
    private final Map<String, SessionContext> activeSessions = new ConcurrentHashMap<>();

    public static class SessionContext {
        private final String username;
        private final String tenantId;
        private final String role;

        public SessionContext(String username, String tenantId, String role) {
            this.username = username;
            this.tenantId = tenantId;
            this.role = role;
        }

        public String getUsername() { return username; }
        public String getTenantId() { return tenantId; }
        public String getRole() { return role; }
    }

    // Generate a cryptographically secure token for a user session
    public String createSession(String username, String tenantId, String role) {
        String token = UUID.randomUUID().toString();
        activeSessions.put(token, new SessionContext(username, tenantId, role));
        return token;
    }

    // Validate if a token exists and belongs to the required role
    public SessionContext validateSession(String token, String requiredRole) {
        if (token == null || !activeSessions.containsKey(token)) {
            return null;
        }
        SessionContext session = activeSessions.get(token);
        if (requiredRole != null && !session.getRole().equals(requiredRole) && !session.getRole().equals("ROLE_ADMIN")) {
            return null; // Unauthorized role
        }
        return session;
    }

    public void invalidateSession(String token) {
        activeSessions.remove(token);
    }
}