package com.chedtech.api.modules.ai.dto;

import jakarta.validation.constraints.NotBlank;

public record AiMathRequest(
    @NotBlank(message = "Prompt cannot be blank")
    String prompt,
    String contextJson,
    String topic
) {}

