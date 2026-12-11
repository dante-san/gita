// Fails the build if the first download grows too big for cheap phones on slow data.
// Only counts files the home page loads straight away; parts loaded later (sign-in, admin) are free.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const DIST = join(import.meta.dirname, "..", "dist");
const LIMITS = { js: 110 * 1024, css: 15 * 1024 }; // after gzip

const html = await readFile(join(DIST, "index.html"), "utf8");
const files = [...html.matchAll(/(?:src|href)="\/gita\/(assets\/[^"]+\.(js|css))"/g)].map((m) => ({ path: m[1], type: m[2] }));

const totals = { js: 0, css: 0 };
for (const { path, type } of files) {
  const size = gzipSync(await readFile(join(DIST, path))).length;
  totals[type] += size;
  console.log(`${(size / 1024).toFixed(1).padStart(7)} KB  ${path}`);
}

let failed = false;
for (const type of ["js", "css"]) {
  const ok = totals[type] <= LIMITS[type];
  failed ||= !ok;
  console.log(`${ok ? "ok  " : "TOO BIG"} ${type}: ${(totals[type] / 1024).toFixed(1)} KB of ${LIMITS[type] / 1024} KB (gzip)`);
}
if (failed) process.exit(1);
