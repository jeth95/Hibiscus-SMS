package com.school.school_management_api.security;

import org.springframework.stereotype.Component;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.UUID;

@Component
public class JwtUtil {

    private final Map<String, TokenInfo> tokenStore = new ConcurrentHashMap<>();

    public static class TokenInfo {
        private final String username;
        private final String tenantId;
        private final String role;

        public TokenInfo(String username, String tenantId, String role) {
            this.username = username;
            this.tenantId = tenantId;
            this.role = role;
        }

        public String getUsername() { return username; }
        public String getTenantId() { return tenantId; }
        public String getRole() { return role; }
    }

    public String generateToken(String username, String tenantId, String role) {
        String token = UUID.randomUUID().toString();
        tokenStore.put(token, new TokenInfo(username, tenantId, role));
        return token;
    }

    public TokenInfo validateAndGetTokenInfo(String token) {
        if (token == null) {
            return null;
        }
        return tokenStore.get(token);
    }

    public void invalidateToken(String token) {
        if (token != null) {
            tokenStore.remove(token);
        }
    }
}