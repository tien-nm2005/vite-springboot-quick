package com.demo.backend.todo;

import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.demo.backend.common.NotFoundException;
import com.demo.backend.todo.TodoDtos.CreateTodoRequest;
import com.demo.backend.todo.TodoDtos.TodoResponse;
import com.demo.backend.todo.TodoDtos.UpdateTodoRequest;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TodoService {

    private final TodoRepository repository;

    public List<TodoResponse> findAll() {
        return findAll(TodoStatus.ALL);
    }

    public List<TodoResponse> findAll(TodoStatus status) {
        return findAll(status, null, null);
    }

    public List<TodoResponse> findAll(TodoStatus status, String color) {
        return findAll(status, color, null);
    }

    /**
     * Applies the status filter, plus the color filter when {@code color} is not null, plus a
     * case-insensitive title substring filter when {@code title} is not blank.
     */
    public List<TodoResponse> findAll(TodoStatus status, String color, String title) {
        List<Todo> todos = switch(status) {
            case ACTIVE -> repository.findByCompletedOrderByCreatedAtAscIdAsc(false);
            case COMPLETED -> repository.findByCompletedOrderByCreatedAtAscIdAsc(true);
            case ALL -> repository.findAllByOrderByCreatedAtAscIdAsc();
        };
        String titleQuery = title == null ? "" : title.strip().toLowerCase(Locale.ROOT);
        return todos.stream()
                .filter(todo -> color == null || matchesColor(todo, color))
                .filter(todo -> titleQuery.isEmpty() || todo.getTitle().toLowerCase(Locale.ROOT).contains(titleQuery))
                .map(TodoResponse::from)
                .toList();
    }

    public TodoResponse findById(Long id) {
        return TodoResponse.from(getOrThrow(id));
    }

    @Transactional
    public TodoResponse create(CreateTodoRequest request) {
        return TodoResponse.from(repository.save(new Todo(request.title().strip(), request.color())));
    }

    @Transactional
    public TodoResponse update(Long id, UpdateTodoRequest request) {
        Todo todo = getOrThrow(id);
        if (request.title() != null) {
            todo.setTitle(request.title().strip());
        }
        if (request.completed() != null) {
            todo.setCompleted(request.completed());
        }
        if (request.color() != null) {
            todo.setColor(TodoColor.NONE.equals(request.color()) ? null : request.color());
        }
        return TodoResponse.from(todo);
    }

    @Transactional
    public void delete(Long id) {
        repository.delete(getOrThrow(id));
    }

    private static boolean matchesColor(Todo todo, String color) {
        return TodoColor.NONE.equals(color) ? todo.getColor() == null : color.equals(todo.getColor());
    }

    private Todo getOrThrow(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Todo " + id + " not found"));
    }
}

