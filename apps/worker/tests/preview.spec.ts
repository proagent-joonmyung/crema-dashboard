import { test, expect } from "@playwright/test";
test("Carta panel", async ({ page }, info) => {
  await page.goto("/");
  const panel = page.locator("svg");
  await expect(panel).toContainText("주간 예보");
  expect(await panel.boundingBox()).toMatchObject({
    width: 1448,
    height: 1072,
  });
  await expect(page.getByLabel("배율")).toBeEnabled();
  await expect(panel).toContainText("다가오는 일정");
  await expect(panel).not.toContainText("BTC");
  await panel.screenshot({ path: info.outputPath("carta.png") });
  await page.getByLabel("배율").press("ArrowLeft");
  await expect(page.locator("header")).toContainText("95%");
});
test("local live preview uses selected region", async ({ page }) => {
  await page.route("**/api/v1/dashboard?city=goyang", async (route) => {
    const { default: sample } = await import("../src/sample.json", {
      with: { type: "json" },
    });
    await route.fulfill({
      json: {
        ...sample,
        city: "고양",
        schedule: { state: "locked", events: [] },
      },
    });
  });
  await page.goto("/");
  await page.getByLabel("데이터").selectOption("goyang");
  await expect(page.locator("svg")).toContainText("고양");
});
test("calendar key goes only in the API header", async ({ page }) => {
  const sample = (
    await import("../src/sample.json", { with: { type: "json" } })
  ).default;
  await page.route("**/api/v1/dashboard?city=seoul", (route) => {
    const authorized =
      route.request().headers().authorization === "Bearer test-device";
    return route.fulfill({
      json: {
        ...sample,
        schedule: { state: authorized ? "ready" : "locked", events: [] },
      },
    });
  });
  await page.goto("/");
  await page.getByLabel("데이터").selectOption("seoul");
  await expect(page.locator("svg")).toContainText("Google Calendar 연결 필요");
  await page.getByLabel("기기 접근 키").fill("test-device");
  await page.getByRole("button", { name: "일정 연결" }).click();
  await expect(page.locator("svg")).toContainText("남은 일정이 없습니다");
});
