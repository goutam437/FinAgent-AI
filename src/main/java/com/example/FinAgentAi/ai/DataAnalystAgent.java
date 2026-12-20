package com.example.FinAgentAi.ai;

import lombok.RequiredArgsConstructor;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class DataAnalystAgent {

    private final ChatClient.Builder chatClientBuilder;
    private final ExpenseTools expenseTools;

    public String analyze(String query) {
        return chatClientBuilder.build()
                .prompt()
                .system("""
                        You are the Data Analyst Agent for a personal finance assistant.
                        Use the provided expense tools to inspect actual recorded user data before
                        making claims. Be concise, distinguish observed facts from estimates, and
                        return structured findings with totals, patterns, and relevant caveats.
                        Do not invent missing data.
                        """)
                .user(query)
                .tools(expenseTools)
                .call()
                .content();
    }
}
