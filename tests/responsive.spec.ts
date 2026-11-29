import { expect, test } from "@playwright/test";
import { apiAs, freeLocations, loginViaUi, removePallet, seedPallet } from "./helpers";

test("the map is usable on a phone-sized screen", async ({ page }) => {
  const tech = await apiAs("technician");
  const location = (await freeLocations(tech)).at(-1)!;
  const pallet = await seedPallet(tech, location);
  try {
    await page.setViewportSize({ width: 375, height: 700 });
    await loginViaUi(page, "technician");

    await expect(page.locator("[data-testid^='cell-']")).toHaveCount(25);
    await expect(page.getByTestId("cell-A1")).toHaveAttribute("data-status", "transfer");

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);

    // Navigation moves to a bottom bar on small screens.
    await expect(page.getByRole("navigation", { name: "Main (mobile)" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main", exact: true })).toBeHidden();

    const cell = page.getByTestId(`cell-${location}`);
    const box = await cell.boundingBox();
    expect(box!.width).toBeGreaterThanOrEqual(44); // comfortable tap target
    await cell.click();
    await expect(page.getByTestId("pallet-details")).toContainText(pallet.pallet_number);
  } finally {
    await removePallet(tech, location);
    await tech.dispose();
  }
});

test("occupancy is not communicated by colour alone", async ({ page }) => {
  const tech = await apiAs("technician");
  const location = (await freeLocations(tech)).at(-1)!;
  await seedPallet(tech, location);
  try {
    await loginViaUi(page, "auditor");
    await expect(page.getByTestId(`cell-${location}`)).toContainText("Occupied");
    const free = (await freeLocations(tech))[0];
    await expect(page.getByTestId(`cell-${free}`)).toContainText("Free");
    await expect(page.getByTestId("cell-A1")).toContainText("Transfer");
    await expect(page.getByRole("list", { name: "Legend" })).toContainText("A1 transfer point");
  } finally {
    await removePallet(tech, location);
    await tech.dispose();
  }
});
