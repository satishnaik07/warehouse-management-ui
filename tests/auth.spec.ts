import { expect, test } from "@playwright/test";
import { credentials, loginViaUi, type RoleName } from "./helpers";

test.describe("authentication", () => {
  for (const role of ["admin", "auditor", "technician"] as RoleName[]) {
    test(`${role} can sign in and sees their role`, async ({ page }) => {
      await loginViaUi(page, role);
      await expect(page.getByRole("heading", { name: "Warehouse map" })).toBeVisible();
      await expect(page.getByText(role === "admin" ? "Admin" : role === "auditor" ? "Auditor" : "Technician", { exact: true }).first()).toBeVisible();
    });
  }

  test("wrong password shows an error and stays on the login page", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Username").fill(credentials("technician").username);
    await page.getByLabel("Password").fill("definitely-not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert")).toHaveText("Incorrect username or password.");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("protected pages redirect to login when signed out", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("session survives a reload and sign out ends it", async ({ page }) => {
    await loginViaUi(page, "technician");
    await page.reload();
    await expect(page.getByTestId("current-user")).toHaveText(credentials("technician").username);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
  });
});
