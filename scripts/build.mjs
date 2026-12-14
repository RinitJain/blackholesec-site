// Static build for Vercel: copies the site into dist/, fetches the self-hosted
// fonts from pinned Google Fonts URLs, and renders the touch icon and social card.
// Visitors never contact a third party.
import { mkdir, copyFile, writeFile, readFile, access } from "node:fs/promises";
import { join } from "node:path";

const out = "dist";
const files = ["index.html", "styles.css", "main.js", "film.js", "favicon.svg", "robots.txt"];
const optional = ["founder.webp", "explainer.mp4", "explainer-poster.jpg"];
const fonts = {
  "Unbounded.woff2": "https://fonts.gstatic.com/s/unbounded/v12/Yq6W-LOTXCb04q32xlpwu8Zf.woff2",
  "HankenGrotesk.woff2": "https://fonts.gstatic.com/s/hankengrotesk/v12/ieVn2YZDLWuGJpnzaiwFXS9tYtpd59A.woff2",
  "HankenGrotesk-italic.woff2": "https://fonts.gstatic.com/s/hankengrotesk/v12/ieVl2YZDLWuGJpnzaiwFXS9tYtpY19K7DQ.woff2",
  "JetBrainsMono.woff2": "https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwg.woff2",
};
const exists = (p) => access(p).then(() => true, () => false);

await mkdir(join(out, "fonts"), { recursive: true });
for (const f of files) await copyFile(f, join(out, f));
for (const f of optional) if (await exists(f)) await copyFile(f, join(out, f));

for (const [name, url] of Object.entries(fonts)) {
  const local = join("fonts", name);
  if (await exists(local)) { await copyFile(local, join(out, "fonts", name)); continue; }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`font ${name}: HTTP ${res.status}`);
  await writeFile(join(out, "fonts", name), Buffer.from(await res.arrayBuffer()));
}

// When the explainer video is in the repo, it replaces the live animation.
if (await exists("explainer.mp4")) {
  let html = await readFile(join(out, "index.html"), "utf8");
  const poster = (await exists("explainer-poster.jpg")) ? ' poster="/explainer-poster.jpg"' : "";
  html = html
    .replace(/<!-- FILM:START -->[\s\S]*?<!-- FILM:END -->/,
      `<video class="film-video" src="/explainer.mp4"${poster} controls playsinline muted loop preload="metadata" aria-label="Blackhole Sec explainer: code stays inside the boundary while AI power comes in through a guarded gate."></video>`)
    .replace('class="film-frame"', 'class="film-frame is-video"')
    .replace('<script src="/film.js" defer></script>', "");
  await writeFile(join(out, "index.html"), html);
}

await import("./og.mjs");
console.log("built", out);
