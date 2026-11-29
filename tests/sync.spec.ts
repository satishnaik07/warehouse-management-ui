import { expect, test } from "@playwright/test";
import { apiAs, freeLocations, loginViaUi, removePallet, seedPallet } from "./helpers";

test("a change made in one session appears in another within five seconds", async ({ browser }) => {
  const techApi = await apiAs("technician");
  const target = (await freeLocations(techApi)).at(-1)!;

  const auditorContext = await browser.newContext();
  const auditorPage = await auditorContext.newPage();
  await loginViaUi(auditorPage, "auditor");
  const cell = auditorPage.getByTestId(`cell-${target}`);
  await expect(cell).toHaveAttribute("data-status", "free");

  try {
    // Technician (a different session) loads the pallet; the auditor does nothing.
    await seedPallet(techApi, target);
    await expect(cell).toHaveAttribute("data-status", "occupied", { timeout: 5_000 });

    await removePallet(techApi, target);
    await expect(cell).toHaveAttribute("data-status", "free", { timeout: 5_000 });
  } finally {
    await removePallet(techApi, target);
    await auditorContext.close();
    await techApi.dispose();
  }
});
