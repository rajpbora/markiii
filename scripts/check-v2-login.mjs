import { chromium } from "playwright";

const urls = [
  "http://localhost:3000/v2/login",
  "http://localhost:3001/v2/login",
  "http://localhost:3000/v2/login?next=%2Fv2%2Fdashboard",
];

for (const url of urls) {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(`console: ${msg.text()}`);
  });
  let status = null;
  try {
    const res = await page.goto(url, { waitUntil: "networkidle", timeout: 30000 });
    status = res?.status() ?? null;
    const bodyText = await page.locator("body").innerText();
    const hasInternalError = /internal server error/i.test(bodyText);
    console.log(JSON.stringify({ url, status, hasInternalError, title: await page.title(), errors, snippet: bodyText.slice(0, 200) }));
  } catch (e) {
    console.log(JSON.stringify({ url, error: String(e), errors }));
  }
  await browser.close();
}
