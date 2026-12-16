package com.school.school_management_api.repository;

import com.school.school_management_api.model.ParentStudentLink;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ParentStudentLinkRepository extends JpaRepository<ParentStudentLink, Long> {
    boolean existsByParentUserIdAndStudentIdAndTenantId(Long parentUserId, Long studentId, String tenantId);
    boolean existsByParentUserIdAndStudentId(Long parentUserId, Long studentId);
    boolean existsByStudentIdAndGuardianEmailIgnoreCaseAndTenantId(Long studentId, String guardianEmail, String tenantId);
    boolean existsByStudentIdAndGuardianIdAndTenantId(Long studentId, Long guardianId, String tenantId);
    List<ParentStudentLink> findByTenantIdAndParentUserId(String tenantId, Long parentUserId);
    List<ParentStudentLink> findByParentUserId(Long parentUserId);
    List<ParentStudentLink> findByGuardianEmailIgnoreCase(String guardianEmail);
    List<ParentStudentLink> findByGuardianId(Long guardianId);
}