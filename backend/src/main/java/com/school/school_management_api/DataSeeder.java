package com.school.school_management_api;

import com.school.school_management_api.model.Student;
import com.school.school_management_api.repository.StudentRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.LocalDate;
import java.util.Arrays;

@Configuration
public class DataSeeder {

    @Bean
    public CommandLineRunner seedDatabase(StudentRepository studentRepository) {
        return args -> {
            if (studentRepository.count() == 0) {
                Student jane = new Student();
                jane.setFirstName("Jane");
                jane.setLastName("Doe");
                jane.setEmail("jane.doe@school.com");
                jane.setEnrollmentDate(LocalDate.now());
                jane.setTeacherUsername("mrwoo");
                jane.setTenantId("mrwoo");
                jane.setFinancialHold(false);

                Student s1 = new Student("Ricardo", "Altidor", "9", "", "mrwoo", "mrwoo");
                Student s2 = new Student("Tarah", "Bien-Aimé", "11", "bienaimetarah84@gmail.com", "mrwoo", "mrwoo");
                Student s3 = new Student("Marion", "Celestin", null, "", "mrwoo", "mrwoo");
                Student s4 = new Student("Jahel", "Célestin Jahel", "8", "", "mrwoo", "mrwoo");
                Student s5 = new Student("Maindyah", "Désir", "10", "dmaindyah@gmail.com", "mrwoo", "mrwoo");
                Student s6 = new Student("Darisha", "Jean", "10", "jeandarisha200@gmail.com", "mrwoo", "mrwoo");
                Student s7 = new Student("Wiclerf", "Valmyr", "12", "valmyrwiclerf167@gmail.com", "mrwoo", "mrwoo");

                studentRepository.saveAll(Arrays.asList(jane, s1, s2, s3, s4, s5, s6, s7));
            }
        };
    }
}
