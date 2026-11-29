import { expect, test } from "@playwright/test";
import { apiAs, loginViaUi, type RoleName } from "./helpers";

for (const role of ["admin", "auditor", "technician"] as RoleName[]) {
  test(`${role} can view the shuttle status stored in the database`, async ({ page }) => {
    const api = await apiAs(role);
    const shuttle = await (await api.get("/api/shuttle/")).json();
    await api.dispose();

    await loginViaUi(page, role);
    await page.getByRole("navigation", { name: "Main", exact: true }).getByRole("link", { name: "Shuttle" }).click();
    await expect(page.getByTestId("shuttle-id")).toHaveText(shuttle.identifier);
    await expect(page.getByTestId("shuttle-status")).toHaveText(shuttle.status_label);
    await expect(page.getByTestId("shuttle-battery")).toHaveText(`${shuttle.battery_percent}%`);
    await expect(page.getByRole("progressbar", { name: "Battery level" })).toHaveAttribute("aria-valuenow", String(shuttle.battery_percent));
  });
}
