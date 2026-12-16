package com.school.school_management_api.model;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "news_items")
public class NewsItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String title;
    private LocalDate date;
    
    @Column(columnDefinition = "TEXT")
    private String content;

    public NewsItem() {}

    public NewsItem(String title, LocalDate date, String content) {
        this.title = title;
        this.date = date;
        this.content = content;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public LocalDate getDate() { return date; }
    public String getContent() { return content; }
}
