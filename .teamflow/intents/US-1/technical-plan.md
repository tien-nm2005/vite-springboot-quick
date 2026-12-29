# US-1 Filter todos by status

## Affected repos and components

| Component | File/Module | Change Type | Purpose |
|-----------|-------------|------------|---------|
| **Backend** | `TodoController.java` | Modify | Add `status` query param to `GET /api/todos` |
| **Backend** | `TodoService.java` | Modify | Add method to filter todos by status (ACTIVE, COMPLETED, ALL) |
| **Backend** | `TodoRepository.java` | Modify | Add query method `findByCompleted(boolean)` or use custom `@Query` |
| **Backend** | `TodoControllerTest.java` | Add | Test all three filter scenarios |
| **Frontend** | `src/App.jsx` | Modify | Add filter state, button UI, filtered list logic |
| **Frontend** | `src/api/todos.js` | Modify | Add `status` param to `listTodos(status?)` function |
| **Frontend** | `src/App.jsx` (CSS) | Add | Styling for active filter button |
| **Frontend** | `src/__tests__/App.test.jsx` | Add | Test filter button interactions (optional, low priority) |

---

## API contract and errors

### Existing endpoint (backward compatible)
```
GET /api/todos
Response: [ { id, title, completed, createdAt }, ... ]
```

### New query parameter
```
GET /api/todos?status=ACTIVE
GET /api/todos?status=COMPLETED
GET /api/todos?status=ALL
GET /api/todos              (defaults to ALL; backward compatible)
```

### Request/Response Examples

**Request: Get active todos**
```http
GET /api/todos?status=ACTIVE
```

**Response (200 OK)**
```json
[
  { "id": 1, "title": "Buy milk", "completed": false, "createdAt": "2026-12-29T15:00:00Z" },
  { "id": 2, "title": "Call mom", "completed": false, "createdAt": "2026-12-29T14:30:00Z" }
]
```

**Request: Get completed todos**
```http
GET /api/todos?status=COMPLETED
```

**Response (200 OK)**
```json
[
  { "id": 3, "title": "Pay bills", "completed": true, "createdAt": "2026-12-28T10:00:00Z" }
]
```

**Invalid status value**
```http
GET /api/todos?status=INVALID
```
**Response (400 Bad Request)**
```json
{
  "type": "about:blank",
  "title": "Bad Request",
  "status": 400,
  "detail": "Invalid status parameter. Must be one of: ALL, ACTIVE, COMPLETED",
  "instance": "/api/todos"
}
```

---

## Data and migration

### Database
- **No schema changes required**: The `Todo` entity already has a `completed` boolean field.
- **No data migration needed**: Existing data is compatible.
- **Indexing (optional optimization)**: For large datasets, consider adding an index on `completed`:
  ```sql
  CREATE INDEX idx_todo_completed ON todos(completed);
  ```

### Business Rules
1. **Status enum values**: `ALL`, `ACTIVE` (completed=false), `COMPLETED` (completed=true)
2. **Case sensitivity**: Query parameter is case-sensitive. Invalid values return 400 Bad Request.
3. **Default behavior**: If `status` param is omitted, all todos are returned (backward compatible).
4. **Frontend persistence**: Filter state persists within the session but NOT across page reloads (stateful in React).
5. **Remaining count calculation**: Only counts incomplete todos within the **currently filtered set**, not all incomplete todos globally.

### Rollback Strategy
- **Backend**: Remove the `status` query parameter handling; it will be ignored by older clients gracefully.
- **Frontend**: Remove filter buttons and revert to showing all todos; existing API calls without the param will work.
- **Data**: No data cleanup needed; no structural changes were made.

---

## Implementation tasks mapped to AC

### **Task 1: Backend - Add filter logic (AC-08)**
**Files**: `TodoService.java`, `TodoRepository.java`

1. Create a `TodoStatus` enum or use String with validation:
   ```java
   public enum TodoStatus { ALL, ACTIVE, COMPLETED; }
   ```

2. Add method to `TodoService`:
   ```java
   public List<TodoResponse> findAll(TodoStatus status) {
       List<Todo> todos = switch(status) {
           case ACTIVE -> repository.findByCompleted(false);
           case COMPLETED -> repository.findByCompleted(true);
           case ALL -> repository.findAll();
       };
       return todos.stream().map(this::toResponse).toList();
   }
   ```

3. Add repository method (if using Spring Data JPA):
   ```java
   List<Todo> findByCompleted(boolean completed);
   ```

4. Add validation in `TodoController` to reject invalid status values → 400 Bad Request.

**Test**: Unit test `TodoServiceTest` for each status enum value.

---

### **Task 2: Backend - Update controller endpoint (AC-08)**
**Files**: `TodoController.java`

1. Add `@RequestParam` to `GET /api/todos`:
   ```java
   @GetMapping
   public List<TodoResponse> list(@RequestParam(defaultValue = "ALL") String status) {
       TodoStatus todoStatus = TodoStatus.valueOf(status.toUpperCase());
       return service.findAll(todoStatus);
   }
   ```

2. Handle `IllegalArgumentException` from enum conversion in global exception handler (or validate before valueOf).

**Test**: `TodoControllerTest`:
   - Test `GET /api/todos?status=ACTIVE` returns only incomplete todos
   - Test `GET /api/todos?status=COMPLETED` returns only completed todos
   - Test `GET /api/todos?status=ALL` returns all todos
   - Test `GET /api/todos` (no param) defaults to ALL
   - Test invalid status (e.g., `?status=INVALID`) returns 400

---

### **Task 3: Frontend - Update API client (AC-08)**
**Files**: `src/api/todos.js`

1. Modify `listTodos` function to accept optional `status` parameter:
   ```javascript
   export async function listTodos(status = 'ALL', options = {}) {
     const params = new URLSearchParams();
     if (status !== 'ALL') params.append('status', status);
     const url = `/api/todos${params.toString() ? '?' + params : ''}`;
     return api.get(url, options);
   }
   ```

---

### **Task 4: Frontend - Add filter state and UI (AC-01, AC-02, AC-03, AC-04)**
**Files**: `src/App.jsx`

1. Add filter state to component:
   ```javascript
   const [filter, setFilter] = useState('ALL'); // 'ALL', 'ACTIVE', 'COMPLETED'
   ```

2. Add filter button group (before todo list):
   ```jsx
   <div className="filter-buttons">
     {['ALL', 'ACTIVE', 'COMPLETED'].map((status) => (
       <button
         key={status}
         onClick={() => setFilter(status)}
         className={filter === status ? 'active' : ''}
         disabled={status !== 'ready'}
       >
         {status}
       </button>
     ))}
   </div>
   ```

3. Add CSS classes for active button styling.

**Maps to AC**: AC-01, AC-02, AC-03, AC-04, AC-10 (session-only state)

---

### **Task 5: Frontend - Apply filter to list (AC-02, AC-03, AC-04)**
**Files**: `src/App.jsx`

1. Update the `listTodos` call to include filter:
   ```javascript
   useEffect(() => {
     // ... existing code ...
     listTodos(filter, { signal: controller.signal })
       .then(todoList => { setTodos(todoList); /* ... */ })
       // ...
   }, [filter]); // Re-fetch when filter changes
   ```

2. Remove client-side filtering; rely on backend filtering for consistency.

**Maps to AC**: AC-02, AC-03, AC-04, AC-08

---

### **Task 6: Frontend - Update remaining count (AC-05)**
**Files**: `src/App.jsx`

1. Calculate remaining count from the **currently displayed todos** (filtered list):
   ```javascript
   const remaining = todos.filter((t) => !t.completed).length;
   ```

2. This already works correctly if todos are fetched with the filter applied; no logic change needed—just ensure the todos array only contains filtered results.

**Maps to AC**: AC-05

---

### **Task 7: Frontend - Handle create/update/delete with filter (AC-06, AC-07)**
**Files**: `src/App.jsx`

1. **On create**: Fetch with current filter or refresh the list:
   ```javascript
   const todo = await createTodo(text);
   // Option A: Re-fetch with current filter
   const updated = await listTodos(filter);
   setTodos(updated);
   
   // Option B: Add to list if it matches filter
   if (filter === 'ALL' || (filter === 'ACTIVE' && !todo.completed)) {
     setTodos((current) => [...current, todo]);
   }
   ```

2. **On update (toggle)**: Remove from list if no longer matches filter:
   ```javascript
   const updated = await updateTodo(todo.id, { completed: !todo.completed });
   if (filter === 'ALL' || 
       (filter === 'ACTIVE' && !updated.completed) ||
       (filter === 'COMPLETED' && updated.completed)) {
     setTodos((current) => current.map((t) => t.id === updated.id ? updated : t));
   } else {
     // Filter no longer matches; remove from list
     setTodos((current) => current.filter((t) => t.id !== updated.id));
   }
   ```

3. **On delete**: Remove from list (always works):
   ```javascript
   await deleteTodo(todo.id);
   setTodos((current) => current.filter((t) => t.id !== todo.id));
   ```

**Maps to AC**: AC-06, AC-07

---

### **Task 8: Frontend - Filter-aware empty state (AC-09)**
**Files**: `src/App.jsx`

1. Add conditional messaging:
   ```javascript
   const getEmptyMessage = () => {
     if (filter === 'ACTIVE') return 'No active todos. Great job!';
     if (filter === 'COMPLETED') return 'No completed todos yet.';
     return 'Nothing here yet. Add your first todo.';
   };
   ```

2. Display in JSX:
   ```jsx
   {status === 'ready' && todos.length === 0 && (
     <p className="muted">{getEmptyMessage()}</p>
   )}
   ```

**Maps to AC**: AC-09

---

## Test strategy and risks

### Backend Tests (`backend/src/test/java/...`)

**Unit Tests** (`TodoServiceTest.java`):
- ✅ `findAll(ACTIVE)` returns only todos with `completed=false`
- ✅ `findAll(COMPLETED)` returns only todos with `completed=true`
- ✅ `findAll(ALL)` returns all todos
- ✅ Empty results for each status when no matching todos exist

**Integration Tests** (`TodoControllerTest.java`):
- ✅ `GET /api/todos?status=ACTIVE` returns 200 with filtered list
- ✅ `GET /api/todos?status=COMPLETED` returns 200 with filtered list
- ✅ `GET /api/todos?status=ALL` returns 200 with all todos
- ✅ `GET /api/todos` (no param) defaults to ALL (backward compatible)
- ✅ `GET /api/todos?status=INVALID` returns 400 Bad Request with message
- ✅ `GET /api/todos?status=invalid` (case-sensitive) returns 400
- ✅ Create, update, and delete still work with active filter
- ✅ Remaining count in response (if applicable)

**Run**: `./mvnw verify`

---

### Frontend Tests (`frontend/src/__tests__/...`) *(optional, low priority)*

**Component Tests** (`App.test.jsx`):
- ✅ Filter buttons are rendered
- ✅ Clicking "ACTIVE" filters the list
- ✅ Clicking "COMPLETED" filters the list
- ✅ Clicking "ALL" shows all todos
- ✅ Remaining count updates when filter changes
- ✅ Empty message changes per filter
- ✅ Creating a todo on "ACTIVE" filter shows it; on "COMPLETED" hides it
- ✅ Toggling a todo removes it from "ACTIVE" filter
- ✅ Filter persists within session but not across reload (manual test)

**Run**: `npm run test` (if test runner is configured)

---

### Risks and Mitigations

| Risk | Mitigation |
|------|-----------|
| **Case sensitivity of status param** | Validate early; convert to uppercase; document in API schema |
| **Filter state lost on reload** | Expected behavior (session-only); document clearly |
| **Race condition between filter change and API response** | Use `AbortController` with filter dependency; latest response wins |
| **Large dataset performance** | Backend can apply server-side filtering; consider index on `completed` |
| **Backward compatibility** | Default `status=ALL` if param omitted; existing clients work without changes |
| **Remaining count incorrect if stale data** | Re-fetch on each filter change; count is calculated from returned list |

---

## Rollback Plan

### If backend needs rollback:
1. Remove `status` parameter handling from `TodoController.list()`
2. Remove filtering logic from `TodoService`
3. Remove repository method if added
4. Clients will get 400 Bad Request if they send `?status=` → update clients first

### If frontend needs rollback:
1. Remove filter button UI
2. Remove `filter` state from App
3. Revert `listTodos` calls to remove `status` param
4. Backend continues to work; API calls without param return all todos

### No data rollback needed; no schema changes.

---

## Git workflow

- **Backend branch**: `feature/todo-status-filter-backend`
- **Frontend branch**: `feature/todo-status-filter-frontend`
- **PRs**: Create separate PRs for backend and frontend, referencing US-1
- **CI checks**: Both must pass before merge (Backend: build+test, Frontend: lint+build)
