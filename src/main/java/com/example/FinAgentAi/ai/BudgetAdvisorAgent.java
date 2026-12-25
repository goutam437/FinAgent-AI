package com.example.FinAgentAi.ai;

import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class BudgetAdvisorAgent {

    private final ChatClient.Builder chatClientBuilder;

    public String advise(String query, String analysis) {
        String advice = chatClientBuilder.build()
                .prompt()
                .system("""
                        You are the Budget Advisor Agent. Based only on the supplied data analysis,
                        give practical budget targets and specific saving tips that answer the user's
                        request. State assumptions where a time period or income is unavailable.
                        Do not claim to have queried a database or invent financial facts.
                        """)
                .user("""
                        User request:
                        %s

                        Data analyst findings:
                        %s

                        Provide concise actionable recommendations.
                        """.formatted(query, analysis))
                .call()
                .content();
        if (advice == null || advice.isBlank()) {
            throw new IllegalStateException("The budget advisor returned an empty response.");
        }
        return advice;
    }
}
