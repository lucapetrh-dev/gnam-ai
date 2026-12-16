import { test, expect } from "@playwright/test";
test("cook, log a portion and recover after reload", async ({ page }) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (name: string, value: string) =>
    page.locator('[name="' + name + '"]').fill(value);
  async function totals(vals: number[]) {
    for (const [i, n] of vals.entries())
      await page.locator(".fields input").nth(i).fill(String(n));
  }
  await totals([2000, 110, 230, 60]);
  await click("Save");
  await click("Library");
  await click("New food");
  await fill("name", "Rice");
  await totals([400, 8, 90, 1]);
  await page.locator("summary").click();
  await fill("Fiber (g)", "4");
  await click("Save");
  await click("Library");
  await click("New recipe");
  await fill("name", "Bowl");
  await page.locator("select").selectOption({ label: "Rice" });
  await page.getByLabel("Rice (g)").fill("300");
  await page.getByLabel("Cooked yield").fill("600");
  await click("Save recipe");
  await click("Library");
  await page.locator("dialog .entry").filter({ hasText: "Bowl" }).click();
  await fill("grams", "150");
  await click("Log portion");
  await expect(page.locator(".entry")).toContainText("300 kcal");
  await page.reload();
  await expect(page.locator(".secondary b").first()).toHaveText("3");
  await expect(page.locator(".secondary b").last()).toHaveText("—");
  await expect(page.locator("article b").first()).toHaveText("1700");
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width);
  }
});
