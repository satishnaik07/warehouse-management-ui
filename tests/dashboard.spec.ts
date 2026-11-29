import { expect, test } from "@playwright/test";
import { apiAs, freeLocations, loginViaUi, mapCounts, removePallet, seedPallet } from "./helpers";

for (const role of ["auditor", "admin"] as const) {
  test(`${role} dashboard shows live counts, a 7-day chart and pallet inspection data`, async ({ page }) => {
    const tech = await apiAs("technician");
    const location = (await freeLocations(tech)).at(-1)!;
    const pallet = await seedPallet(tech, location);
    try {
      const counts = await mapCounts(tech);
      await loginViaUi(page, role);
      await page.getByRole("navigation", { name: "Main", exact: true }).getByRole("link", { name: "Dashboard" }).click();

      await expect(page.getByTestId("stat-occupied")).toHaveText(String(counts.occupied));
      await expect(page.getByTestId("stat-free")).toHaveText(String(counts.free));
      await expect(page.getByTestId("stat-capacity")).toHaveText("24");
      await expect(page.getByTestId("stat-percent")).toHaveText(`${Math.round((1000 * counts.occupied) / 24) / 10}%`);

      await expect(page.getByRole("heading", { name: "Occupancy, last 7 days" })).toBeVisible();
      await expect(page.locator(".recharts-bar-rectangle").first()).toBeVisible();

      await page.getByText("View chart data as a table").click();
      const rows = page.locator("details table tbody tr");
      await expect(rows).toHaveCount(7);
      await expect(rows.last()).toContainText("Live now");

      await expect(page.getByTestId("pallet-table")).toContainText(pallet.pallet_number);
      await expect(page.getByTestId("movement-list")).toContainText(`Loaded ${pallet.pallet_number} to ${location}`);
    } finally {
      await removePallet(tech, location);
      await tech.dispose();
    }
  });
}

test("history endpoint returns seven days ending with a live value", async () => {
  const auditor = await apiAs("auditor");
  const body = await (await auditor.get("/api/dashboard/history/")).json();
  expect(body.points).toHaveLength(7);
  expect(body.points.at(-1).source).toBe("live");
  for (const p of body.points.filter((x: { source: string }) => x.source !== "missing")) {
    expect(p.occupied + p.free).toBe(24);
  }
  await auditor.dispose();
});
