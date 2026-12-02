package com.chedtech.api.modules.ai.controller;

import com.chedtech.api.common.response.ApiResponse;
import com.chedtech.api.modules.ai.dto.AiMathRequest;
import com.chedtech.api.modules.ai.dto.AiMathResponse;
import com.chedtech.api.modules.ai.service.AiMathService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/ai")
public class AiMathController {

    private final AiMathService aiMathService;

    public AiMathController(AiMathService aiMathService) {
        this.aiMathService = aiMathService;
    }

    @PostMapping("/solve")
    public ResponseEntity<ApiResponse<AiMathResponse>> solveProblem(
        @Valid @RequestBody AiMathRequest request
    ) {
        AiMathResponse response = aiMathService.solveProblem(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Bài toán đã được giải và kiểm chứng toán học thành công"));
    }

    @PostMapping("/verify")
    public ResponseEntity<ApiResponse<AiMathResponse>> verifyProblem(
        @Valid @RequestBody AiMathRequest request
    ) {
        AiMathResponse response = aiMathService.solveProblem(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Kiểm chứng giả thiết hình học thành công"));
    }
}

