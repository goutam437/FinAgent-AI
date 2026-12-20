package com.example.FinAgentAi.ai;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class SupervisorAgent {

    private static final int MAX_STEPS = 2;

    private final DataAnalystAgent dataAnalystAgent;
    private final BudgetAdvisorAgent budgetAdvisorAgent;

    public AnalysisResponse analyze(String query) {
        List<AgentExecutionLog> logs = new ArrayList<>();
        int steps = 0;

        if (steps >= MAX_STEPS) {
            throw new IllegalStateException("Supervisor agent step limit reached before analysis.");
        }
        String analysis = dataAnalystAgent.analyze(query);
        logs.add(new AgentExecutionLog(++steps, "DataAnalystAgent", query, analysis));

        if (steps >= MAX_STEPS) {
            throw new IllegalStateException("Supervisor agent step limit reached before advice.");
        }
        String advice = budgetAdvisorAgent.advise(query, analysis);
        logs.add(new AgentExecutionLog(++steps, "BudgetAdvisorAgent", analysis, advice));

        String finalAnswer = """
                ## Financial analysis
                %s

                ## Budget recommendations
                %s
                """.formatted(analysis, advice).trim();
        return new AnalysisResponse(query, analysis, advice, finalAnswer, steps, MAX_STEPS, logs);
    }

    public record AgentExecutionLog(int step, String agent, String input, String output) {
    }

    public record AnalysisResponse(
            String query,
            String analysis,
            String budgetAdvice,
            String finalAnswer,
            int stepsExecuted,
            int stepLimit,
            List<AgentExecutionLog> executionLogs
    ) {
    }
}
