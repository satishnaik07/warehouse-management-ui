import { expect, request as playwrightRequest, test, type APIRequestContext } from "@playwright/test";
import { API_BASE_URL, apiAs, loginViaUi } from "./helpers";

const PASSWORD = "Wh-test-pass-1";
const NEW_PASSWORD = "Wh-reset-pass-2";
let admin: APIRequestContext;

test.beforeAll(async () => { admin = await apiAs("admin"); });
test.afterAll(async () => { await admin.dispose(); });

async function tryLogin(username: string, password: string) {
  const anonymous = await playwrightRequest.newContext({ baseURL: API_BASE_URL });
  const response = await anonymous.post("/api/auth/login/", { data: { username, password } });
  await anonymous.dispose();
  return response.status();
}

function newUsername() {
  return `pw_${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

test("admin creates a user, changes the role, resets the password and removes then restores access", async ({ page }) => {
  const username = newUsername();
  await loginViaUi(page, "admin");
  await page.getByRole("navigation", { name: "Main", exact: true }).getByRole("link", { name: "Users" }).click();
  await expect(page.getByRole("heading", { name: "User management" })).toBeVisible();

  // Create
  await page.getByRole("button", { name: "Add user" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Username").fill(username);
  await dialog.getByLabel("Password").fill(PASSWORD);
  await dialog.getByLabel("Role").selectOption("technician");
  await dialog.getByRole("button", { name: "Create user" }).click();
  await expect(page.getByRole("status")).toContainText(`User ${username} created`);
  const row = page.getByTestId(`user-row-${username}`);
  await expect(row).toContainText("Active");
  expect(await tryLogin(username, PASSWORD)).toBe(200);

  // Change role
  await row.getByLabel(`Role for ${username}`).selectOption("auditor");
  await expect(page.getByRole("status").last()).toContainText(`${username} is now Auditor`);
  const users = await (await admin.get("/api/users/")).json();
  expect(users.find((u: { username: string }) => u.username === username).role).toBe("auditor");

  // Reset password
  await row.getByRole("button", { name: `Reset password for ${username}` }).click();
  await page.getByRole("dialog").getByLabel("New password").fill(NEW_PASSWORD);
  await page.getByRole("dialog").getByRole("button", { name: "Set password" }).click();
  await expect(page.getByRole("status").last()).toContainText(`Password updated for ${username}`);
  expect(await tryLogin(username, PASSWORD)).toBe(401);
  expect(await tryLogin(username, NEW_PASSWORD)).toBe(200);

  // Remove access (with confirmation)
  await row.getByRole("button", { name: `Remove access for ${username}` }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove access" }).click();
  await expect(row).toContainText("Access removed");
  expect(await tryLogin(username, NEW_PASSWORD)).toBe(401);

  // Restore
  await row.getByRole("button", { name: `Restore access for ${username}` }).click();
  await expect(row).toContainText("Active");
  expect(await tryLogin(username, NEW_PASSWORD)).toBe(200);
});

test("the form reports a weak password and a duplicate username", async ({ page }) => {
  await loginViaUi(page, "admin");
  await page.goto("/users");
  await page.getByRole("button", { name: "Add user" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Username").fill(newUsername());
  await dialog.getByLabel("Password").fill("123");
  await dialog.getByRole("button", { name: "Create user" }).click();
  await expect(dialog.getByText(/too short|too common|entirely numeric/i).first()).toBeVisible();

  await dialog.getByLabel("Username").fill("demo_technician");
  await dialog.getByLabel("Password").fill(PASSWORD);
  await dialog.getByRole("button", { name: "Create user" }).click();
  await expect(dialog.getByText(/already exists/i)).toBeVisible();
});

test("administrator accounts are protected from removal, in the UI and the API", async ({ page }) => {
  await loginViaUi(page, "admin");
  await page.goto("/users");
  const adminRow = page.locator("tr", { hasText: "Admin" }).first();
  await expect(adminRow).toContainText("Protected account");
  const users = await (await admin.get("/api/users/")).json();
  const adminUser = users.find((u: { role: string }) => u.role === "admin");
  expect((await admin.delete(`/api/users/${adminUser.id}/`)).status()).toBe(403);
});

test("a user whose access is removed is locked out of an open session", async ({ page }) => {
  const username = newUsername();
  const created = await admin.post("/api/users/", { data: { username, password: PASSWORD, role: "technician" } });
  expect(created.status()).toBe(201);
  const { id } = await created.json();

  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByTestId("current-user")).toHaveText(username);

  expect((await admin.delete(`/api/users/${id}/`)).status()).toBe(200);
  // The map polls every few seconds; the next poll is rejected and the session ends.
  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });
});
