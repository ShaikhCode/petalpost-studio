import { test, expect } from "@playwright/test";
import { pathToFileURL } from "node:url";

test("standalone HTML opens offline, treats the letter as text, and replays", async ({
  page,
  browser,
}, info) => {
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true }).first();
  await page.goto("/");
  await button("Create a bouquet").click();
  await button("Write a letter").click();
  const to = "<em>Ada</em>";
  const from = "Mira & friends 🌹";
  const note =
    'Hi! </p><script>document.title="oops"</script>\n<img src="//invalid.test" onerror="alert(1)">';
  await page.getByLabel("To", { exact: true }).fill(to);
  await page.getByLabel("From", { exact: true }).fill(from);
  await page.getByLabel("Message", { exact: true }).fill(note);
  await page.getByRole("checkbox", { name: /Include music/i }).check();
  await button("Share gift").click();
  const pending = page.waitForEvent("download");
  await button("Download offline gift HTML").click();
  const download = await pending;
  expect(download.suggestedFilename()).toMatch(/\.html$/);
  const path = info.outputPath("gift.html");
  await download.saveAs(path);

  const context = await browser.newContext({
    offline: true,
    javaScriptEnabled: false,
    reducedMotion: "reduce",
    viewport: { width: 360, height: 760 },
  });
  try {
    const recipient = await context.newPage();
    const external: string[] = [];
    recipient.on("request", (request) => {
      if (/^https?:/.test(request.url())) external.push(request.url());
    });
    await recipient.goto(pathToFileURL(path).href);
    await expect(recipient.locator("script, em, [onerror]")).toHaveCount(0);
    await expect(recipient.locator("article")).toBeHidden();
    await recipient.locator("summary").press("Enter");
    const letter = recipient.locator("article");
    await expect(letter).toBeVisible();
    await expect(letter.locator("h1")).toHaveText("For " + to);
    await expect(letter.locator("p")).toHaveText(note);
    await expect(letter).toContainText(from);
    await expect(recipient.locator("img")).toBeVisible();
    await expect(recipient.locator("audio")).toHaveAttribute(
      "src",
      /^data:audio\/wav;base64,/,
    );
    await expect(recipient.locator("audio")).not.toHaveAttribute(
      "autoplay",
      "",
    );
    await recipient.getByText("Replay").click();
    await expect(letter).toBeHidden();
    await recipient.getByText("Open gift").click();
    await expect(letter).toBeVisible();
    expect(external).toEqual([]);
  } finally {
    await context.close();
  }
  // Firefox blocks DOM property evaluation with scripting disabled. Inspect
  // decoded media in a second offline browser, retaining the file's CSP.
  const media = await browser.newContext({
    offline: true,
    viewport: { width: 360, height: 760 },
  });
  try {
    const page = await media.newPage();
    await page.goto(pathToFileURL(path).href);
    await page.locator("summary").click();
    await expect(page.locator("img")).toHaveJSProperty("naturalWidth", 1200);
    await expect(page.locator("audio")).toHaveJSProperty("paused", true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(360);
  } finally {
    await media.close();
  }
});
