package com.demo.backend.todo;

import java.util.List;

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
        return findAll(status, null);
    }

    /** Applies the status filter and, when {@code color} is not null, the color filter together. */
    public List<TodoResponse> findAll(TodoStatus status, String color) {
        List<Todo> todos = switch(status) {
            case ACTIVE -> repository.findByCompletedOrderByCreatedAtAscIdAsc(false);
            case COMPLETED -> repository.findByCompletedOrderByCreatedAtAscIdAsc(true);
            case ALL -> repository.findAllByOrderByCreatedAtAscIdAsc();
        };
        return todos.stream()
                .filter(todo -> color == null || matchesColor(todo, color))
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

