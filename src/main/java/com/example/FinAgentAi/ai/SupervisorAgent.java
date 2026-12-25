package com.example.FinAgentAi.ai;

import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
@RequiredArgsConstructor
public class SupervisorAgent {

    private static final Logger logger = LoggerFactory.getLogger(SupervisorAgent.class);
    private static final int MAX_STEPS = 2;

    private final DataAnalystAgent dataAnalystAgent;
    private final BudgetAdvisorAgent budgetAdvisorAgent;

    public AnalysisResponse analyze(String query) {
        List<AgentExecutionLog> logs = new ArrayList<>();
        int steps = 0;

        if (steps >= MAX_STEPS) {
            throw new IllegalStateException("Supervisor agent step limit reached before analysis.");
        }
        String analysis;
        try {
            analysis = dataAnalystAgent.analyze(query);
        } catch (RuntimeException exception) {
            logAgentFailure("DataAnalystAgent", exception);
            analysis = "Analysis unavailable: " + errorReason(rootCause(exception));
            logs.add(new AgentExecutionLog(++steps, "DataAnalystAgent", query, analysis));
            String advice = "Budget recommendations unavailable because the data analysis failed.";
            return createResponse(query, analysis, advice, steps, logs);
        }
        logs.add(new AgentExecutionLog(++steps, "DataAnalystAgent", query, analysis));

        if (steps >= MAX_STEPS) {
            throw new IllegalStateException("Supervisor agent step limit reached before advice.");
        }
        String advice;
        try {
            advice = budgetAdvisorAgent.advise(query, analysis);
        } catch (RuntimeException exception) {
            logAgentFailure("BudgetAdvisorAgent", exception);
            advice = "Budget recommendations unavailable: " + errorReason(rootCause(exception));
            logs.add(new AgentExecutionLog(++steps, "BudgetAdvisorAgent", analysis, advice));
            return createResponse(query, analysis, advice, steps, logs);
        }
        logs.add(new AgentExecutionLog(++steps, "BudgetAdvisorAgent", analysis, advice));

        return createResponse(query, analysis, advice, steps, logs);
    }

    private AnalysisResponse createResponse(
            String query,
            String analysis,
            String advice,
            int steps,
            List<AgentExecutionLog> logs
    ) {
        String finalAnswer = """
                ## Financial analysis
                %s

                ## Budget recommendations
                %s
                """.formatted(analysis, advice).trim();
        return new AnalysisResponse(query, analysis, advice, finalAnswer, steps, MAX_STEPS, logs);
    }

    private void logAgentFailure(String agent, RuntimeException exception) {
        Throwable rootCause = rootCause(exception);
        logger.error("{} failed: {}", agent, errorReason(rootCause));
        rootCause.printStackTrace();
    }

    private Throwable rootCause(Throwable exception) {
        Throwable cause = exception;
        while (cause.getCause() != null && cause.getCause() != cause) {
            cause = cause.getCause();
        }
        return cause;
    }

    private String errorReason(Throwable exception) {
        String message = exception.getMessage();
        return message == null || message.isBlank()
                ? exception.getClass().getSimpleName()
                : message;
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
