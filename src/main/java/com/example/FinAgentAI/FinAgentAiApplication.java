package com.example.FinAgentAI;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.persistence.autoconfigure.EntityScan;
import org.springframework.data.jpa.repository.config.EnableJpaRepositories;

@SpringBootApplication(scanBasePackages = {"com.example.FinAgentAi", "com.example.FinAgentAI"})
@EntityScan("com.example.FinAgentAi.model")
@EnableJpaRepositories("com.example.FinAgentAi.repository")
public class FinAgentAiApplication {

	public static void main(String[] args) {
		SpringApplication.run(FinAgentAiApplication.class, args);

	} 	

}
