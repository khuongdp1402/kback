/**
 * Dev-only: regenerate PWA/app icons from public/icons/mascot.svg.
 * Run: npx tsx scripts/render-icons.ts   (uses `npx @resvg/resvg-js-cli`, not a project dependency)
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const root = path.resolve(__dirname, "..");
const BG = "#FCC988";
const inner = readFileSync(path.join(root, "public/icons/mascot.svg"), "utf8")
  .replace(/<svg[^>]*>/, "")
  .replace("</svg>", "");

// pig fills `scale` of the canvas width, centered (viewBox 120x100)
function wrap(scale: number) {
  const w = 120 * (1 / scale);
  const x = (w - 120) / 2;
  const y = (w - 100) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}"><rect width="${w}" height="${w}" fill="${BG}"/><g transform="translate(${x} ${y})">${inner}</g></svg>`;
}

const tmp = mkdtempSync(path.join(tmpdir(), "kback-icons-"));
function render(svg: string, size: number, out: string) {
  const src = path.join(tmp, `${path.basename(out)}.svg`);
  writeFileSync(src, svg);
  execFileSync("npx", ["--yes", "@resvg/resvg-js-cli", "--fit-width", String(size), src, out], { stdio: "inherit" });
}

const dir = path.join(root, "public/icons");
for (const s of [192, 256, 384, 512]) render(wrap(0.8), s, path.join(dir, `icon-${s}.png`));
render(wrap(0.6), 512, path.join(dir, "icon-maskable-512.png"));

// Android adaptive icon layers: transparent bg, mascot inside the central 66% safe zone (432-multiple canvas).
function wrapTransparent(scale: number, mono: boolean) {
  const w = 120 * (1 / scale);
  const x = (w - 120) / 2;
  const y = (w - 100) / 2;
  // monochrome: every painted shape becomes solid black (Android tints it); detail strokes/eyes cut out in white-less form
  const body = mono
    ? inner
        .replace(/fill="(?!none)[^"]*"/g, 'fill="#000"')
        .replace(/stroke="[^"]*"/g, 'stroke="#000"')
        .replace(/\sopacity="[^"]*"/g, "")
    : inner;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w}"><g transform="translate(${x} ${y})">${body}</g></svg>`;
}
render(wrapTransparent(0.6, false), 1024, path.join(root, "mobile/assets/android-icon-foreground.png"));
render(wrapTransparent(0.6, true), 1024, path.join(root, "mobile/assets/android-icon-monochrome.png"));

for (const f of ["icon.png", "adaptive-icon.png", "splash-icon.png"]) {
  copyFileSync(path.join(dir, "icon-512.png"), path.join(root, "mobile/assets", f));
}
