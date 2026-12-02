package com.chedtech.api.modules.ai.dto;

import java.util.Map;

public record GeometryCommandDto(
    String action,
    String id,
    String label,
    Map<String, Object> params
) {
    public static GeometryCommandDto createPoint(String id, String label, double x, double y) {
        return new GeometryCommandDto("CREATE_POINT", id, label, Map.of("x", x, "y", y));
    }

    public static GeometryCommandDto createSegment(String id, String label, String p1Id, String p2Id) {
        return new GeometryCommandDto("CREATE_SEGMENT", id, label, Map.of("p1Id", p1Id, "p2Id", p2Id));
    }

    public static GeometryCommandDto createCircle(String id, String label, String centerId, double radius) {
        return new GeometryCommandDto("CREATE_CIRCLE", id, label, Map.of("centerId", centerId, "radius", radius));
    }

    public static GeometryCommandDto createPolygon(String id, String label, Object[] vertexIds) {
        return new GeometryCommandDto("CREATE_POLYGON", id, label, Map.of("vertexIds", vertexIds));
    }
}

