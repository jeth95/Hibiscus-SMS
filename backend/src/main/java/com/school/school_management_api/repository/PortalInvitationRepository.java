package com.school.school_management_api.repository;

import com.school.school_management_api.model.PortalInvitation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PortalInvitationRepository extends JpaRepository<PortalInvitation, Long> {
    Optional<PortalInvitation> findByActivationKeyIgnoreCase(String activationKey);
}