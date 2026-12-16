package com.school.school_management_api.model;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

@Entity
@Table(name = "assignments")
public class Assignment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "category")
    private String category;

    @Column(name = "assignment_type")
    private String type;

    @Column(name = "max_score", nullable = false)
    private double maxScore = 100.0;

    @Column(name = "date_assigned")
    private LocalDate dateAssigned;

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(name = "grading_period")
    private String gradingPeriod;

    @Column(name = "grade_scale")
    private String gradeScale;

    @Column(name = "counts", nullable = false)
    private Boolean counts = true;

    @Column(name = "share_on_portals", nullable = false)
    private Boolean shareOnPortals = true;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "scores", columnDefinition = "JSON")
    private Map<String, Object> scores = new HashMap<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "score_details", columnDefinition = "JSON")
    private Map<String, Object> scoreDetails = new HashMap<>();

    @Column(name = "tenant_id", nullable = false)
    private String tenantId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "course_id", nullable = false)
    @JsonIgnoreProperties({"students", "hibernateLazyInitializer", "handler"})
    private Course course;

    public Assignment() {}

    public Assignment(String title, double maxScore, String tenantId, Course course) {
        this.title = title;
        this.maxScore = maxScore;
        this.tenantId = tenantId;
        this.course = course;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public double getMaxScore() { return maxScore; }
    public void setMaxScore(double maxScore) { this.maxScore = maxScore; }

    public LocalDate getDateAssigned() { return dateAssigned; }
    public void setDateAssigned(LocalDate dateAssigned) { this.dateAssigned = dateAssigned; }

    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }

    public String getGradingPeriod() { return gradingPeriod; }
    public void setGradingPeriod(String gradingPeriod) { this.gradingPeriod = gradingPeriod; }

    public String getGradeScale() { return gradeScale; }
    public void setGradeScale(String gradeScale) { this.gradeScale = gradeScale; }

    public Boolean getCounts() { return counts; }
    public void setCounts(Boolean counts) { this.counts = counts; }

    public Boolean getShareOnPortals() { return shareOnPortals; }
    public void setShareOnPortals(Boolean shareOnPortals) { this.shareOnPortals = shareOnPortals; }

    public Map<String, Object> getScores() { return scores; }
    public void setScores(Map<String, Object> scores) { this.scores = scores; }

    public Map<String, Object> getScoreDetails() { return scoreDetails; }
    public void setScoreDetails(Map<String, Object> scoreDetails) { this.scoreDetails = scoreDetails; }

    public String getTenantId() { return tenantId; }
    public void setTenantId(String tenantId) { this.tenantId = tenantId; }

    public Course getCourse() { return course; }
    public void setCourse(Course course) { this.course = course; }
}