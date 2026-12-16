package com.school.school_management_api.service;

import com.school.school_management_api.model.Student;
import com.school.school_management_api.repository.StudentRepository;
import com.school.school_management_api.repository.ParentStudentLinkRepository;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Service
public class GradebookService {

    private final StudentRepository studentRepository;
    private final ParentStudentLinkRepository parentStudentLinkRepository;

    public GradebookService(StudentRepository studentRepository, 
                            ParentStudentLinkRepository parentStudentLinkRepository) {
        this.studentRepository = studentRepository;
        this.parentStudentLinkRepository = parentStudentLinkRepository;
    }

    public Map<String, Object> generateReportCard(Long studentId, String tenantId, String userRole, Long currentUserId) {
        Student student = studentRepository.findByIdAndTenantId(studentId, tenantId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

        // If requester is a Parent, verify they are linked and check for financial hold
        if ("ROLE_PARENT".equals(userRole)) {
            boolean isLinked = parentStudentLinkRepository
                    .findByTenantIdAndParentUserId(tenantId, currentUserId)
                    .stream()
                    .anyMatch(link -> link.getStudentId().equals(studentId));

            if (!isLinked) {
                throw new RuntimeException("Access denied: You are not linked to this student.");
            }

            // Check if student has an unpaid tuition hold
            if (student.isFinancialHold()) {
                Map<String, Object> blocked = new HashMap<>();
                blocked.put("status", "BLOCKED");
                blocked.put("message", "Grade access is restricted due to a pending tuition balance. Please contact the school administration.");
                return blocked;
            }
        }

        return buildReportCardData(student);
    }

    private Map<String, Object> buildReportCardData(Student student) {
        Map<String, Object> reportCard = new HashMap<>();
        reportCard.put("status", "SUCCESS");
        reportCard.put("studentId", student.getId());
        reportCard.put("firstName", student.getFirstName());
        reportCard.put("lastName", student.getLastName());
        reportCard.put("financialHold", student.isFinancialHold());
        
        // You can add your specific course/grade mappings here as your project grows!
        
        return reportCard;
    }
}