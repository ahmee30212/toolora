import { expect, test, type Page } from "@playwright/test";

async function makeWebm(page: Page, width: number, height: number, durationMs = 1100) {
  const base64 = await page.evaluate(async ({ width, height, durationMs }) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas unavailable.");
    const stream = canvas.captureStream(12);
    const mimeType = ["video/webm;codecs=vp8", "video/webm"].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mimeType) throw new Error("WebM recording unavailable in this test browser.");
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const finished = new Promise<Blob>((resolve) => {
      recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    });
    recorder.start(200);
    let frame = 0;
    const draw = () => {
      context.fillStyle = frame++ % 2 ? "#2563eb" : "#e11d48";
      context.fillRect(0, 0, width, height);
      context.fillStyle = "#ffffff";
      context.fillRect(frame % Math.max(1, width - 20), Math.floor(height / 3), Math.min(20, width), Math.min(20, height));
    };
    draw();
    const interval = window.setInterval(draw, 80);
    await new Promise((resolve) => window.setTimeout(resolve, durationMs));
    window.clearInterval(interval);
    recorder.stop();
    const blob = await finished;
    stream.getTracks().forEach((track) => track.stop());
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary);
  }, { width, height, durationMs });
  return Buffer.from(base64, "base64");
}

test("video compressor exports a playable local WebM at the selected bitrate", async ({ page }) => {
  await page.goto("/tools/video-compressor/");
  const source = await makeWebm(page, 64, 64);
  await page.locator("#file-input").setInputFiles({
    name: "source.webm",
    mimeType: "video/webm",
    buffer: source
  });
  await page.locator("#video-bitrate").selectOption("1000000");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("Video exported locally", { timeout: 25000 });
  await expect(page.locator("#tool-output")).toHaveValue(/Output: 64 × 64 WebM/);
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "source-compressed.webm");
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#download-result").click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  if (!stream) throw new Error("Compressed video download stream unavailable.");
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks);
  expect(bytes.subarray(0, 4).toString("hex")).toBe("1a45dfa3");
  expect(bytes.length).toBeGreaterThan(128);
});

test("video resizer preserves aspect ratio when exporting a smaller local WebM", async ({ page }) => {
  await page.goto("/tools/video-resizer/");
  const source = await makeWebm(page, 1280, 720, 1300);
  await page.locator("#file-input").setInputFiles({
    name: "landscape.webm",
    mimeType: "video/webm",
    buffer: source
  });
  await page.locator("#video-width").selectOption("640");
  await page.getByRole("button", { name: /run tool/i }).click();
  await expect(page.locator("#tool-status")).toContainText("Video exported locally", { timeout: 30000 });
  await expect(page.locator("#tool-output")).toHaveValue(/Output: 640 × 360 WebM/);
  await expect(page.locator("#download-result")).toHaveAttribute("data-filename", "landscape-resized.webm");
  const downloadPromise = page.waitForEvent("download");
  await page.locator("#download-result").click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  if (!stream) throw new Error("Resized video download stream unavailable.");
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  const bytes = Buffer.concat(chunks);
  expect(bytes.subarray(0, 4).toString("hex")).toBe("1a45dfa3");
  expect(bytes.length).toBeGreaterThan(128);
});
