package com.school.school_management_api.model;
import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "school_events")
public class SchoolEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String title;
    private LocalDate eventDate;
    private String eventType;

    public SchoolEvent() {}

    public SchoolEvent(String title, LocalDate eventDate, String eventType) {
        this.title = title;
        this.eventDate = eventDate;
        this.eventType = eventType;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public LocalDate getEventDate() { return eventDate; }
    public String getEventType() { return eventType; }
}