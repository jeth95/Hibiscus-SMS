package com.school.school_management_api;

import com.school.school_management_api.model.Student;
import com.school.school_management_api.repository.StudentRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

import java.time.LocalDate;

@SpringBootApplication
public class SchoolManagementApiApplication {

    public static void main(String[] args) {
        SpringApplication.run(SchoolManagementApiApplication.class, args);
    }

    @Bean
    public CommandLineRunner demo(StudentRepository repository) {
        return (args) -> {
            if (repository.count() == 0) {
                Student s = new Student();
                s.setFirstName("Jane");
                s.setLastName("Doe");
                s.setEmail("jane.doe@school.com");
                s.setEnrollmentDate(LocalDate.now());
                repository.save(s);
            }
        };
    }
}