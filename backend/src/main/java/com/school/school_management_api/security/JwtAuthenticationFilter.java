package com.school.school_management_api.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Collections;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    public JwtAuthenticationFilter(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);
            JwtUtil.TokenInfo tokenInfo = jwtUtil.validateAndGetTokenInfo(token);

            if (tokenInfo != null) {
                // 1. Set Spring Security Authentication
                SimpleGrantedAuthority authority = new SimpleGrantedAuthority(tokenInfo.getRole());
                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        tokenInfo.getUsername(), null, Collections.singletonList(authority)
                );
                SecurityContextHolder.getContext().setAuthentication(authentication);

                // 2. Automatically propagate Tenant ID for multi-tenancy isolation
                request.setAttribute("currentTenantId", tokenInfo.getTenantId());
            }
        }

        filterChain.doFilter(request, response);
    }
}