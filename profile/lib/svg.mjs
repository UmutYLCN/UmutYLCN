import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fontDir = path.resolve(
  __dirname,
  "../../node_modules/@fontsource/jetbrains-mono/files"
);

const FONT_BUFFERS = {
  400: null,
  700: null,
};

async function getFontBuffer(weight) {
  if (!FONT_BUFFERS[weight]) {
    const filename = `jetbrains-mono-latin-${weight}-normal.woff2`;
    FONT_BUFFERS[weight] = await readFile(path.join(fontDir, filename));
  }
  return FONT_BUFFERS[weight];
}

export function esc(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function shortHash(input) {
  return createHash("sha256").update(String(input)).digest("hex").slice(0, 7);
}

export function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  let truncated = false;

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) {
        truncated = true;
        current = "";
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (truncated && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] =
      last.length >= maxChars ? `${last.slice(0, maxChars - 1)}…` : `${last}…`;
  }
  return lines;
}

export function formatShortDate(iso) {
  if (!iso) return "—";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatNumber(n) {
  return Number(n ?? 0).toLocaleString("en-US");
}

export async function buildFontFacesCss(text) {
  const uniqueChars = [...new Set([" ", ...(text ?? "").split("")])].join("");
  const [buf400, buf700] = await Promise.all([getFontBuffer(400), getFontBuffer(700)]);
  const [sub400, sub700] = await Promise.all([
    subsetFont(buf400, uniqueChars, { targetFormat: "woff2" }),
    subsetFont(buf700, uniqueChars, { targetFormat: "woff2" }),
  ]);

  return [
    `@font-face { font-family: 'JetBrains Mono'; font-style: normal; font-weight: 400; src: url('data:font/woff2;base64,${sub400.toString("base64")}') format('woff2'); }`,
    `@font-face { font-family: 'JetBrains Mono'; font-style: normal; font-weight: 700; src: url('data:font/woff2;base64,${sub700.toString("base64")}') format('woff2'); }`,
  ].join("\n");
}

export async function wrapSvg({ width, height, theme, title, styles, body, textForFont }) {
  const fontCss = await buildFontFacesCss(textForFont);

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(title)}">
  <title>${esc(title)}</title>
  <style>
    ${fontCss}
    .mono {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    @media (prefers-reduced-motion: reduce) {
      * {
        animation: none !important;
        transition: none !important;
      }
    }
    ${styles}
  </style>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="16" fill="${theme.card}" stroke="${theme.border}" stroke-width="2" />
  ${body}
</svg>
`;
}
