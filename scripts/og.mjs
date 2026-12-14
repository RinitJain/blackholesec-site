// Renders /og.jpg (1200x630 social card) and /apple-touch-icon.png (180x180).
// Text is converted to outlines so the build doesn't depend on system fonts.
import sharp from "sharp";
import opentype from "opentype.js";
import { readFile, writeFile } from "node:fs/promises";

const TTF = {
  light: "https://fonts.gstatic.com/s/unbounded/v12/Yq6F-LOTXCb04q32xlpat-6uR42XTqtG6xjx040.ttf",
  bold: "https://fonts.gstatic.com/s/unbounded/v12/Yq6F-LOTXCb04q32xlpat-6uR42XTqtG6__2040.ttf",
  mono: "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbY2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8-qxjPQ.ttf",
};
async function font(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`ttf ${url}: HTTP ${res.status}`);
  const buf = await res.arrayBuffer();
  return opentype.parse(buf);
}
const [light, bold, mono] = await Promise.all([font(TTF.light), font(TTF.bold), font(TTF.mono)]);
const path = (f, text, x, y, size, ls = 0) => {
  if (!ls) return f.getPath(text, x, y, size).toPathData(2);
  let d = "", cx = x;
  for (const ch of text) { d += f.getPath(ch, cx, y, size).toPathData(2); cx += f.getAdvanceWidth(ch, size) + ls; }
  return d;
};

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<defs>
  <linearGradient id="acc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a52"/><stop offset=".35" stop-color="#ffd7a8"/><stop offset=".55" stop-color="#fff6ea"/><stop offset=".78" stop-color="#b9d2ff"/><stop offset="1" stop-color="#a58bff"/></linearGradient>
  <radialGradient id="glow" cx="930" cy="315" r="330" gradientUnits="userSpaceOnUse"><stop offset=".3" stop-color="#ff9a52" stop-opacity=".55"/><stop offset=".55" stop-color="#a58bff" stop-opacity=".16"/><stop offset="1" stop-color="#020207" stop-opacity="0"/></radialGradient>
  <linearGradient id="disk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a52" stop-opacity=".2"/><stop offset=".3" stop-color="#ffd7a8"/><stop offset=".5" stop-color="#fff6ea"/><stop offset=".75" stop-color="#b9d2ff"/><stop offset="1" stop-color="#a58bff" stop-opacity=".2"/></linearGradient>
  <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#020207"/><stop offset=".48" stop-color="#020207" stop-opacity=".9"/><stop offset=".7" stop-color="#020207" stop-opacity="0"/></linearGradient>
</defs>
<rect width="1200" height="630" fill="#020207"/>
<circle cx="930" cy="315" r="330" fill="url(#glow)"/>
<ellipse cx="930" cy="315" rx="300" ry="50" fill="none" stroke="url(#disk)" stroke-width="10" opacity=".9"/>
<circle cx="930" cy="315" r="122" fill="none" stroke="#ffd7a8" stroke-width="3" opacity=".8"/>
<circle cx="930" cy="315" r="112" fill="#000"/>
<path d="M630 315 A300 50 0 0 0 1230 315" fill="none" stroke="url(#disk)" stroke-width="10"/>
<rect width="1200" height="630" fill="url(#fade)"/>
<path d="${path(mono, "BLACKHOLE SEC", 80, 120, 22, 5)}" fill="#ffae6b"/>
<path d="${path(light, "AI power in.", 76, 300, 78)}" fill="#ecebf5"/>
<path d="${path(bold, "No secrets out.", 76, 395, 78)}" fill="url(#acc)"/>
<path d="${path(mono, "Local-first security for AI coding  /  blackholesec.ai", 80, 530, 22)}" fill="#9a99b0"/>
</svg>`;
await writeFile("dist/og.jpg", await sharp(Buffer.from(og)).jpeg({ quality: 88, mozjpeg: true }).toBuffer());

const fav = await readFile("favicon.svg");
await writeFile("dist/apple-touch-icon.png", await sharp(fav, { density: 400 }).resize(180, 180).png().toBuffer());
console.log("og.jpg and apple-touch-icon.png rendered");
