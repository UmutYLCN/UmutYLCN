import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildAvatarGrid } from "./lib/avatar.mjs";
import {
  renderAbout,
  renderFooter,
  renderHeader,
  renderLanguages,
  renderLinkCard,
  renderProjectCard,
  renderProjectsHeading,
  renderStack,
  renderStats,
  renderStreak,
} from "./lib/cards.mjs";
import { getSampleData } from "./lib/sampleData.mjs";
import { esc, wrapSvg } from "./lib/svg.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configPath = path.join(__dirname, "config.json");
const dataPath = path.join(__dirname, "data", "github.json");
const cardsDir = path.join(__dirname, "cards");

function buildReadme(config) {
  const picture = (baseName, alt, widthAttr) => [
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${baseName}-dark.svg" />`,
    `  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${baseName}-light.svg" />`,
    `  <img alt="${esc(alt)}" src="profile/cards/${baseName}-dark.svg" width="${widthAttr}" />`,
    `</picture>`,
  ].join("\n");

  const projectPair = (a, b) => [
    `<p align="center">`,
    `  <a href="${esc(a.url)}">`,
    picture(`project-${a._idx}`, `${a.name}: ${a.description}`, "49%"),
    `  </a>`,
    `  <a href="${esc(b.url)}">`,
    picture(`project-${b._idx}`, `${b.name}: ${b.description}`, "49%"),
    `  </a>`,
    `</p>`,
  ].join("\n");

  const indexedProjects = config.projects.map((p, idx) => ({ ...p, _idx: idx + 1 }));

  return [
    `<p align="center">`,
    picture("header", `${config.shortName} — ${config.role}`, "100%"),
    `</p>`,
    ``,
    `<p align="center">`,
    picture("about", "About me — git log", "100%"),
    `</p>`,
    ``,
    `<p align="center">`,
    picture("stack", `Tech stack: ${config.stack.join(", ")}`, "100%"),
    `</p>`,
    ``,
    `<p align="center">`,
    picture("stats", `${config.username} GitHub stats`, "49%"),
    picture("languages", `${config.username} top languages`, "49%"),
    `</p>`,
    ``,
    `<p align="center">`,
    picture("streak", `${config.username} contribution calendar and streak`, "100%"),
    `</p>`,
    ``,
    `<p align="center">`,
    picture("projects-heading", "Selected projects", "100%"),
    `</p>`,
    ``,
    projectPair(indexedProjects[0], indexedProjects[1]),
    ``,
    projectPair(indexedProjects[2], indexedProjects[3]),
    ``,
    `<p align="center">`,
    ...config.links.map((link, idx) =>
      [
        `  <a href="${esc(link.url)}">`,
        picture(`link-${idx + 1}`, `${link.label}: ${link.handle}`, "23%"),
        `  </a>`,
      ].join("\n")
    ),
    `</p>`,
    ``,
    `<p align="center">`,
    picture("footer", "git push origin main — Everything up-to-date", "100%"),
    `</p>`,
    ``,
  ].join("\n");
}

async function main() {
  const config = JSON.parse(await readFile(configPath, "utf8"));
  let data;
  let isSample = false;

  if (existsSync(dataPath)) {
    data = JSON.parse(await readFile(dataPath, "utf8"));
  } else {
    data = getSampleData(config.username);
    isSample = true;
  }

  const avatarFullPath = path.resolve(rootDir, config.avatar.path);
  const numShades = Math.max(1, (config.themes.dark?.avatarShades?.length ?? 8) - 1);
  const avatarGrid = await buildAvatarGrid(avatarFullPath, {
    size: config.avatar.gridSize ?? 60,
    cropCfg: config.avatar.crop,
    bgThreshold: config.avatar.bgThreshold ?? 24,
    fit: config.avatar.fit ?? "cover",
    vignette: config.avatar.vignette ?? 0,
    numShades,
  });

  await mkdir(cardsDir, { recursive: true });

  const renderTasks = [];
  for (const mode of ["light", "dark"]) {
    const theme = config.themes[mode];
    const items = [
      ["header", renderHeader(config, theme, mode, avatarGrid)],
      ["about", renderAbout(config, theme)],
      ["stack", renderStack(config, theme, mode)],
      ["stats", renderStats(theme, data, isSample)],
      ["languages", renderLanguages(theme, mode, data, isSample)],
      ["streak", renderStreak(theme, mode, data, isSample)],
      ["projects-heading", renderProjectsHeading(theme)],
      ...config.projects.map((p, idx) => [
        `project-${idx + 1}`,
        renderProjectCard(p, idx, theme),
      ]),
      ...config.links.map((l, idx) => [
        `link-${idx + 1}`,
        renderLinkCard(l, idx, theme),
      ]),
      ["footer", renderFooter(theme)],
    ];

    for (const [name, spec] of items) {
      renderTasks.push(
        (async () => {
          const svg = await wrapSvg({ ...spec, theme });
          await writeFile(path.join(cardsDir, `${name}-${mode}.svg`), svg, "utf8");
        })()
      );
    }
  }

  await Promise.all(renderTasks);
  await writeFile(path.join(rootDir, "README.md"), buildReadme(config), "utf8");

  console.log(
    `Rendered ${renderTasks.length} SVG cards (${isSample ? "sample data" : "live GitHub data"}) and updated README.md`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
