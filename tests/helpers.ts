import { expect, request as playwrightRequest, type APIRequestContext, type Page } from "@playwright/test";

export const API_BASE_URL = (process.env.API_BASE_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");

export type RoleName = "admin" | "auditor" | "technician";

/** Demo credentials come from the environment, never from the repository. */
export function credentials(role: RoleName) {
  const prefix = `EVAL_${role.toUpperCase()}`;
  const username = process.env[`${prefix}_USERNAME`] || `demo_${role}`;
  const password = process.env[`${prefix}_PASSWORD`];
  if (!password) throw new Error(`${prefix}_PASSWORD is not set. Export the demo passwords before running the tests.`);
  return { username, password };
}

export async function loginViaUi(page: Page, role: RoleName) {
  const { username, password } = credentials(role);
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByTestId("current-user")).toHaveText(username);
}

export async function apiLogin(username: string, password: string): Promise<{ api: APIRequestContext; token: string }> {
  const api = await playwrightRequest.newContext({ baseURL: API_BASE_URL });
  const response = await api.post("/api/auth/login/", { data: { username, password } });
  expect(response.status(), `API login for ${username}`).toBe(200);
  const { access } = await response.json();
  await api.dispose();
  const authed = await playwrightRequest.newContext({
    baseURL: API_BASE_URL,
    extraHTTPHeaders: { Authorization: `Bearer ${access}` },
  });
  return { api: authed, token: access };
}

export async function apiAs(role: RoleName) {
  const { username, password } = credentials(role);
  return (await apiLogin(username, password)).api;
}

let counter = 0;
/** Unique per run so repeated runs never collide on pallet number or barcode. */
export function uniqueIds(label = "T") {
  counter += 1;
  const stamp = `${Date.now().toString(36)}${counter}`.toUpperCase();
  return { pallet_number: `${label}-${stamp}`, barcode: `BC${stamp}`.replace(/[^A-Z0-9]/g, "") };
}

export async function freeLocations(api: APIRequestContext): Promise<string[]> {
  const body = await (await api.get("/api/warehouse/map/")).json();
  return body.locations.filter((l: { status: string }) => l.status === "free").map((l: { code: string }) => l.code);
}

export async function mapCounts(api: APIRequestContext) {
  return (await (await api.get("/api/warehouse/map/")).json()).counts as { total: number; occupied: number; free: number };
}

/** Load a pallet straight through the API (test set-up). Returns what was created. */
export async function seedPallet(api: APIRequestContext, location?: string, overrides: Record<string, unknown> = {}) {
  const target = location ?? (await freeLocations(api))[0];
  const ids = uniqueIds("SEED");
  const payload = { ...ids, product_name: "Test widgets", quantity: 12, location: target, ...overrides };
  const response = await api.post("/api/warehouse/load/", { data: payload });
  expect(response.status(), await response.text()).toBe(201);
  return payload as { pallet_number: string; barcode: string; product_name: string; quantity: number; location: string };
}

/** Best-effort clean-up so the shared warehouse is left as it was found. */
export async function removePallet(api: APIRequestContext, location: string) {
  await api.post(`/api/warehouse/locations/${location}/unload/`, { data: {} });
}
