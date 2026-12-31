import { test, expect } from '@playwright/test';

async function resetTodos(request) {
  const response = await request.get('/api/todos');
  for (const todo of await response.json()) {
    await request.delete(`/api/todos/${todo.id}`);
  }
}

async function addTodo(page, title, color) {
  await page.getByLabel('New todo', { exact: true }).fill(title);
  if (color) await page.getByLabel('Color for new todo').selectOption(color);
  await page.getByRole('button', { name: 'Add' }).click();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
}

test.describe('Todo colors', () => {
  test.beforeEach(async ({ page, request }) => {
    await resetTodos(request);
    await page.goto('/');
    await expect(page.getByLabel('New todo', { exact: true })).toBeEnabled();
  });

  test('AC-19.13 adding a todo with green shows it with a green swatch', async ({ page }) => {
    await addTodo(page, 'Green task', 'green');
    await expect(page.getByRole('img', { name: 'Color: green' })).toBeVisible();
  });

  test('AC-19.14 adding a todo without a color shows the neutral swatch', async ({ page }) => {
    await addTodo(page, 'Plain task');
    await expect(page.getByRole('img', { name: 'No color' })).toBeVisible();
  });

  test('AC-19.15 an orange todo still shows its orange swatch after reload', async ({ page }) => {
    await addTodo(page, 'Orange task', 'orange');
    await page.reload();
    await expect(page.getByRole('img', { name: 'Color: orange' })).toBeVisible();
  });

  test('AC-19.16 changing a todo color to yellow persists after reload', async ({ page }) => {
    await addTodo(page, 'Recolor me');
    await page.getByLabel('Color of "Recolor me"').selectOption('yellow');
    await expect(page.getByRole('img', { name: 'Color: yellow' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('img', { name: 'Color: yellow' })).toBeVisible();
  });

  test('AC-19.17 choosing the no-color option returns the todo to the neutral swatch', async ({ page }) => {
    await addTodo(page, 'Clear me', 'yellow');
    await page.getByLabel('Color of "Clear me"').selectOption('none');
    await expect(page.getByRole('img', { name: 'No color' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Color: yellow' })).toHaveCount(0);
  });

  test('AC-19.18 a rejected color change shows an error and keeps the previous color', async ({ page }) => {
    await addTodo(page, 'Fails to recolor', 'red');
    await page.route('**/api/todos/*', (route) => {
      if (route.request().method() !== 'PATCH') return route.continue();
      return route.fulfill({
        status: 400,
        contentType: 'application/problem+json',
        body: JSON.stringify({
          title: 'Bad Request',
          status: 400,
          detail: 'Validation failed',
          errors: { color: 'must be one of red, orange, yellow, green, blue, purple, or none' },
        }),
      });
    });
    await page.getByLabel('Color of "Fails to recolor"').selectOption('blue');
    await expect(page.getByRole('alert')).toContainText('must be one of');
    await expect(page.getByRole('img', { name: 'Color: red' })).toBeVisible();
  });

  test('AC-19.19 red color filter with ACTIVE status lists only the active red todo', async ({ page }) => {
    await addTodo(page, 'Active red', 'red');
    await addTodo(page, 'Done red', 'red');
    await page.getByRole('checkbox', { name: 'Done red' }).click();
    await expect(page.getByRole('checkbox', { name: 'Done red' })).toBeChecked();
    await page.getByLabel('Filter by color').selectOption('red');
    await page.getByRole('button', { name: 'ACTIVE', exact: true }).click();
    await expect(page.getByText('Active red', { exact: true })).toBeVisible();
    await expect(page.getByText('Done red', { exact: true })).toHaveCount(0);
  });

  test('AC-19.20 blue color filter switched to COMPLETED lists only completed blue todos', async ({ page }) => {
    await addTodo(page, 'Blue done', 'blue');
    await addTodo(page, 'Blue open', 'blue');
    await page.getByRole('checkbox', { name: 'Blue done' }).click();
    await expect(page.getByRole('checkbox', { name: 'Blue done' })).toBeChecked();
    await page.getByLabel('Filter by color').selectOption('blue');
    await page.getByRole('button', { name: 'COMPLETED', exact: true }).click();
    await expect(page.getByText('Blue done', { exact: true })).toBeVisible();
    await expect(page.getByText('Blue open', { exact: true })).toHaveCount(0);
  });

  test('AC-19.21 All colors filter lists todos of every color for the chosen status', async ({ page }) => {
    await addTodo(page, 'Red done', 'red');
    await addTodo(page, 'Blue done', 'blue');
    await page.getByRole('checkbox', { name: 'Red done' }).click();
    await expect(page.getByRole('checkbox', { name: 'Red done' })).toBeChecked();
    await page.getByRole('checkbox', { name: 'Blue done' }).click();
    await expect(page.getByRole('checkbox', { name: 'Blue done' })).toBeChecked();
    await expect(page.getByLabel('Filter by color')).toHaveValue('ALL');
    await page.getByRole('button', { name: 'COMPLETED', exact: true }).click();
    await expect(page.getByText('Red done', { exact: true })).toBeVisible();
    await expect(page.getByText('Blue done', { exact: true })).toBeVisible();
  });

  test('AC-19.22 No color filter lists only todos without a color', async ({ page }) => {
    await addTodo(page, 'Colored', 'blue');
    // The add form retains the previous color until the user changes it.
    await page.getByLabel('Color for new todo').selectOption({ label: 'No color' });
    await addTodo(page, 'Plain');
    await expect(page.getByLabel('Color of "Colored"')).toHaveValue('blue');
    await expect(page.getByLabel('Color of "Plain"').locator('option:checked')).toHaveText('No color');
    await page.getByLabel('Filter by color').selectOption({ label: 'No color' });
    await expect(page.getByText('Colored', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Plain', { exact: true })).toBeVisible();
  });
});
