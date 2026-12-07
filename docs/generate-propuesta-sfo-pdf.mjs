/**
 * Genera PDF desde el HTML (requiere Playwright + Chromium, o Chrome del sistema).
 * Alternativa estable sin browser: python docs/generate-propuesta-sfo-pdf.py
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = dirname(fileURLToPath(import.meta.url));
const htmlPath = join(__dirname, "propuesta-sfo.html");
const pdfPath = join(__dirname, "propuesta-comercial-sfo.pdf");

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
});
const page = await browser.newPage();
await page.setContent(readFileSync(htmlPath, "utf8"), { waitUntil: "load" });
await page.pdf({
  path: pdfPath,
  format: "A4",
  printBackground: true,
  margin: { top: "0", right: "0", bottom: "0", left: "0" },
});
await browser.close();

console.log(`PDF generado: ${pdfPath}`);
