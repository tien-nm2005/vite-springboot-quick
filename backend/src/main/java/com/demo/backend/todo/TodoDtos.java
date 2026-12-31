package com.demo.backend.todo;

import java.time.Instant;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Request/response shapes for the todo API. Entities are never exposed directly. */
public final class TodoDtos {

    private TodoDtos() {}

    private static final String COLOR_MESSAGE = "must be one of: red, orange, yellow, green, blue, purple";

    public record CreateTodoRequest(
            @NotBlank @Size(max = 200) String title,
            @Pattern(regexp = TodoColor.PALETTE_REGEX, message = COLOR_MESSAGE) String color) {}

    /** Partial update: null fields are left unchanged. Use color "none" to clear the color. */
    public record UpdateTodoRequest(
            @Size(max = 200) @Pattern(regexp = ".*\\S.*", message = "must not be blank") String title,
            Boolean completed,
            @Pattern(regexp = TodoColor.PALETTE_REGEX + "|" + TodoColor.NONE, message = COLOR_MESSAGE) String color) {}

    public record TodoResponse(Long id, String title, boolean completed, String color, Instant createdAt) {

        static TodoResponse from(Todo todo) {
            return new TodoResponse(
                    todo.getId(), todo.getTitle(), todo.isCompleted(), todo.getColor(), todo.getCreatedAt());
        }
    }
}
