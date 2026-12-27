const { chromium } = require("playwright-core");
const fs = require("node:fs"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const { pathToFileURL } = require("node:url");
const XLSX = require("xlsx");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ offline: true });
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("request", (r) => {
      if (/^http/.test(r.url())) errors.push(r.url());
    });
    p.on("dialog", (d) => d.accept());
    await p.goto(pathToFileURL(path.resolve("dist/index.html")).href);
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const nav = (i) => p.locator("nav button").nth(i).click();
    await click("Load Built-in Demo (5 Findings)");
    await p.locator("header button").last().click();
    assert.match(await p.locator(".privacy").innerText(), /绝不离开/);
    await p.locator("header button").last().click();
    await nav(1);
    const c = p.locator("canvas");
    await p.waitForFunction(
      () => document.querySelector("canvas")?.width === 800,
    );
    async function drag(x, y) {
      const b = await c.boundingBox();
      await p.mouse.move(b.x + b.width * x, b.y + b.height * y);
      await p.mouse.down();
      await p.mouse.move(
        b.x + b.width * (x + 0.1),
        b.y + b.height * (y + 0.1),
        { steps: 5 },
      );
      await p.mouse.up();
    }
    await drag(0.3, 0.3);
    await click("Redact");
    await drag(0.1, 0.1);
    await p.waitForFunction(
      () =>
        document
          .querySelector("canvas")
          .getContext("2d")
          .getImageData(120, 75, 1, 1).data[0] === 0,
    );
    const sample = JSON.parse(
      fs.readFileSync("samples/demo-audit-session.json"),
    );
    await p
      .locator("input[type=file]")
      .setInputFiles({
        name: "test.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          sample.screenshots[1].dataUrl.split(",")[1],
          "base64",
        ),
      });
    await p.getByText("test.png").waitFor();
    await nav(2);
    await click("High");
    assert.equal(await p.locator("article").count(), 2);
    await click("All");
    await p.locator("article button").first().click();
    await click("Save finding");
    await nav(3);
    const downloads = {};
    for (const b of await p.locator(".export button").all()) {
      if ((await b.innerText()).includes("Copy")) continue;
      const [d] = await Promise.all([p.waitForEvent("download"), b.click()]);
      const name = d.suggestedFilename();
      downloads[name] = fs.readFileSync(await d.path());
      console.log(name, downloads[name].length);
    }
    assert.equal(Object.keys(downloads).length, 7);
    assert.deepEqual(XLSX.read(downloads["ux_audit_issues.xlsx"]).SheetNames, [
      "Summary",
      "Findings",
    ]);
    assert.match(downloads["ux_audit_issues.csv"].toString(), /UX-05/);
    for (const lang of ["en", "zh"]) {
      const html = downloads["ux_audit_report_" + lang + ".html"].toString();
      assert(!html.includes(sample.screenshots[0].dataUrl));
      assert.match(
        downloads["audit_summary_" + lang + ".md"].toString(),
        /UX-05/,
      );
      const q = await browser.newPage({ offline: true });
      await q.setContent(html);
      assert.equal(await q.locator("img").count(), 5);
      assert.deepEqual(
        await q
          .locator("img")
          .first()
          .evaluate(async (img) => {
            await img.decode();
            const g = document.createElement("canvas").getContext("2d");
            g.drawImage(img, 0, 0);
            return [...g.getImageData(120, 75, 1, 1).data];
          }),
        [0, 0, 0, 255],
      );
      await q.close();
    }
    const json = downloads["audit_session.json"];
    assert.equal(JSON.parse(json).screenshots[0].annotations.length, 3);
    await nav(0);
    await click("New audit");
    await p
      .locator("input[type=file]")
      .setInputFiles({
        name: "restore.json",
        mimeType: "application/json",
        buffer: json,
      });
    await p.getByText("5 Screenshots").waitFor();
    await nav(1);
    await p.waitForFunction(
      () =>
        document.querySelector("canvas")?.width === 800 &&
        document
          .querySelector("canvas")
          .getContext("2d")
          .getImageData(120, 75, 1, 1).data[0] === 0,
    );
    await p.setViewportSize({ width: 375, height: 812 });
    for (let i = 0; i < 4; i++) {
      await nav(i);
      assert(
        await p.evaluate(() => document.documentElement.scrollWidth <= 375),
        "overflow " + i,
      );
    }
    assert.deepEqual(errors, []);
    console.log("Offline smoke passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
