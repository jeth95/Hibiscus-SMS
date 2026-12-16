package com.school.school_management_api.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "students")
public class Student {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "teacher_username", length = 50)
    private String teacherUsername;

    @Column(name = "tenant_id", length = 50)
    private String tenantId;

    @Column(name = "first_name", length = 100)
    private String firstName;

    @Column(name = "last_name", length = 100)
    private String lastName;

    @Column(name = "middle_name", length = 100)
    private String middleName;

    @Column(name = "suffix", length = 30)
    private String suffix;

    @Column(name = "nickname", length = 100)
    private String nickname;

    @Column(name = "grade_level", length = 50)
    private String gradeLevel;

    @Column(name = "email", length = 100)
    private String email;

    @Column(name = "gender", length = 30)
    private String gender;

    @Column(name = "enrollment_date")
    private LocalDate enrollmentDate;

    @Column(name = "financial_hold")
    private Boolean financialHold = false;

    @Column(name = "g1_name", length = 150)
    private String g1Name;

    @Column(name = "g1_email", length = 150)
    private String g1Email;

    @Column(name = "g1_relationship", length = 80)
    private String g1Relationship;

    @Column(name = "g1_marital_status", length = 80)
    private String g1MaritalStatus;

    @Column(name = "g1_home_phone", length = 40)
    private String g1HomePhone;

    @Column(name = "g1_mobile_phone", length = 40)
    private String g1MobilePhone;

    @Column(name = "g1_work_phone", length = 40)
    private String g1WorkPhone;

    @Column(name = "g1_address1", length = 150)
    private String g1Address1;

    @Column(name = "g1_address2", length = 150)
    private String g1Address2;

    @Column(name = "g1_city", length = 100)
    private String g1City;

    @Column(name = "g1_state", length = 100)
    private String g1State;

    @Column(name = "g1_zip", length = 30)
    private String g1Zip;

    @Column(name = "g1_country", length = 100)
    private String g1Country;

    public Student() {
    }

    public Student(String firstName, String lastName, String gradeLevel, String email, String teacherUsername, String tenantId) {
        this.firstName = firstName;
        this.lastName = lastName;
        this.gradeLevel = gradeLevel;
        this.email = email;
        this.teacherUsername = teacherUsername;
        this.tenantId = tenantId;
        this.financialHold = false;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTeacherUsername() { return teacherUsername; }
    public void setTeacherUsername(String teacherUsername) { this.teacherUsername = teacherUsername; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public String getFirstName() { return firstName; }
    public void setFirstName(String firstName) { this.firstName = firstName; }

    public String getLastName() { return lastName; }
    public void setLastName(String lastName) { this.lastName = lastName; }

    public String getMiddleName() { return middleName; }
    public void setMiddleName(String middleName) { this.middleName = middleName; }

    public String getSuffix() { return suffix; }
    public void setSuffix(String suffix) { this.suffix = suffix; }

    public String getNickname() { return nickname; }
    public void setNickname(String nickname) { this.nickname = nickname; }

    public String getGradeLevel() { return gradeLevel; }
    public void setGradeLevel(String gradeLevel) { this.gradeLevel = gradeLevel; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public LocalDate getEnrollmentDate() { return enrollmentDate; }
    public void setEnrollmentDate(LocalDate enrollmentDate) { this.enrollmentDate = enrollmentDate; }

    public boolean isFinancialHold() {
        return Boolean.TRUE.equals(financialHold);
    }

    public Boolean getFinancialHold() {
        return financialHold;
    }

    public void setFinancialHold(Boolean financialHold) {
        this.financialHold = financialHold;
    }

    public String getG1Name() { return g1Name; }
    public void setG1Name(String g1Name) { this.g1Name = g1Name; }

    public String getG1Email() { return g1Email; }
    public void setG1Email(String g1Email) { this.g1Email = g1Email; }

    public String getG1Relationship() { return g1Relationship; }
    public void setG1Relationship(String g1Relationship) { this.g1Relationship = g1Relationship; }

    public String getG1MaritalStatus() { return g1MaritalStatus; }
    public void setG1MaritalStatus(String g1MaritalStatus) { this.g1MaritalStatus = g1MaritalStatus; }

    public String getG1HomePhone() { return g1HomePhone; }
    public void setG1HomePhone(String g1HomePhone) { this.g1HomePhone = g1HomePhone; }

    public String getG1MobilePhone() { return g1MobilePhone; }
    public void setG1MobilePhone(String g1MobilePhone) { this.g1MobilePhone = g1MobilePhone; }

    public String getG1WorkPhone() { return g1WorkPhone; }
    public void setG1WorkPhone(String g1WorkPhone) { this.g1WorkPhone = g1WorkPhone; }

    public String getG1Address1() { return g1Address1; }
    public void setG1Address1(String g1Address1) { this.g1Address1 = g1Address1; }

    public String getG1Address2() { return g1Address2; }
    public void setG1Address2(String g1Address2) { this.g1Address2 = g1Address2; }

    public String getG1City() { return g1City; }
    public void setG1City(String g1City) { this.g1City = g1City; }

    public String getG1State() { return g1State; }
    public void setG1State(String g1State) { this.g1State = g1State; }

    public String getG1Zip() { return g1Zip; }
    public void setG1Zip(String g1Zip) { this.g1Zip = g1Zip; }

    public String getG1Country() { return g1Country; }
    public void setG1Country(String g1Country) { this.g1Country = g1Country; }
}