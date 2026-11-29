import { expect, test, type APIRequestContext } from "@playwright/test";
import { apiAs, freeLocations, loginViaUi, mapCounts, removePallet, seedPallet, uniqueIds } from "./helpers";

let tech: APIRequestContext;
let auditor: APIRequestContext;
let admin: APIRequestContext;

test.beforeAll(async () => {
  tech = await apiAs("technician");
  auditor = await apiAs("auditor");
  admin = await apiAs("admin");
});
test.afterAll(async () => { await Promise.all([tech.dispose(), auditor.dispose(), admin.dispose()]); });

test.describe("auditor is read-only", () => {
  test("can inspect a pallet but has no load or unload controls", async ({ page }) => {
    const location = (await freeLocations(tech)).at(-1)!;
    const pallet = await seedPallet(tech, location);
    try {
      await loginViaUi(page, "auditor");
      await expect(page.getByRole("button", { name: "Load pallet" })).toHaveCount(0);

      await page.getByTestId(`cell-${location}`).click();
      await expect(page.getByTestId("pallet-details")).toContainText(pallet.pallet_number);
      await expect(page.getByTestId("pallet-details")).toContainText(pallet.barcode);
      await expect(page.getByRole("button", { name: "Unload pallet" })).toHaveCount(0);
      await expect(page.getByText("read-only access")).toBeVisible();
    } finally {
      await removePallet(tech, location);
    }
  });

  test("the API refuses auditor stock operations and user administration", async () => {
    const location = (await freeLocations(tech)).at(-1)!;
    const before = await mapCounts(tech);
    const ids = uniqueIds("AUD");

    const load = await auditor.post("/api/warehouse/load/", { data: { ...ids, product_name: "x", quantity: 1, location } });
    expect(load.status()).toBe(403);

    const pallet = await seedPallet(tech, location);
    try {
      const unload = await auditor.post(`/api/warehouse/locations/${location}/unload/`, { data: {} });
      expect(unload.status()).toBe(403);
      expect((await auditor.get("/api/users/")).status()).toBe(403);
      expect((await mapCounts(tech)).occupied).toBe(before.occupied + 1); // only our own seed pallet
      expect(pallet.location).toBe(location);
    } finally {
      await removePallet(tech, location);
    }
  });
});

test.describe("technician boundaries", () => {
  test("has no dashboard or user admin in the UI and sees access denied by URL", async ({ page }) => {
    await loginViaUi(page, "technician");
    const nav = page.getByRole("navigation", { name: "Main", exact: true });
    await expect(nav.getByRole("link", { name: "Warehouse map" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Shuttle" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveCount(0);
    await expect(nav.getByRole("link", { name: "Users" })).toHaveCount(0);

    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await page.goto("/users");
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
  });

  test("the API refuses technician access to the dashboard and users", async () => {
    expect((await tech.get("/api/dashboard/summary/")).status()).toBe(403);
    expect((await tech.get("/api/dashboard/history/")).status()).toBe(403);
    expect((await tech.get("/api/users/")).status()).toBe(403);
  });

  test("unauthenticated API calls are rejected", async ({ playwright }) => {
    const anonymous = await playwright.request.newContext({ baseURL: process.env.API_BASE_URL || "http://127.0.0.1:8000" });
    expect((await anonymous.get("/api/warehouse/map/")).status()).toBe(401);
    expect((await anonymous.post("/api/warehouse/load/", { data: {} })).status()).toBe(401);
    expect((await anonymous.get("/health/")).status()).toBe(200);
    await anonymous.dispose();
  });
});

test("admin sees every area and can load pallets", async ({ page }) => {
  await loginViaUi(page, "admin");
  const nav = page.getByRole("navigation", { name: "Main", exact: true });
  for (const name of ["Warehouse map", "Shuttle", "Dashboard", "Users"]) {
    await expect(nav.getByRole("link", { name })).toBeVisible();
  }
  await expect(page.getByRole("button", { name: "Load pallet", exact: true })).toBeVisible();
});
