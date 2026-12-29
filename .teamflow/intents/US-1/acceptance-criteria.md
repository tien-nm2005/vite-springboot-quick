# US-1 Filter todos by status

## Original requirement and business rules

The user wants to filter the todo list by status to focus on active or completed work. The UI should display filter buttons (All, Active, Completed) and show only todos matching the selected filter. The filter state must persist during the session and reflect the actual state from the backend.

The backend `GET /api/todos` endpoint should support an optional `status` query parameter (`ALL`, `ACTIVE`, `COMPLETED`) to filter todos on the server side. If no status is provided, all todos are returned (backward compatible).

## Acceptance criteria (AC-01, Given / When / Then)

### AC-01: Filter button group is displayed
**Given** the user is on the todos page  
**When** the todos list is loaded  
**Then** the UI displays three filter buttons: "All", "Active", and "Completed"  
**And** "All" is selected by default  

### AC-02: Filter "All" shows all todos
**Given** todos with both completed and active items exist  
**When** the user clicks the "All" filter button  
**Then** all todos are displayed in the list  
**And** the button remains visually highlighted as active  

### AC-03: Filter "Active" shows only incomplete todos
**Given** todos with both completed and active items exist  
**When** the user clicks the "Active" filter button  
**Then** only incomplete todos are displayed (where `completed === false`)  
**And** the button remains visually highlighted as active  

### AC-04: Filter "Completed" shows only completed todos
**Given** todos with both completed and active items exist  
**When** the user clicks the "Completed" filter button  
**Then** only completed todos are displayed (where `completed === true`)  
**And** the button remains visually highlighted as active  

### AC-05: Remaining count reflects filtered view
**Given** the user has selected a specific filter  
**When** todos are displayed  
**Then** the remaining todo count (`X of Y remaining`) shows only incomplete todos within the **filtered** set, not all incomplete todos  
**Example:** 1 active, 2 completed. If filter="Completed" and user completes the active one, count should be "0 of 2 remaining" (not "2 of 3")  

### AC-06: Adding a todo maintains filter
**Given** the user is viewing a filtered list (not "All")  
**When** a new todo is created with status=incomplete  
**Then** the new todo appears in the list if the current filter would include it  
**And** if the new todo doesn't match the filter, the list updates but doesn't show the new item  
**Example:** If filter="Completed", new active todo is not shown; if filter="Active", it is shown  

### AC-07: Toggling completion updates filtered view
**Given** the user is viewing the "Active" filter  
**When** an active todo is marked complete  
**Then** that todo is immediately removed from the filtered list  
**And** the remaining count is updated  

### AC-08: Backend supports status query parameter
**Given** the client calls `GET /api/todos?status=ACTIVE`  
**When** the request is processed  
**Then** only incomplete todos are returned  
**And** `GET /api/todos?status=COMPLETED` returns only completed todos  
**And** `GET /api/todos?status=ALL` or `GET /api/todos` (no param) returns all todos  

### AC-09: Empty state message is filtered-aware
**Given** no todos match the current filter  
**When** the filtered list is empty  
**Then** an appropriate message is displayed  
**Examples:**  
  - Filter="Active": "No active todos. Great job!"  
  - Filter="Completed": "No completed todos yet."  
  - Filter="All": "Nothing here yet. Add your first todo."  

### AC-10: Filter persists session state (frontend)
**Given** the user selects a filter and navigates within the page  
**When** todos are refetched or updated (e.g., add/delete/toggle)  
**Then** the same filter remains active until explicitly changed  
**And** filter does **not** survive page reload (session-only, no localStorage)  

## Edge cases, test scenarios and exclusions

### Edge cases
- **Empty list in any filter:** App should show a contextual empty-state message, not crash.
- **Filter toggle while API is loading:** Requests should be independent; latest response wins.
- **Concurrent updates:** If backend changes (e.g., from another client), next fetch applies the current filter correctly.
- **Very long todo list:** Filtering should be responsive (consider server-side filtering for large datasets—backend already supports it).

### Exclusions (out of scope)
- Persistence across page reloads (localStorage/session storage)
- Keyboard shortcuts for filter selection
- Filter animation/transitions
- Combining multiple filters (OR/AND logic)
- Sorting within a filter
- Search within a filter
