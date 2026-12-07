import { test, expect } from "@playwright/test";
import { categories, tools } from "../../src/data/tools";

test("homepage and mobile navigation are branded and usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page).toHaveTitle(/Toolora/);
  await expect(page.locator(".site-header .brand-lockup")).toBeVisible();
  await expect(page.getByText("Created by Muhammad Ahmad ❤️")).toBeVisible();
  const menu = page.locator(".mobile-menu summary");
  await expect(menu).toBeVisible();
  await menu.click();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await expect(page.getByRole("contentinfo").getByRole("link", { name: "Search tools" })).toBeVisible();
});

for (const category of categories) {
  test(`category ${category.slug} shows its own tools`, async ({ page }) => {
    await page.goto(`/categories/${category.slug}/`);
    await expect(page.getByRole("heading", { level: 1, name: category.name })).toBeVisible();
    const expected = tools.filter((tool) => tool.category === category.slug);
    await expect(page.locator(".tool-row")).toHaveCount(expected.length);
    for (const tool of expected) await expect(page.getByRole("link", { name: new RegExp(tool.name) })).toBeVisible();
  });
}

for (const tool of tools) {
  test(`tool workspace loads: ${tool.slug}`, async ({ page }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(`/tools/${tool.slug}/`);
    await expect(page.getByRole("heading", { level: 1, name: tool.name })).toBeVisible();
    await expect(page.locator("#tool-form")).toHaveAttribute("data-tool", tool.slug);
    await expect(page.getByRole("button", { name: /run tool/i })).toBeVisible();
    await expect(page.locator("#tool-status")).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
}

test("word counter processes text and exposes the result", async ({ page }) => {
  await page.goto("/tools/word-counter/");
  await page.locator("#tool-input").fill("Toolora makes useful tools");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Words: 4/);
});

test("JSON formatter returns valid formatted JSON", async ({ page }) => {
  await page.goto("/tools/json-formatter/");
  await page.locator("#tool-input").fill('{"toolora":true,"count":41}');
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/"toolora": true/);
});

test("CSV to JSON converts quoted columns", async ({ page }) => {
  await page.goto("/tools/csv-to-json/");
  await page.locator("#tool-input").fill('name,city\n"Ahmad, A.","Islamabad"');
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Ahmad, A\./);
});

test("Markdown preview escapes untrusted HTML", async ({ page }) => {
  await page.goto("/tools/markdown-editor/");
  await page.locator("#tool-input").fill("# Safe heading\n<img src=x onerror=alert(1)>");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#markdown-preview h1")).toHaveText("Safe heading");
  await expect(page.locator("#markdown-preview img")).toHaveCount(0);
  await expect(page.locator("#markdown-preview")).toContainText("<img src=x onerror=alert(1)>");
});

test("image compressor handles a small local PNG", async ({ page }) => {
  await page.goto("/tools/image-compressor/");
  const pngBase64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2;
    canvas.height = 2;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable in browser test.");
    context.fillStyle = "#e11d48";
    context.fillRect(0, 0, 2, 2);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  const png = Buffer.from(pngBase64, "base64");
  await page.locator("#file-input").setInputFiles({ name: "tiny.png", mimeType: "image/png", buffer: png });
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("Image processed locally", { timeout: 15000 });
  await expect(page.locator("#tool-output")).toHaveValue(/Original:/);
});

test("privacy and terms pages are accessible from the footer", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#tool-search")).toHaveAttribute("action", "/search/");
  await expect(page.getByRole("link", { name: "Privacy policy" })).toHaveAttribute("href", "/privacy/");
  await expect(page.getByRole("link", { name: "Terms of use" })).toHaveAttribute("href", "/terms/");
  await page.goto("/privacy/");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy Policy" })).toBeVisible();
  await page.goto("/terms/");
  await expect(page.getByRole("heading", { level: 1, name: "Terms of Use" })).toBeVisible();
});


test("case converter applies the selected uppercase mode", async ({ page }) => {
  await page.goto("/tools/case-converter/");
  await page.locator("#tool-input").fill("hello toolora");
  await page.locator("#case-mode").selectOption("UPPERCASE");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("HELLO TOOLORA");
});

test("text utilities clean, sort, deduplicate and slugify content", async ({ page }) => {
  await page.goto("/tools/remove-duplicate-lines/");
  await page.locator("#tool-input").fill("Apple\napple\nBanana");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("Apple\nBanana");

  await page.goto("/tools/text-sorter/");
  await page.locator("#tool-input").fill("zebra\napple\nBanana");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("apple\nBanana\nzebra");

  await page.goto("/tools/slug-generator/");
  await page.locator("#tool-input").fill("Café au lait");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("cafe-au-lait");
});

test("text cleaner and analyzer return consistent metrics", async ({ page }) => {
  await page.goto("/tools/text-cleaner/");
  await page.locator("#tool-input").fill("  alpha   beta  \n\n\n gamma ");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("alpha beta\ngamma");

  await page.goto("/tools/text-analyzer/");
  await page.locator("#tool-input").fill("one two. three");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Words: 3/);
});

test("line diff reports additions and removals", async ({ page }) => {
  await page.goto("/tools/text-diff-checker/");
  await page.locator("#tool-input").fill("alpha\nbeta");
  await page.locator("#compare-text").fill("alpha\ngamma");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/- beta[\s\S]*\+ gamma/);
});

test("base64 converter supports UTF-8 encode and decode", async ({ page }) => {
  await page.goto("/tools/base64-converter/");
  await page.locator("#tool-input").fill("Toolora");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("VG9vbG9yYQ==");
  await page.locator("#tool-input").fill("decode:VG9vbG9yYQ==");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("Toolora");
});

test("HTML encoder escapes markup rather than rendering it", async ({ page }) => {
  await page.goto("/tools/html-encoder-decoder/");
  await page.locator("#tool-input").fill("<script>alert(1)</script>");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("&lt;script&gt;alert(1)&lt;/script&gt;");
});

test("JSON to CSV exports object properties as columns", async ({ page }) => {
  await page.goto("/tools/json-to-csv/");
  await page.locator("#tool-input").fill('[{"name":"Ahmad","city":"Islamabad"}]');
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("name,city\nAhmad,Islamabad");
});

test("keyword density and number-system conversion calculate expected values", async ({ page }) => {
  await page.goto("/tools/keyword-density-checker/");
  await page.locator("#tool-input").fill("toolora toolora toolora");
  await page.locator("#keyword").fill("toolora");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Density: 100.00%/);

  await page.goto("/tools/number-system-converter/");
  await page.locator("#tool-input").fill("255");
  await page.locator("#to-base").fill("16");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("FF");
});

test("Unix timestamp converter accepts both ISO dates and numeric timestamps", async ({ page }) => {
  await page.goto("/tools/unix-timestamp-converter/");
  await page.locator("#tool-input").fill("2024-01-01T00:00:00Z");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/ISO: 2024-01-01T00:00:00.000Z/);
  await page.locator("#tool-input").fill("1704067200");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/ISO: 2024-01-01T00:00:00.000Z/);
});

test("age calculator parses calendar dates in local time", async ({ page }) => {
  await page.goto("/tools/age-calculator/");
  await page.locator("#dob").fill("2000-01-01");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/years, .* months and .* days/);
});

test("BMI and percentage calculators produce numeric results", async ({ page }) => {
  await page.goto("/tools/bmi-calculator/");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/BMI: 22.9/);

  await page.goto("/tools/percentage-calculator/");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/15% of 200 = 30/);
});

test("password generator uses the requested length and cryptographic API", async ({ page }) => {
  await page.goto("/tools/password-generator/");
  await page.locator("#pass-length").fill("24");
  await page.getByRole("button", { name: /run tool/i }).click();
  const result = await page.locator("#tool-output").inputValue();
  expect(result).toHaveLength(24);
  await expect(page.locator("#result-meta")).toContainText("Web Crypto");
});

test("URL, binary and XML utilities process valid data", async ({ page }) => {
  await page.goto("/tools/url-encoder-decoder/");
  await page.locator("#tool-input").fill("hello world");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("hello%20world");
  await page.locator("#tool-input").fill("decode:hello%20world");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("hello world");

  await page.goto("/tools/text-binary-converter/");
  await page.locator("#tool-input").fill("Hi");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("01001000 01101001");

  await page.goto("/tools/xml-formatter/");
  await page.locator("#tool-input").fill("<root><item>1</item></root>");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue("<root>\n<item>1</item>\n</root>");
});

test("UUID generator creates ten valid UUID v4 values", async ({ page }) => {
  await page.goto("/tools/uuid-generator/");
  await page.getByRole("button", { name: /run tool/i }).click();
  const result = await page.locator("#tool-output").inputValue();
  const values = result.split("\n");
  expect(values).toHaveLength(10);
  for (const value of values) expect(value).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
});

test("social and design generators return usable output", async ({ page }) => {
  await page.goto("/tools/color-picker/");
  await page.locator("#tool-input").fill("#ff0000");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/RGB: rgb\(255, 0, 0\)/);

  await page.goto("/tools/gradient-generator/");
  await page.locator("#tool-input").fill("#ff0000, #0000ff");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/linear-gradient/);

  await page.goto("/tools/hashtag-generator/");
  await page.locator("#tool-input").fill("Travel Photography");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/#travel #photography/);

  await page.goto("/tools/caption-generator/");
  await page.locator("#tool-input").fill("A sunny day");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/A sunny day/);
});

test("image resizer preserves aspect ratio when only one dimension is supplied", async ({ page }) => {
  await page.goto("/tools/image-resizer/");
  const pngBase64 = await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 4;
    canvas.height = 2;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable in browser test.");
    context.fillStyle = "#2563eb";
    context.fillRect(0, 0, 4, 2);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await page.locator("#file-input").setInputFiles({ name: "ratio.png", mimeType: "image/png", buffer: Buffer.from(pngBase64, "base64") });
  await page.locator("#image-width").fill("8");
  await page.locator("#image-height").fill("0");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Output: 8 × 4/);
});


test("search filters the tool catalog on the client and updates the query URL", async ({ page }) => {
  await page.goto("/search/?q=word");
  await expect(page.locator("#search-summary")).toContainText("result(s) for");
  await expect(page.locator('#search-results a[href="/tools/word-counter/"]')).toBeVisible();
  await page.locator("#tool-search-input").fill("PDF");
  await expect(page.locator("#search-results .tool-row").first()).toBeVisible();
  await page.getByRole("button", { name: /search/i }).click();
  await expect(page).toHaveURL(/q=PDF/);
  await page.locator("#tool-search-input").fill("zzzz-no-tool-match");
  await expect(page.locator("#search-state-title")).toHaveText("No matching tools found");
});

test("internal navigation uses canonical trailing-slash routes", async ({ page }) => {
  await page.goto("/");
  const nonCanonical = await page.locator('a[href^="/categories/"], a[href^="/tools/"], a[href^="/search"], a[href^="/privacy"], a[href^="/terms"]').evaluateAll((links) =>
    links.map((link) => new URL((link as HTMLAnchorElement).href).pathname).filter((path) => !path.endsWith("/"))
  );
  expect(nonCanonical).toEqual([]);
});


async function makePngFixture(page: import("@playwright/test").Page, width = 2, height = 2) {
  const base64 = await page.evaluate(({ width, height }) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable in browser test.");
    context.fillStyle = "#2563eb";
    context.fillRect(0, 0, width, height);
    return canvas.toDataURL("image/png").split(",")[1];
  }, { width, height });
  return Buffer.from(base64, "base64");
}

function makeTinyPdfFixture() {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Resources << >> /Contents 4 0 R >>",
    "<< /Length 0 >>\nstream\n\nendstream"
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, "binary"));
    pdf += (i + 1) + " 0 obj\n" + objects[i] + "\nendobj\n";
  }
  const xrefOffset = Buffer.byteLength(pdf, "binary");
  pdf += "xref\n0 " + (objects.length + 1) + "\n0000000000 65535 f \n";
  for (const offset of offsets.slice(1)) pdf += offset.toString().padStart(10, "0") + " 00000 n \n";
  pdf += "trailer\n<< /Size " + (objects.length + 1) + " /Root 1 0 R >>\nstartxref\n" + xrefOffset + "\n%%EOF";
  return Buffer.from(pdf, "binary");
}

test("Lorem Ipsum generator creates the requested paragraph count", async ({ page }) => {
  await page.goto("/tools/lorem-ipsum-generator/");
  await page.locator("#tool-input").fill("2");
  await page.getByRole("button", { name: /run tool/i }).click();
  const result = await page.locator("#tool-output").inputValue();
  expect(result.split("\n\n")).toHaveLength(2);
});

test("password strength checker evaluates length and character classes", async ({ page }) => {
  await page.goto("/tools/password-strength-checker/");
  await page.locator("#tool-input").fill("StrongPass123!");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Estimated strength: Very strong/);
});

test("bio generator creates multiple usable profile styles", async ({ page }) => {
  await page.goto("/tools/bio-generator/");
  await page.locator("#tool-input").fill("designer");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Creative: designer/);
  await expect(page.locator("#tool-output")).toHaveValue(/Professional: designer/);
});

test("QR generator loads its pinned library and renders a downloadable code", async ({ page }) => {
  await page.goto("/tools/qr-generator/");
  await page.locator("#tool-input").fill("https://toolora.example/");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#qr-preview img")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("#result-meta")).toHaveText("QR code ready");
});

test("image converter exports WebP and image cropper produces requested dimensions", async ({ page }) => {
  await page.goto("/tools/image-converter/");
  await page.locator("#file-input").setInputFiles({ name: "source.png", mimeType: "image/png", buffer: await makePngFixture(page) });
  await page.locator("#image-format").selectOption("image/webp");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Format: image\/webp/);

  await page.goto("/tools/image-cropper/");
  await page.locator("#file-input").setInputFiles({ name: "wide.png", mimeType: "image/png", buffer: await makePngFixture(page, 4, 2) });
  await page.locator("#image-width").fill("2");
  await page.locator("#image-height").fill("2");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Output: 2 × 2/);
});

test("images to PDF loads its pinned library and creates a PDF locally", async ({ page }) => {
  await page.goto("/tools/images-to-pdf/");
  await page.locator("#file-input").setInputFiles({ name: "page.png", mimeType: "image/png", buffer: await makePngFixture(page) });
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("PDF created in your browser.", { timeout: 20000 });
  await expect(page.locator("#tool-output")).toHaveValue(/combined into a PDF/);
});

test("PDF to images enforces browser rendering and exports a page", async ({ page }) => {
  await page.goto("/tools/pdf-to-images/");
  await page.locator("#file-input").setInputFiles({ name: "tiny.pdf", mimeType: "application/pdf", buffer: makeTinyPdfFixture() });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /run tool/i }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("toolora-page-1.png");
  await expect(page.locator("#tool-status")).toContainText("PDF pages converted locally.", { timeout: 20000 });
});

test("text to speech invokes the browser speech API without a server upload", async ({ page }) => {
  await page.goto("/tools/text-to-speech/");
  await page.locator("#tool-input").fill("Hello from Toolora");
  await page.evaluate(() => {
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: { cancel() {}, speak() {} } });
  });
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("Speech playback started");
});

test("typing speed test starts, measures and resets its timer", async ({ page }) => {
  await page.goto("/tools/typing-speed-test/");
  await page.locator("#tool-input").fill("one two three four five");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("Timer started");
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Elapsed: [1-9]\d* seconds[\s\S]*Words per minute:/);
});


test("404 page retains shared navigation, footer and a clear recovery path", async ({ page }) => {
  const response = await page.goto("/this-route-does-not-exist/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: /this page took a wrong turn/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /back to homepage/i })).toHaveAttribute("href", "/");
  await expect(page.getByText("Created by Muhammad Ahmad")).toBeVisible();
});

test("primary routes fit a narrow mobile viewport without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of ["/", "/search/", "/categories/image/", "/tools/image-resizer/", "/tools/pdf-to-images/"]) {
    await page.goto(route);
    const dimensions = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth
    }));
    expect(dimensions.content, "horizontal overflow on " + route).toBeLessThanOrEqual(dimensions.viewport);
  }
});

test("reduced-motion preference disables smooth scrolling and long animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect.poll(() => page.locator("html").evaluate((element) => getComputedStyle(element).scrollBehavior)).toBe("auto");
});

test("production canonical metadata, robots and sitemap use the branded hostname", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://toolora.gettoolora.workers.dev/");
  const robots = await request.get("/robots.txt");
  expect(robots.ok()).toBeTruthy();
  expect(await robots.text()).toContain("https://toolora.gettoolora.workers.dev/sitemap.xml");
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBeTruthy();
  const xml = await sitemap.text();
  expect(xml).toContain("https://toolora.gettoolora.workers.dev/");
  expect(xml).toContain("https://toolora.gettoolora.workers.dev/community/");
  for (const slug of ["html-formatter", "css-formatter", "meta-tag-generator", "robots-txt-generator", "color-contrast-checker"]) {
    expect(xml).toContain("https://toolora.gettoolora.workers.dev/tools/" + slug + "/");
  }
  expect(xml).not.toContain("m-ahmad30212.workers.dev");
});

test("community page explains its review and suggestion process", async ({ page }) => {
  await page.goto("/community/");
  await expect(page.getByRole("heading", { name: "A useful feedback loop for better tools" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Community questions" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Why is a review not visible immediately?" })).toBeVisible();
  await expect(page.locator('main a[href="/privacy/"]')).toHaveAttribute("href", "/privacy/");
});

test("retired admin dashboard is not published", async ({ page }) => {
  const response = await page.goto("/admin/");
  expect(response?.status()).toBe(404);
});


test("Base64 converter round-trips multilingual UTF-8 text", async ({ page }) => {
  await page.goto("/tools/base64-converter/");
  const source = "Toolora — سلام — 日本語 — 🚀";
  await page.locator("#tool-input").fill(source);
  await page.getByRole("button", { name: /run tool/i }).click();
  const encoded = await page.locator("#tool-output").inputValue();
  expect(encoded).not.toBe(source);
  await page.locator("#tool-input").fill("decode:" + encoded);
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(source);
});

test("CSV to JSON preserves quoted commas, escaped quotes and embedded newlines", async ({ page }) => {
  await page.goto("/tools/csv-to-json/");
  await page.locator("#tool-input").fill('name,note\n"Ahmad, A.","He said ""hello""\nand left"');
  await page.getByRole("button", { name: /run tool/i }).click();
  const result = JSON.parse(await page.locator("#tool-output").inputValue());
  expect(result).toEqual([{ name: "Ahmad, A.", note: 'He said "hello"\nand left' }]);
});

test("CSV to JSON clears stale output and download data after invalid input", async ({ page }) => {
  await page.goto("/tools/csv-to-json/");
  await page.locator("#tool-input").fill("name,note\nAhmad,hello");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Ahmad/);

  await page.locator("#tool-input").fill('name,note\nAhmad,"unfinished');
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("CSV contains an unclosed quoted field.");
  await expect(page.locator("#tool-status")).toHaveClass(/text-red-600/);
  await expect(page.locator("#tool-output")).toHaveValue("");
  await expect(page.locator("#result-meta")).toHaveText("No result");

  await page.getByRole("button", { name: /download/i }).click();
  await expect(page.locator("#tool-status")).toContainText("There is no result to download.");
});
test("word counter rejects whitespace-only input without stale output", async ({ page }) => {
  await page.goto("/tools/word-counter/");
  await page.locator("#tool-input").fill("   \n  \t  ");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("Please enter some input first.");
  await expect(page.locator("#tool-status")).toHaveClass(/text-red-600/);
  await expect(page.locator("#tool-output")).toHaveValue("");
});


test("review rating distribution uses CSP-compatible progress indicators", async ({ page }) => {
  await page.route("**/api/reviews?tool=word-counter", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        reviews: [],
        summary: { count: 4, average: 4.5, distribution: [0, 0, 0, 2, 2] }
      })
    });
  });
  await page.goto("/tools/word-counter/");
  const bars = page.locator(".review-distribution progress");
  await expect(bars).toHaveCount(5);
  await expect(bars.nth(0)).toHaveAttribute("max", "100");
  await expect(bars.nth(0)).toHaveJSProperty("value", 50);
  await expect(bars.nth(1)).toHaveJSProperty("value", 50);
  await expect(bars.nth(2)).toHaveJSProperty("value", 0);
  await expect(bars.nth(0)).not.toHaveAttribute("style", /.+/);
  await expect(bars.nth(0)).toHaveAttribute("aria-valuetext", "2 of 4 reviews");
});


test("homepage categories reveal only one category's tools at a time", async ({ page }) => {
  await page.goto("/");
  const accordions = page.locator(".category-accordion");
  await expect(accordions).toHaveCount(categories.length);
  for (let index = 0; index < categories.length; index++) {
    const item = accordions.nth(index);
    await expect(item).toHaveJSProperty("open", false);
    await item.locator("summary").click();
    await expect(item).toHaveJSProperty("open", true);
    const expected = tools.filter((tool) => tool.category === categories[index].slug);
    await expect(item.locator(".category-tool-link")).toHaveCount(expected.length);
    for (const tool of expected) {
      await expect(item.getByRole("link", { name: new RegExp(tool.name) })).toHaveAttribute("href", `/tools/${tool.slug}/`);
    }
    if (index > 0) await expect(accordions.nth(index - 1)).toHaveJSProperty("open", false);
  }
});

test("tablet navigation switches to the compact accessible menu without horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 900 });
  await page.goto("/");
  await expect(page.locator(".desktop-nav")).toBeHidden();
  await expect(page.locator(".mobile-menu summary")).toBeVisible();
  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
});


test("skip link is the first keyboard stop and moves to main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await expect(skipLink).toHaveAttribute("href", "#main-content");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
});

test("mobile navigation and category accordions work with keyboard activation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const menuToggle = page.locator(".mobile-menu summary");
  await menuToggle.focus();
  await expect(menuToggle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();

  const firstCategory = page.locator(".category-accordion").first();
  const categoryToggle = firstCategory.locator("summary");
  await categoryToggle.focus();
  await expect(categoryToggle).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(firstCategory).toHaveJSProperty("open", true);
  await expect(firstCategory.locator(".category-tool-link").first()).toBeVisible();
});


test("JSON formatter rejects malformed JSON and clears previous results", async ({ page }) => {
  await page.goto("/tools/json-formatter/");
  await page.locator("#tool-input").fill('{"valid":true}');
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/"valid": true/);

  await page.locator("#tool-input").fill('{"broken":');
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toHaveClass(/text-red-600/);
  await expect(page.locator("#tool-output")).toHaveValue("");
  await expect(page.locator("#result-meta")).toHaveText("No result");
});

test("HTML encoder and decoder round-trip special characters safely", async ({ page }) => {
  await page.goto("/tools/html-encoder-decoder/");
  const source = '<div title="A & B">Toolora</div>';
  await page.locator("#tool-input").fill(source);
  await page.getByRole("button", { name: /run tool/i }).click();
  const encoded = await page.locator("#tool-output").inputValue();
  expect(encoded).toContain("&lt;div");
  expect(encoded).not.toContain("<div");

  await page.locator("#tool-input").fill("decode:" + encoded);
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(source);
});

test("number system converter rejects digits outside the selected base", async ({ page }) => {
  await page.goto("/tools/number-system-converter/");
  await page.locator("#tool-input").fill("102");
  await page.locator("#from-base").fill("2");
  await page.locator("#to-base").fill("16");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("not valid in base 2");
  await expect(page.locator("#tool-output")).toHaveValue("");
});

test("XML formatter rejects malformed markup without producing output", async ({ page }) => {
  await page.goto("/tools/xml-formatter/");
  await page.locator("#tool-input").fill("<root><item></root>");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("Invalid XML");
  await expect(page.locator("#tool-output")).toHaveValue("");
});

test("lorem ipsum generator clamps paragraph requests to its supported maximum", async ({ page }) => {
  await page.goto("/tools/lorem-ipsum-generator/");
  await page.locator("#tool-input").fill("999");
  await page.getByRole("button", { name: /run tool/i }).click();
  const result = await page.locator("#tool-output").inputValue();
  expect(result.split("\n").filter((paragraph) => paragraph.trim().length > 0)).toHaveLength(20);
  await expect(page.locator("#result-meta")).toHaveText("20 paragraphs");
});

test("percentage calculator handles a zero denominator explicitly", async ({ page }) => {
  await page.goto("/tools/percentage-calculator/");
  await page.locator("#percent-value").fill("5");
  await page.locator("#percent-total").fill("0");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/5 is undefined of 0/);
});



test("balanced mid-tone theme is fixed and no theme switcher is shown", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".theme-toggle")).toHaveCount(0);
  await expect(page.locator("html")).not.toHaveAttribute("data-theme");
  await expect.poll(() => page.locator("body").evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe("rgb(232, 237, 243)");
  await expect.poll(() => page.locator(".category-card").first().evaluate((element) => getComputedStyle(element).backgroundColor))
    .toBe("rgb(240, 242, 245)");
});

test("HTML formatter prettifies nested markup as inert text", async ({ page }) => {
  await page.goto("/tools/html-formatter/");
  await page.locator("#tool-input").fill("<main><h1>Toolora</h1><p>Useful <strong>tools</strong></p></main>");
  await page.getByRole("button", { name: /run tool/i }).click();
  const output = await page.locator("#tool-output").inputValue();
  expect(output).toContain("<main>");
  expect(output).toContain("<h1>Toolora</h1>");
  expect(output).toContain("<strong>tools</strong>");
});

test("CSS formatter preserves quoted semicolons and formats declarations", async ({ page }) => {
  await page.goto("/tools/css-formatter/");
  await page.locator("#tool-input").fill('.card{content:"a;b";color:#123456;padding:8px}');
  await page.getByRole("button", { name: /run tool/i }).click();
  const output = await page.locator("#tool-output").inputValue();
  expect(output).toContain(".card {");
  expect(output).toContain('content: "a;b";');
  expect(output).toContain("color: #123456;");
  expect(output).toContain("padding: 8px;");
  await page.locator("#tool-input").fill(".card:hover{color:#123456}");
  await page.getByRole("button", { name: /run tool/i }).click();
  const pseudoOutput = await page.locator("#tool-output").inputValue();
  expect(pseudoOutput).toContain(".card:hover {");
  expect(pseudoOutput).toContain("color: #123456;");
});

test("meta tag generator escapes values and requires HTTPS URLs", async ({ page }) => {
  await page.goto("/tools/meta-tag-generator/");
  await page.locator("#tool-input").fill('A "useful" page');
  await page.locator("#meta-description").fill("A practical guide for Toolora users.");
  await page.locator("#meta-url").fill("https://example.com/tools/example/");
  await page.locator("#meta-image").fill("https://example.com/social.png");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/A &quot;useful&quot; page/);
  await expect(page.locator("#tool-output")).toHaveValue(/og:image/);
  await page.locator("#meta-url").fill("javascript:alert(1)");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("HTTPS URL");
  await expect(page.locator("#tool-output")).toHaveValue("");
});

test("robots.txt generator validates paths and adds sitemap directives", async ({ page }) => {
  await page.goto("/tools/robots-txt-generator/");
  await page.locator("#tool-input").fill("/admin/" + String.fromCharCode(10) + "/private/");
  await page.locator("#sitemap-url").fill("https://example.com/sitemap.xml");
  await page.getByRole("button", { name: /run tool/i }).click();
  const output = await page.locator("#tool-output").inputValue();
  expect(output).toContain("User-agent: *");
  expect(output).toContain("Allow: /");
  expect(output).toContain("Disallow: /admin/");
  expect(output).toContain("Disallow: /private/");
  expect(output).toContain("Sitemap: https://example.com/sitemap.xml");
  await page.locator("#tool-input").fill("https://evil.example");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("must start with /");
});

test("color contrast checker reports WCAG pass and fail thresholds", async ({ page }) => {
  await page.goto("/tools/color-contrast-checker/");
  await page.locator("#tool-input").fill("#000000");
  await expect(page.locator("#contrast-background")).toHaveValue("#FFFFFF");
  await page.locator("#contrast-background").fill("#FFFFFF");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Contrast ratio: 21.00:1/);
  await expect(page.locator("#tool-output")).toHaveValue(/WCAG AAA normal text \(7:1\): PASS/);
  await page.locator("#contrast-background").fill("#707070");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/WCAG AA normal text \(4.5:1\): FAIL/);
});


const tinyWebmFixture = Buffer.from("GkXfo59ChoEBQveBAULygQRC84EIQoKEd2VibUKHgQJChYECGFOAZwEAAAAAAALpEU2bdLpNu4tTq4QVSalmU6yBoU27i1OrhBZUrmtTrIHWTbuMU6uEElTDZ1OsggEjTbuMU6uEHFO7a1OsggLT7AEAAAAAAABZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAVSalmsCrXsYMPQkBNgIxMYXZmNjEuNy4xMDNXQYxMYXZmNjEuNy4xMDNEiYhAgsAAAAAAABZUrmvIrgEAAAAAAAA/14EBc8WIj7DMGFTr/RacgQAitZyDdW5kiIEAhoVWX1ZQOIOBASPjg4QF9eEA4JCwgSC6gRiagQJVsIRVuYEBElTDZ/tzc59jwIBnyJlFo4dFTkNPREVSRIeMTGF2ZjYxLjcuMTAzc3PWY8CLY8WIj7DMGFTr/RZnyKFFo4dFTkNPREVSRIeUTGF2YzYxLjE5LjEwMSBsaWJ2cHhnyKFFo4hEVVJBVElPTkSHkzAwOjAwOjAwLjYwMDAwMDAwMAAfQ7Z1QSrngQCjvoEAAIDQAgCdASogABgAAEcIhYWImYSIAgICdaoD+AIIISmecP7/TRL//Eqn8SqfxKp/8Sqf/Rh/DD+GH94Qo62BAGQA8QEABRCsABgMUU+Q25RwQ3sA/vJmr/9cB+cB+cB/Mt9TA/Dw/D4CqACjrIEAyADRAQAFEKwAGAAqV/QMALXMAP7yZq//XAfnAfnAfzLfUwPw8Pw+AqgAo6yBASwA0QEABRCsABgAKlf0DAC1zAD+8mav/1wH5wH5wH8y31MD8PD8PgKoAKOsgQGQANEBAAUQrAAYACpX9AwAtcwA/vJmr/9cB+cB+cB/Mt9TA/Dw/D4CqACjrIEB9ADRAQAFEKwAGAAqV/QMALXMAP7yZq//XAfnAfnAfzLfUwPw8Pw+AqgAHFO7a5G7j7OBALeK94EB8YIBo/CBAw==", "base64");

test("video metadata viewer reads a local WebM file", async ({ page }) => {
  await page.goto("/tools/video-metadata-viewer/");
  await page.locator("#file-input").setInputFiles({ name: "sample.webm", mimeType: "video/webm", buffer: tinyWebmFixture });
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-output")).toHaveValue(/Dimensions: 32 × 24/, { timeout: 15000 });
  await expect(page.locator("#tool-status")).toContainText("read locally");
});

test("video thumbnail maker exports a frame from a local WebM file", async ({ page }) => {
  await page.goto("/tools/video-thumbnail-maker/");
  await page.locator("#file-input").setInputFiles({ name: "sample.webm", mimeType: "video/webm", buffer: tinyWebmFixture });
  await page.locator("#thumbnail-time").fill("0.2");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("thumbnail created locally", { timeout: 15000 });
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "toolora-video-thumbnail.jpg");
});

test("audio to WAV converts a small local PCM WAV and prepares a download", async ({ page }) => {
  const sampleRate = 8000;
  const frames = 800;
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + frames * 2, 4); wav.write("WAVE", 8);
  wav.write("fmt ", 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) wav.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sampleRate) * 12000), 44 + i * 2);
  await page.goto("/tools/audio-to-wav/");
  await page.locator("#file-input").setInputFiles({ name: "tone.wav", mimeType: "audio/wav", buffer: wav });
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("WAV file created locally", { timeout: 15000 });
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "toolora-audio.wav");
});

test("direct media downloader refuses social share URLs instead of scraping them", async ({ page }) => {
  await page.goto("/tools/direct-media-downloader/");
  await page.locator("#tool-input").fill("https://www.youtube.com/watch?v=example");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("official download or export option");
});


test("direct media downloader saves a public direct file when CORS permits it", async ({ page }) => {
  await page.route("https://media.example.test/clip.mp4", async (route) => {
    await route.fulfill({
      status: 200,
      headers: {
        "access-control-allow-origin": "*",
        "content-type": "video/mp4",
        "content-disposition": 'attachment; filename="clip.mp4"'
      },
      body: Buffer.from([0, 0, 0, 24, 102, 116, 121, 112])
    });
  });
  await page.goto("/tools/direct-media-downloader/");
  await page.locator("#tool-input").fill("https://media.example.test/clip.mp4");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("retrieved");
  const download = page.waitForEvent("download");
  await page.locator("#download-result").click();
  expect((await download).suggestedFilename()).toBe("clip.mp4");
});

test("audio trimmer exports only the requested sample range as WAV", async ({ page }) => {
  const sampleRate = 8000;
  const frames = 8000;
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + frames * 2, 4); wav.write("WAVE", 8);
  wav.write("fmt ", 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) wav.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sampleRate) * 12000), 44 + i * 2);
  await page.goto("/tools/audio-trimmer/");
  await page.locator("#file-input").setInputFiles({ name: "tone.wav", mimeType: "audio/wav", buffer: wav });
  await page.locator("#audio-start").fill("0.2");
  await page.locator("#audio-end").fill("0.7");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("WAV file created locally", { timeout: 15000 });
  await expect(page.locator("#tool-output")).toHaveValue(/0.20–0.70 seconds/);
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "toolora-audio-trim.wav");
});


test("MP4 to MP3 converter encodes a local audio track with selected bitrate", async ({ page }) => {
  const sampleRate = 44100;
  const frames = 4410;
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + frames * 2, 4); wav.write("WAVE", 8);
  wav.write("fmt ", 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) wav.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sampleRate) * 12000), 44 + i * 2);
  await page.goto("/tools/mp4-to-mp3/");
  await page.locator("#file-input").setInputFiles({ name: "sample.wav", mimeType: "audio/wav", buffer: wav });
  await page.locator("#mp3-bitrate").selectOption("192");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("MP3 created locally", { timeout: 30000 });
  await expect(page.locator("#tool-output")).toHaveValue(/Audio bitrate: 192 kbps/);
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "sample.mp3");
});


const createConverterTestWav = () => {
  const sampleRate = 44100;
  const frames = 4410;
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + frames * 2, 4); wav.write("WAVE", 8);
  wav.write("fmt ", 12); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) wav.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 440 * i / sampleRate) * 12000), 44 + i * 2);
  return wav;
};

test("universal audio converter exports M4A with selectable AAC bitrate", async ({ page }) => {
  await page.goto("/tools/audio-format-converter/");
  await page.locator("#file-input").setInputFiles({ name: "voice.wav", mimeType: "audio/wav", buffer: createConverterTestWav() });
  await page.locator("#audio-output-format").selectOption("m4a");
  await page.locator("#audio-bitrate").selectOption("192");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("M4A created locally", { timeout: 30000 });
  await expect(page.locator("#tool-output")).toHaveValue(/Output format: M4A/);
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "voice.m4a");
});

test("universal audio converter exports a genuine FLAC file", async ({ page }) => {
  await page.goto("/tools/audio-format-converter/");
  await page.locator("#file-input").setInputFiles({ name: "voice.wav", mimeType: "audio/wav", buffer: createConverterTestWav() });
  await page.locator("#audio-output-format").selectOption("flac");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("FLAC created locally", { timeout: 30000 });
  await expect(page.locator("#tool-output")).toHaveValue(/Encoding: lossless FLAC/);
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "voice.flac");
});

test("video editing workspaces expose bounded local export controls", async ({ page }) => {
  await page.goto("/tools/video-trimmer/");
  await expect(page.locator("#file-input")).toHaveAttribute("accept", /video/);
  await expect(page.locator("#video-start")).toHaveValue("0");
  await expect(page.locator("#video-end")).toHaveValue("0");

  await page.goto("/tools/video-compressor/");
  await expect(page.locator("#video-bitrate")).toBeVisible();
  await expect(page.locator("#video-bitrate")).toHaveValue("1000000");

  await page.goto("/tools/video-resizer/");
  await expect(page.locator("#video-width")).toBeVisible();
  await expect(page.locator("#video-width")).toHaveValue("1280");
});

test("video trimmer exports a short generated local WebM clip", async ({ page }) => {
  await page.goto("/tools/video-trimmer/");
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable.");
    const stream = canvas.captureStream(12);
    const mimeType = ["video/webm;codecs=vp8", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error("WebM recording unavailable in this test browser.");
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const finished = new Promise<Blob>((resolve) => { recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType })); });
    recorder.start();
    let frame = 0;
    const draw = () => {
      context.fillStyle = frame++ % 2 ? "#2563eb" : "#e11d48";
      context.fillRect(0, 0, 64, 64);
    };
    draw();
    const interval = window.setInterval(draw, 80);
    await new Promise((resolve) => window.setTimeout(resolve, 1200));
    window.clearInterval(interval);
    recorder.stop();
    const blob = await finished;
    stream.getTracks().forEach((track) => track.stop());
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  });
  await page.locator("#file-input").setInputFiles({ name: "sample.webm", mimeType: "video/webm", buffer: Buffer.from(base64, "base64") });
  await page.locator("#video-end").fill("0.7");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("Video exported locally", { timeout: 20000 });
  await expect(page.locator("#tool-output")).toHaveValue(/WebM/);
});

test("video to GIF maker creates a valid animated GIF locally", async ({ page }) => {
  await page.goto("/tools/video-to-gif/");
  await expect(page.locator("#gif-start")).toHaveValue("0");
  await expect(page.locator("#gif-duration")).toHaveValue("3");
  await expect(page.locator("#gif-width")).toHaveValue("320");
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable.");
    const stream = canvas.captureStream(12);
    const mimeType = ["video/webm;codecs=vp8", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error("WebM recording unavailable in this test browser.");
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const finished = new Promise<Blob>((resolve) => { recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType })); });
    recorder.start();
    let frame = 0;
    const draw = () => {
      context.fillStyle = frame++ % 2 ? "#16a34a" : "#f59e0b";
      context.fillRect(0, 0, 64, 64);
    };
    draw();
    const interval = window.setInterval(draw, 80);
    await new Promise((resolve) => window.setTimeout(resolve, 1400));
    window.clearInterval(interval);
    recorder.stop();
    const blob = await finished;
    stream.getTracks().forEach((track) => track.stop());
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  });
  await page.locator("#file-input").setInputFiles({ name: "sample.webm", mimeType: "video/webm", buffer: Buffer.from(base64, "base64") });
  await page.locator("#gif-duration").fill("1");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("GIF created locally", { timeout: 20000 });
  await expect(page.locator("#tool-output")).toHaveValue(/Animated GIF/);
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "sample.gif");
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#download-result").click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  if (!stream) throw new Error("GIF download stream unavailable.");
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks);
  expect(bytes.subarray(0, 6).toString("ascii")).toBe("GIF89a");
  expect(bytes[bytes.length - 1]).toBe(0x3b);
  const decoded = await page.evaluate(async (base64) => {
    const binary = atob(base64);
    const data = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) data[i] = binary.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([data], { type: "image/gif" }));
    const image = new Image();
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error("Browser could not decode the generated GIF.")); image.src = url; });
    const dimensions = { width: image.naturalWidth, height: image.naturalHeight };
    URL.revokeObjectURL(url);
    return dimensions;
  }, bytes.toString("base64"));
  expect(decoded).toEqual({ width: 64, height: 64 });
});

test("homepage avoids referral marketing copy while dedicated disclosure remains transparent", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).not.toContainText(/may earn a commission/i);
  await page.goto("/disclosure/");
  await expect(page.getByRole("heading", { name: /affiliate & advertising disclosure/i })).toBeVisible();
  await expect(page.locator("body")).toContainText("commercial referral relationship");
});
