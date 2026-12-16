package com.school.school_management_api.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class PortalInvitationMailService {

    private final JavaMailSender mailSender;

    @Value("${hibiscus.mail.from:noreply@hibiscus-portal.local}")
    private String defaultFrom;

    @Value("${hibiscus.mail.reply-to:support@hibiscus-portal.local}")
    private String defaultReplyTo;

    @Value("${hibiscus.mail.support-email:}")
    private String supportEmail;

    @Value("${hibiscus.portal.base-url:http://localhost:5173}")
    private String portalBaseUrl;

    public PortalInvitationMailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendActivationEmail(
            String toEmail,
            String senderDisplayName,
            String portalType,
            String studentName,
            String activationKey,
            String customSubject,
            String customMessage) {

        if (toEmail == null || toEmail.isBlank()) {
            throw new IllegalArgumentException("Recipient email address is required.");
        }
        if (activationKey == null || activationKey.isBlank()) {
            throw new IllegalArgumentException("Activation key is required.");
        }

        boolean isParent = "PARENT".equalsIgnoreCase(portalType);
        String roleLabel = isParent ? "Parent" : "Student";
        String pathSlug = isParent ? "parent" : "student";
        String baseUrl = portalBaseUrl.trim().replaceAll("/+$", "");
        String cleanKey = activationKey.trim();

        String senderLabel = (senderDisplayName != null && !senderDisplayName.isBlank())
                ? senderDisplayName.trim()
                : "Hibiscus School Portal";

        String subject = (customSubject != null && !customSubject.isBlank())
                ? customSubject.trim()
                : "Hibiscus " + roleLabel + " Portal Activation";

        StringBuilder body = new StringBuilder();
        body.append("This email has been sent on behalf of ")
            .append(senderLabel)
            .append(" and contains the instructions for setting up a Hibiscus ")
            .append(roleLabel)
            .append(" Web Portal account");

        if (studentName != null && !studentName.isBlank()) {
            body.append(" for ").append(studentName.trim());
        }
        body.append(".\n\n");

        if (customMessage != null && !customMessage.isBlank()) {
            body.append(customMessage.trim()).append("\n\n");
        }

        if (!isParent) {
            body.append("A Student Portal Account should be used by a single student to view their data for one or more teachers.\n")
                .append("A Student Portal Account cannot be used to view data for more than one student.\n")
                .append("If you are a parent with more than one student enrolled and would like to view data from a single account, please request a Parent Web Portal invitation.\n\n");
        } else {
            body.append("A Parent Portal Account allows you to view portal information for linked student(s) associated with your invitation.\n\n");
        }

        body.append("To create your ").append(roleLabel).append(" Portal Account:\n")
            .append("1. Navigate to the account activation page (")
            .append(baseUrl).append("/activation/").append(pathSlug)
            .append(") and enter your account activation key: ")
            .append(cleanKey).append("\n")
            .append("2. Once your key has been accepted, select a username and password for your account.\n")
            .append("3. Once your username and password have been set, log in via the ")
            .append(roleLabel).append(" Web Portal Login page (")
            .append(baseUrl).append("/login/").append(pathSlug)
            .append(").\n\n")
            .append("If you already have a ").append(roleLabel).append(" Portal account:\n")
            .append("1. Log into your existing account.\n")
            .append("2. Open My Account and select Link Accounts.\n")
            .append("3. Enter your activation code: ").append(cleanKey).append("\n\n");

        if (supportEmail != null && !supportEmail.isBlank()) {
            body.append("If you have any questions or need assistance, please contact support at ")
                .append(supportEmail.trim()).append(".\n\n");
        }

        body.append("Sincerely,\n")
            .append("Hibiscus Portal Support on behalf of ").append(senderLabel);

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(defaultFrom.trim());
        message.setReplyTo(defaultReplyTo.trim());
        message.setTo(toEmail.trim());
        message.setSubject(subject);
        message.setText(body.toString());

        mailSender.send(message);
    }
}