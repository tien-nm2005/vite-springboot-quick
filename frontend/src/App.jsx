import { useEffect, useState } from 'react';
import { createTodo, deleteTodo, getHello, listTodos, updateTodo } from './api/todos.js';

const COLOR_OPTIONS = [
  { value: 'red', label: 'Red' },
  { value: 'orange', label: 'Orange' },
  { value: 'yellow', label: 'Yellow' },
  { value: 'green', label: 'Green' },
  { value: 'blue', label: 'Blue' },
  { value: 'purple', label: 'Purple' },
];
// Sent to the backend to clear a todo's color, and used by the color filter to select todos without one.
const NO_COLOR = 'none';

// Whether a todo belongs in the list for the current status, color and title-search filters.
function matchesFilters(todo, status, color, search) {
  const statusMatches = status === 'ALL' || (status === 'ACTIVE' ? !todo.completed : todo.completed);
  const colorMatches = color === 'ALL' || (color === NO_COLOR ? !todo.color : todo.color === color);
  const searchMatches = !search || todo.title.toLowerCase().includes(search.toLowerCase());
  return statusMatches && colorMatches && searchMatches;
}

function App() {
  const [hello, setHello] = useState(null);
  const [todos, setTodos] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [colorFilter, setColorFilter] = useState('ALL');
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState(''); // debounced copy of searchInput that drives fetches
  const [status, setStatus] = useState('loading'); // loading | ready | offline
  const [title, setTitle] = useState('');
  const [newColor, setNewColor] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearchQuery(searchInput), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      getHello({ signal: controller.signal }),
      listTodos(filter, colorFilter, searchQuery, { signal: controller.signal }),
    ])
      .then(([helloResponse, todoList]) => {
        setHello(helloResponse);
        setTodos(todoList);
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setStatus('offline');
      });
    return () => controller.abort();
  }, [filter, colorFilter, searchQuery]);

  async function run(action) {
    setError('');
    try {
      await action();
    } catch (err) {
      setError(Object.values(err.errors ?? {})[0] ?? err.message);
    }
  }

  const handleAdd = (event) => {
    event.preventDefault();
    if (adding) return;
    const text = title;
    const color = newColor || null;
    setAdding(true);
    setTitle(''); // clear right away so the user can keep typing
    run(async () => {
      try {
        const todo = await createTodo(text, color);
        if (matchesFilters(todo, filter, colorFilter, searchQuery)) {
          setTodos((current) => [...current, todo]);
        }
      } catch (err) {
        setTitle((current) => current || text); // give the text back if saving failed
        throw err;
      }
    }).finally(() => setAdding(false));
  };

  const applyUpdate = (updated) => {
    if (matchesFilters(updated, filter, colorFilter, searchQuery)) {
      setTodos((current) => current.map((t) => (t.id === updated.id ? updated : t)));
    } else {
      setTodos((current) => current.filter((t) => t.id !== updated.id));
    }
  };

  const handleToggle = (todo) =>
    run(async () => {
      applyUpdate(await updateTodo(todo.id, { completed: !todo.completed }));
    });

  const handleColorChange = (todo, color) =>
    run(async () => {
      applyUpdate(await updateTodo(todo.id, { color }));
    });

  const handleDelete = (todo) =>
    run(async () => {
      await deleteTodo(todo.id);
      setTodos((current) => current.filter((t) => t.id !== todo.id));
    });

  const remaining = todos.filter((t) => !t.completed).length;

  const getEmptyMessage = () => {
    if (searchQuery.trim()) return `No todos match "${searchQuery.trim()}".`;
    if (filter === 'ACTIVE') return 'No active todos. Great job!';
    if (filter === 'COMPLETED') return 'No completed todos yet.';
    return 'Nothing here yet. Add your first todo.';
  };

  return (
    <main className="container">
      <header>
        <h1>Vite + Spring Boot</h1>
        <p className={`status status--${status}`}>
          {status === 'loading' && 'Connecting to backend…'}
          {status === 'ready' && hello?.message}
          {status === 'offline' && (
            <>
              Backend unreachable. Start it with <code>./mvnw spring-boot:run</code> in <code>backend/</code>.
            </>
          )}
        </p>
      </header>

      <section className="card" aria-labelledby="todos-heading">
        <h2 id="todos-heading">Todos</h2>
        <p className="muted">
          Example CRUD feature: React → <code>/api/todos</code> → Spring Boot → JPA.
        </p>

        <form className="add-form" onSubmit={handleAdd}>
          <label htmlFor="new-todo" className="visually-hidden">
            New todo
          </label>
          <input
            id="new-todo"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="What needs doing?"
            maxLength={200}
            disabled={status !== 'ready'}
          />
          <select
            aria-label="Color for new todo"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            disabled={status !== 'ready'}
          >
            <option value="">No color</option>
            {COLOR_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="submit" disabled={status !== 'ready' || adding || !title.trim()}>
            Add
          </button>
        </form>

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}

        <input
          type="search"
          aria-label="Search todos by title"
          placeholder="Search by title"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          disabled={status !== 'ready'}
        />

        <div className="filter-buttons">
          {['ALL', 'ACTIVE', 'COMPLETED'].map((filterOption) => (
            <button
              key={filterOption}
              onClick={() => setFilter(filterOption)}
              className={filter === filterOption ? 'active' : ''}
              disabled={status !== 'ready'}
            >
              {filterOption}
            </button>
          ))}
          <select
            aria-label="Filter by color"
            value={colorFilter}
            onChange={(e) => setColorFilter(e.target.value)}
            disabled={status !== 'ready'}
          >
            <option value="ALL">All colors</option>
            <option value={NO_COLOR}>No color</option>
            {COLOR_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {status === 'ready' && todos.length === 0 && <p className="muted">{getEmptyMessage()}</p>}

        <ul className="todo-list">
          {todos.map((todo) => (
            <li key={todo.id} className={todo.completed ? 'done' : undefined}>
              <label>
                <input type="checkbox" checked={todo.completed} onChange={() => handleToggle(todo)} />
                <span
                  className={`swatch swatch--${todo.color ?? 'none'}`}
                  role="img"
                  aria-label={todo.color ? `Color: ${todo.color}` : 'No color'}
                />
                <span>{todo.title}</span>
              </label>
              <div className="todo-actions">
                <select
                  aria-label={`Color of "${todo.title}"`}
                  value={todo.color ?? NO_COLOR}
                  onChange={(e) => handleColorChange(todo, e.target.value)}
                >
                  <option value={NO_COLOR}>No color</option>
                  {COLOR_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <button className="ghost" onClick={() => handleDelete(todo)} aria-label={`Delete "${todo.title}"`}>
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>

        {todos.length > 0 && (
          <p className="muted small">
            {remaining} of {todos.length} remaining
          </p>
        )}
      </section>
    </main>
  );
}

export default App;
