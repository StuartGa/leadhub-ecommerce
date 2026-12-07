import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const htmlPath = join(__dirname, "especificacion-hosting.html");
const pdfPath = join(__dirname, "especificacion-hosting-san-patric.pdf");

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(readFileSync(htmlPath, "utf8"), { waitUntil: "networkidle" });
await page.pdf({
  path: pdfPath,
  format: "A4",
  printBackground: true,
  margin: { top: "0", right: "0", bottom: "0", left: "0" },
});
await browser.close();

console.log(`PDF generado: ${pdfPath}`);
