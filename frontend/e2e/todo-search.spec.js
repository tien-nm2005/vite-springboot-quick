import { test, expect } from '@playwright/test';

async function resetTodos(request) {
  const response = await request.get('/api/todos');
  for (const todo of await response.json()) {
    await request.delete(`/api/todos/${todo.id}`);
  }
}

async function seedTodos(request, titles) {
  for (const title of titles) {
    await request.post('/api/todos', { data: { title } });
  }
}

const searchInput = (page) => page.getByLabel('Search todos by title', { exact: true });

test.describe('Todo title search', () => {
  test.beforeEach(async ({ page, request }) => {
    await resetTodos(request);
    await seedTodos(request, ['Alice', 'Bob', 'Charlie']);
    await page.goto('/');
    await expect(page.getByLabel('New todo', { exact: true })).toBeEnabled();
  });

  test('AC-17.4 typing in the search field stores the query value', async ({ page }) => {
    await searchInput(page).fill('alice');
    await expect(searchInput(page)).toHaveValue('alice');
  });

  test('AC-17.5 clearing the search field resets the query and shows all todos', async ({ page }) => {
    await searchInput(page).fill('ali');
    await expect(page.locator('.todo-list li')).toHaveCount(1);
    await searchInput(page).fill('');
    await expect(searchInput(page)).toHaveValue('');
    await expect(page.locator('.todo-list li')).toHaveCount(3);
  });

  test('AC-17.6 fetch runs only after typing pauses for 300ms', async ({ page }) => {
    const titleQueries = [];
    page.on('request', (request) => {
      const title = new URL(request.url()).searchParams.get('title');
      if (request.method() === 'GET' && title !== null) titleQueries.push(title);
    });

    await searchInput(page).pressSequentially('alice', { delay: 50 });
    await expect(page.locator('.todo-list li')).toHaveCount(1);

    expect(titleQueries).toEqual(['alice']);
  });

  test('AC-17.7 only the matching todos are displayed after a search', async ({ page }) => {
    await searchInput(page).fill('ali');
    await expect(page.locator('.todo-list li')).toHaveCount(1);
    await expect(page.locator('.todo-list')).toContainText('Alice');
    await expect(page.locator('.todo-list')).not.toContainText('Bob');
  });

  test('AC-17.8 a query with no matches shows an empty state message', async ({ page }) => {
    await searchInput(page).fill('xyz');
    await expect(page.locator('.todo-list li')).toHaveCount(0);
    await expect(page.getByText('No todos match "xyz".', { exact: true })).toBeVisible();
  });
});
