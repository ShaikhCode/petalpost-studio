import sharp from "sharp";
import { expect, test, type Page } from "@playwright/test";
import { decode, encode, initial, occasions, species } from "../lib/gift";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).first();

async function checkWidth(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(1);
}

async function flowersVisible(page: Page) {
  const picture = page.getByRole("img", { name: /^Bouquet of / }).first();
  await expect(picture).toBeVisible();
  await expect
    .poll(() =>
      picture.evaluate(
        (canvas: HTMLCanvasElement) =>
          canvas
            .getContext("2d")!
            .getImageData(canvas.width / 2, canvas.height / 3, 1, 1).data[3],
      ),
    )
    .toBeGreaterThan(0);
}

for (const [size, viewport] of Object.entries({
  desktop: { width: 1440, height: 960 },
  tablet: { width: 820, height: 1180 },
  mobile: { width: 390, height: 844 },
})) {
  test(`${size} create and deliver a gift across isolated sessions`, async ({
    page,
    browser,
  }, info) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const begin = button(page, "Create a bouquet");
    await expect(begin).toBeVisible();
    await page.locator(".cards img").evaluateAll((images) =>
      Promise.all(
        images.map((img) => {
          const image = img as HTMLImageElement;
          image.loading = "eager";
          return image.decode();
        }),
      ),
    );
    await checkWidth(page);
    await page.screenshot({
      path: info.outputPath("home.png"),
      fullPage: true,
    });
    await begin.click();
    await button(page, "Add rose").click();
    await button(page, "Remove rose").click();
    await button(page, "Add tulip").click();
    await flowersVisible(page);
    await checkWidth(page);
    await page.screenshot({
      path: info.outputPath("studio.png"),
      fullPage: true,
    });
    await button(page, "Write a letter").click();
    const note = "A note for you 🌷 <em>always</em>";
    await page.getByLabel("To", { exact: true }).fill("Ada");
    await page.getByLabel("From", { exact: true }).fill("Mira");
    await page.getByLabel("Message", { exact: true }).fill(note);
    await page.getByRole("checkbox", { name: /Include music/i }).check();
    await button(page, "Share gift").click();
    const url = await page.getByLabel("Gift link").inputValue();
    const gift = decode(new URL(url).hash);
    expect(gift.flowers).toContain("tulip");
    expect(gift).toMatchObject({ to: "Ada", from: "Mira", note, music: true });
    const whatsapp = await page
      .getByRole("link", { name: "WhatsApp" })
      .getAttribute("href");
    expect(new URL(whatsapp!).searchParams.get("text")).toContain(url);
    await button(page, "Show QR code").click();
    await expect(
      page.getByRole("img", { name: "Scan to open this bouquet" }),
    ).toBeVisible();
    await checkWidth(page);
    if (size === "desktop") {
      const download = page.waitForEvent("download");
      await button(page, "Download bouquet PNG").click();
      const png = await download;
      expect(png.suggestedFilename()).toMatch(/\.png$/);
      const image = sharp(await png.path());
      expect(await image.metadata()).toMatchObject({
        width: 1440,
        height: 1440,
        format: "png",
      });
      const background = await image
        .extract({ left: 18, top: 18, width: 1, height: 1 })
        .removeAlpha()
        .raw()
        .toBuffer();
      expect([...background]).toEqual([250, 245, 235]);
    }

    const recipient = await browser.newContext({
      viewport,
      reducedMotion: "reduce",
    });
    try {
      const other = await recipient.newPage();
      await other.goto(url);
      await expect(
        other.getByRole("heading", { name: "For Ada" }),
      ).toBeVisible();
      await expect(button(other, "Add rose")).toHaveCount(0);
      await expect(button(other, "Play music")).toBeVisible();
      await button(other, "Open gift").press("Enter");
      await flowersVisible(other);
      await checkWidth(other);
      await other.screenshot({ path: info.outputPath("recipient.png") });
      await button(other, "Read letter").press("Enter");
      const letter = other.getByRole("dialog");
      await expect(letter).toContainText(note);
      await expect(letter).toContainText("Mira");
      await expect(letter.locator("em")).toHaveCount(0);
      await other.keyboard.press("Escape");
      await expect(letter).toBeHidden();
      await button(other, "Replay").click();
      await expect(button(other, "Open gift")).toBeVisible();
    } finally {
      await recipient.close();
    }
  });
}

test("invalid links have a safe route back to the studio", async ({ page }) => {
  await page.goto("/#gift=4.bad");
  await expect(
    page.getByRole("heading", { name: /incomplete or damaged/ }),
  ).toBeVisible();
  await button(page, "Go to PetalPost Studio").click();
  await expect(button(page, "Create a bouquet")).toBeVisible();
  expect(new URL(page.url()).hash).toBe("");
});

test("edit every species, undo, restore local draft and preview custom stationery", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "Create a bouquet").click();
  for (const stem of species) {
    await button(page, "Add " + stem).click();
    await expect(page.getByText("6 of 7 stems")).toBeVisible();
    await button(page, "Remove " + stem).click();
  }
  await button(page, "Add tulip").click();
  await button(page, "Add tulip").click();
  await expect(button(page, "Add rose")).toBeDisabled();
  await button(page, "Reset").click();
  await button(page, "Undo").click();
  await expect(page.getByText("7 of 7 stems")).toBeVisible();
  await button(page, "Redo").click();
  await expect(page.getByText("5 of 7 stems")).toBeVisible();
  for (const tone of ["Peach", "Classic"])
    await page.getByLabel("Palette").selectOption(tone);
  for (const wrap of ["Ivory", "None", "Kraft"])
    await page.getByLabel("Wrapping").selectOption(wrap);
  for (const ribbon of ["Wine", "Gold", "Sage"])
    await page.getByLabel("Ribbon").selectOption(ribbon);
  await page.reload();
  await button(page, "Resume draft").click();
  await expect(page.getByLabel("Wrapping")).toHaveValue("Kraft");
  await expect(page.getByLabel("Ribbon")).toHaveValue("Sage");
  await button(page, "Write a letter").click();
  for (const occasion of occasions)
    await page.getByLabel("Occasion").selectOption(occasion);
  await page.getByLabel("Paper").selectOption("Blush");
  await button(page, "Preview gift").click();
  await expect(button(page, "Open gift")).toBeVisible();
  await button(page, "Close preview").click();
  await expect(page.getByLabel("Paper")).toHaveValue("Blush");
});

test("without WebGL the composer restores the still bouquet", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = new Proxy(original, {
      apply(target, self, args) {
        return args[0].includes("webgl")
          ? null
          : Reflect.apply(target, self, args);
      },
    });
  });
  await page.goto("/");
  await button(page, "Create a bouquet").click();
  await button(page, "View in 3D").click();
  await expect(page.locator(".panel").getByRole("alert")).toContainText(
    "3D unavailable",
  );
  await flowersVisible(page);
});

test("V3 recipients keep the original experience", async ({ page }) => {
  const gift = Buffer.from(
    JSON.stringify({ v: 3, f: ["rose"], to: "Lea", reveal: true }),
  ).toString("base64url");
  await page.goto("/#gift=" + gift);
  await expect(page).toHaveURL(/legacy\.html#gift=/);
  await expect(page.locator("body")).toHaveClass(/receiver/);
});

test("a failed asset and denied media APIs leave the letter accessible", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { value: undefined });
    Object.defineProperty(document, "fullscreenEnabled", { value: true });
    Element.prototype.requestFullscreen = () =>
      Promise.reject(new Error("Denied"));
  });
  await page.route("**/rose.webp", (route) => route.abort());
  await page.goto(
    "/" + encode({ ...initial, music: true, note: "Hello world" }),
  );
  await button(page, "Play music").click();
  await expect(page.getByRole("status")).toContainText("Music is unavailable");
  await button(page, "Enter fullscreen").click();
  await expect(page.getByRole("status")).toContainText(
    "Fullscreen is unavailable",
  );
  await button(page, "Open gift").click();
  await button(page, "Read letter").click();
  await expect(page.getByRole("dialog")).toContainText("Hello world");
});

test("slow assets, corrupt local draft and sharing APIs", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("petalpost-v4", "{");
    Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
    Object.defineProperty(navigator, "share", {
      value: async ({ url }: ShareData) => {
        document.title = url!;
      },
    });
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (url: string) => {
          document.title = "copy" + url;
        },
      },
    });
  });
  await page.route("**/*.webp", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await button(page, "Create a bouquet").click();
  await button(page, "Add rose").click();
  await flowersVisible(page);
  await button(page, "Write a letter").click();
  await button(page, "Share gift").click();
  const url = await page.getByLabel("Gift link").inputValue();
  await button(page, "Copy link").click();
  await expect(page).toHaveTitle("copy" + url);
  await page.getByRole("button", { name: /^Share/ }).click();
  await expect(page).toHaveTitle(url);
  expect(errors).toEqual([]);
});

test("Golden Hour can be customized with the other new flowers and delivered", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Golden Hour/ }).click();
  await button(page, "Remove daisy").click();
  for (const name of ["lily", "hydrangea", "anemone"])
    await button(page, "Add " + name).click();
  await button(page, "Write a letter").click();
  await button(page, "Share gift").click();
  const url = await page.getByLabel("Gift link").inputValue();
  await page.goto(url);
  await button(page, "Open gift").click();
  await flowersVisible(page);
  await expect(
    page.getByRole("img", { name: /sunflower.*lily.*hydrangea.*anemone/ }),
  ).toBeVisible();
});

test("occasion filter, stationery suggestion and About dialog", async ({
  page,
}) => {
  await page.goto("/");
  await button(page, "About & privacy").click();
  await expect(page.getByRole("dialog")).toContainText("PetalPost Studio");
  await page.keyboard.press("Escape");
  await button(page, "Friendship").click();
  await expect(page.locator("#collection .cards button")).toHaveCount(1);
  await page.getByText("Golden Hour").click();
  await button(page, "Write a letter").click();
  await expect(page.getByLabel("Occasion")).toHaveValue("Friendship");
  await page.getByLabel("Message", { exact: true }).fill("My note");
  await button(page, "Suggest a message").click();
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue(
    "My note",
  );
  await button(page, "Replace my message").click();
  await expect(page.getByLabel("Message", { exact: true })).toHaveValue(
    /laugh/,
  );
});

test("the first click is available only when the editor can respond", async ({
  page,
}) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/*.js*", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "commit" });
  const create = button(page, "Create a bouquet");
  try {
    await expect(create).toBeDisabled();
  } finally {
    release();
  }
  await create.click();
  await expect(button(page, "Add sunflower")).toBeVisible();
});
