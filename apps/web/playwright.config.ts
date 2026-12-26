import { defineConfig, devices } from "@playwright/test";

const PUERTO = 3100;
const url = `http://localhost:${PUERTO}`;

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: url, channel: "chrome", trace: "retain-on-failure" },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "pc", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: `pnpm build && pnpm start --port ${PUERTO}`,
    url,
    timeout: 180_000,
    reuseExistingServer: false,
    // Valores ficticios: esta prueba no se conecta a ninguna base.
    env: {
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "publica-ficticia",
      NEXT_PUBLIC_APP_URL: url,
      SUPABASE_SECRET_KEY: "secreta-ficticia",
    },
  },
});
