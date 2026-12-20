package com.example.FinAgentAi.ai;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiAgentController {

    private final SupervisorAgent supervisorAgent;

    @PostMapping("/analyze")
    public SupervisorAgent.AnalysisResponse analyze(@Valid @RequestBody AnalyzeRequest request) {
        return supervisorAgent.analyze(request.query());
    }

    public record AnalyzeRequest(@NotBlank String query) {
    }
}
