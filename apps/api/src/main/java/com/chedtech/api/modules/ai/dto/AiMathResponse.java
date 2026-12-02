package com.chedtech.api.modules.ai.dto;

import java.util.List;

public record AiMathResponse(
    boolean success,
    String topic,
    String explanation,
    List<String> steps,
    String finalAnswer,
    List<GeometryCommandDto> commands,
    boolean verified
) {}

