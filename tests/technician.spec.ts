import { expect, test, type APIRequestContext } from "@playwright/test";
import { apiAs, freeLocations, loginViaUi, mapCounts, removePallet, seedPallet, uniqueIds } from "./helpers";

let api: APIRequestContext;
const touched: string[] = []; // locations used by a test, emptied afterwards

test.beforeAll(async () => { api = await apiAs("technician"); });
test.afterEach(async () => {
  while (touched.length) await removePallet(api, touched.pop()!);
});
test.afterAll(async () => { await api.dispose(); });

async function pickFreeLocation(): Promise<string> {
  const free = await freeLocations(api);
  expect(free.length, "the warehouse needs at least one free location").toBeGreaterThan(0);
  const code = free[free.length - 1];
  touched.push(code);
  return code;
}

test.describe("technician: loading", () => {
  test("loads a pallet through the dialog and the map and details update", async ({ page }) => {
    const target = await pickFreeLocation();
    const ids = uniqueIds("UI");
    const before = await mapCounts(api);
    await loginViaUi(page, "technician");
    await expect(page.getByTestId(`cell-${target}`)).toHaveAttribute("data-status", "free");

    await page.getByRole("button", { name: "Load pallet", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Pallet number").fill(ids.pallet_number);
    await dialog.getByLabel("Barcode").fill(ids.barcode);
    await dialog.getByLabel("Product name").fill("Steel brackets");
    await dialog.getByLabel("Quantity").fill("250");
    await dialog.getByLabel("Destination location").selectOption(target);
    await dialog.getByRole("button", { name: "Load pallet", exact: true }).click();

    await expect(page.getByRole("status")).toContainText(`Pallet ${ids.pallet_number} loaded to ${target}`);
    await expect(page.getByTestId(`cell-${target}`)).toHaveAttribute("data-status", "occupied");
    const details = page.getByTestId("pallet-details");
    await expect(details).toContainText(ids.pallet_number);
    await expect(details).toContainText(ids.barcode);
    await expect(details).toContainText("Steel brackets");
    await expect(details).toContainText("250");
    expect((await mapCounts(api)).occupied).toBe(before.occupied + 1);
  });

  test("clicking a free location preselects it as the destination", async ({ page }) => {
    const target = await pickFreeLocation();
    await loginViaUi(page, "technician");
    await page.getByTestId(`cell-${target}`).click();
    await page.getByRole("button", { name: `Load pallet to ${target}` }).click();
    await expect(page.getByRole("dialog").getByLabel("Destination location")).toHaveValue(target);
  });

  test("shows field errors for empty and non-positive input without calling the server", async ({ page }) => {
    await loginViaUi(page, "technician");
    const before = await mapCounts(api);
    await page.getByRole("button", { name: "Load pallet", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Load pallet", exact: true }).click();
    await expect(dialog.getByText("Enter the pallet number.")).toBeVisible();
    await expect(dialog.getByText("Enter the barcode.")).toBeVisible();
    await expect(dialog.getByText("Enter the product name.")).toBeVisible();
    await expect(dialog.getByText("Enter the quantity.")).toBeVisible();
    await expect(dialog.getByText("Choose a destination storage location.")).toBeVisible();

    await dialog.getByLabel("Quantity").fill("0");
    await dialog.getByRole("button", { name: "Load pallet", exact: true }).click();
    await expect(dialog.getByText("Quantity must be a whole number of at least 1.")).toBeVisible();
    expect(await mapCounts(api)).toEqual(before);
  });

  test("backend rejects a duplicate pallet number and the dialog explains why", async ({ page }) => {
    const existing = await seedPallet(api, await pickFreeLocation());
    const other = await pickFreeLocation().then(async (code) => code); // a second free location
    await loginViaUi(page, "technician");
    const before = await mapCounts(api);

    await page.getByRole("button", { name: "Load pallet", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Pallet number").fill(existing.pallet_number);
    await dialog.getByLabel("Barcode").fill(uniqueIds("DUP").barcode);
    await dialog.getByLabel("Product name").fill("Anything");
    await dialog.getByLabel("Quantity").fill("3");
    await dialog.getByLabel("Destination location").selectOption(other);
    await dialog.getByRole("button", { name: "Load pallet", exact: true }).click();

    await expect(dialog.getByText("A pallet with this number is already in the warehouse.").first()).toBeVisible();
    await expect(dialog).toBeVisible();
    expect(await mapCounts(api)).toEqual(before);
  });

  test("a location taken by someone else after the dialog opened is refused, not overwritten", async ({ page }) => {
    const target = await pickFreeLocation();
    await loginViaUi(page, "technician");
    await page.getByRole("button", { name: "Load pallet", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const ids = uniqueIds("LATE");
    await dialog.getByLabel("Pallet number").fill(ids.pallet_number);
    await dialog.getByLabel("Barcode").fill(ids.barcode);
    await dialog.getByLabel("Product name").fill("Late arrival");
    await dialog.getByLabel("Quantity").fill("1");
    await dialog.getByLabel("Destination location").selectOption(target);

    // Another session fills the same location first.
    const winner = await seedPallet(api, target);

    await dialog.getByRole("button", { name: "Load pallet", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText(`Location ${target} is already occupied`);
    const stored = await (await api.get(`/api/warehouse/locations/${target}/`)).json();
    expect(stored.pallet.pallet_number).toBe(winner.pallet_number);
  });
});

test.describe("technician: unloading", () => {
  test("unloads a pallet after confirmation and it leaves stock", async ({ page }) => {
    const pallet = await seedPallet(api, await pickFreeLocation());
    await loginViaUi(page, "technician");
    await page.getByTestId(`cell-${pallet.location}`).click();
    await expect(page.getByTestId("pallet-details")).toContainText(pallet.pallet_number);

    await page.getByRole("button", { name: "Unload pallet" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(pallet.pallet_number);
    await dialog.getByRole("button", { name: "Unload pallet" }).click();

    await expect(page.getByRole("status")).toContainText(`Pallet ${pallet.pallet_number} unloaded from ${pallet.location}`);
    await expect(page.getByTestId(`cell-${pallet.location}`)).toHaveAttribute("data-status", "free");
    const pallets = await (await api.get("/api/warehouse/pallets/")).json();
    expect(pallets.map((p: { pallet_number: string }) => p.pallet_number)).not.toContain(pallet.pallet_number);
  });

  test("cancelling the confirmation leaves the pallet in place", async ({ page }) => {
    const pallet = await seedPallet(api, await pickFreeLocation());
    await loginViaUi(page, "technician");
    await page.getByTestId(`cell-${pallet.location}`).click();
    await page.getByRole("button", { name: "Unload pallet" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(page.getByTestId(`cell-${pallet.location}`)).toHaveAttribute("data-status", "occupied");
  });

  test("unloading a pallet that someone else already removed shows a clear error", async ({ page }) => {
    const pallet = await seedPallet(api, await pickFreeLocation());
    await loginViaUi(page, "technician");
    await page.getByTestId(`cell-${pallet.location}`).click();
    await page.getByRole("button", { name: "Unload pallet" }).click();

    await removePallet(api, pallet.location); // the other session gets there first

    await page.getByRole("dialog").getByRole("button", { name: "Unload pallet" }).click();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(`Location ${pallet.location} has no pallet to unload`);
  });
});
