import { defineConfig, devices } from '@playwright/test';

// Isolated stack for E2E runs: a dedicated backend port with in-memory H2 and a separate Vite port.
const BACKEND_PORT = 8091;
const FRONTEND_PORT = 5191;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${FRONTEND_PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: './mvnw spring-boot:run',
      cwd: '../backend',
      url: `http://localhost:${BACKEND_PORT}/actuator/health`,
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        PORT: String(BACKEND_PORT),
        DB_URL: 'jdbc:h2:mem:e2e;DB_CLOSE_DELAY=-1',
        // Browser POSTs carry the E2E Vite origin; without it Spring CORS rejects them with 403.
        CORS_ALLOWED_ORIGINS: `http://localhost:${FRONTEND_PORT}`,
      },
    },
    {
      command: `npx vite --port ${FRONTEND_PORT} --strictPort`,
      url: `http://localhost:${FRONTEND_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        VITE_PROXY_TARGET: `http://localhost:${BACKEND_PORT}`,
      },
    },
  ],
});
