import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const MIME_TYPES = {
  ".svg": "image/svg+xml; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

function buildPreviewHtml(config, cacheKey) {
  const renderCardSet = (mode) => `
    <div class="readme-frame readme-${mode}">
      <div class="readme-badge">${mode.toUpperCase()} MODE · GitHub 896px width</div>
      <div class="stack">
        <img class="full" src="/profile/cards/header-${mode}.svg?t=${cacheKey}" alt="${config.shortName} header" />
        <img class="full" src="/profile/cards/about-${mode}.svg?t=${cacheKey}" alt="About git log" />
        <img class="full" src="/profile/cards/stack-${mode}.svg?t=${cacheKey}" alt="Tech stack" />
        <div class="pair">
          <img class="half" src="/profile/cards/stats-${mode}.svg?t=${cacheKey}" alt="GitHub stats" />
          <img class="half" src="/profile/cards/languages-${mode}.svg?t=${cacheKey}" alt="Languages" />
        </div>
        <img class="full" src="/profile/cards/streak-${mode}.svg?t=${cacheKey}" alt="Contribution streak" />
        <img class="full" src="/profile/cards/projects-heading-${mode}.svg?t=${cacheKey}" alt="Projects" />
        <div class="pair">
          <a href="${config.projects[0].url}" target="_blank" rel="noreferrer"><img class="half" src="/profile/cards/project-1-${mode}.svg?t=${cacheKey}" alt="${config.projects[0].name}" /></a>
          <a href="${config.projects[1].url}" target="_blank" rel="noreferrer"><img class="half" src="/profile/cards/project-2-${mode}.svg?t=${cacheKey}" alt="${config.projects[1].name}" /></a>
        </div>
        <div class="pair">
          <a href="${config.projects[2].url}" target="_blank" rel="noreferrer"><img class="half" src="/profile/cards/project-3-${mode}.svg?t=${cacheKey}" alt="${config.projects[2].name}" /></a>
          <a href="${config.projects[3].url}" target="_blank" rel="noreferrer"><img class="half" src="/profile/cards/project-4-${mode}.svg?t=${cacheKey}" alt="${config.projects[3].name}" /></a>
        </div>
        <div class="links-row">
          ${config.links
            .map(
              (link, idx) =>
                `<a href="${link.url}" target="_blank" rel="noreferrer"><img class="quarter" src="/profile/cards/link-${idx + 1}-${mode}.svg?t=${cacheKey}" alt="${link.label}" /></a>`
            )
            .join("\n          ")}
        </div>
        <img class="full" src="/profile/cards/footer-${mode}.svg?t=${cacheKey}" alt="git push origin main footer" />
      </div>
    </div>
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${config.username} — GitHub Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
      background: #0d1117;
      color: #e6edf3;
      transition: background 0.2s ease, color 0.2s ease;
    }
    body.mode-light {
      background: #ffffff;
      color: #1f2328;
    }
    body.mode-both {
      background: #161b22;
      color: #e6edf3;
    }
    .toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 20px;
      background: rgba(13, 17, 23, 0.92);
      border-bottom: 1px solid #30363d;
      backdrop-filter: blur(8px);
    }
    body.mode-light .toolbar {
      background: rgba(246, 248, 250, 0.92);
      border-bottom-color: #d0d7de;
    }
    .title {
      font-size: 14px;
      font-weight: 600;
    }
    .controls {
      display: flex;
      gap: 8px;
      align-items: center;
    }
    button {
      cursor: pointer;
      border: 1px solid #30363d;
      background: #21262d;
      color: #e6edf3;
      padding: 6px 12px;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 500;
    }
    body.mode-light button {
      border-color: #d0d7de;
      background: #ffffff;
      color: #1f2328;
    }
    button.active {
      background: #e1141a;
      border-color: #e1141a;
      color: #ffffff;
    }
    .canvas {
      padding: 28px 16px 64px;
      display: flex;
      justify-content: center;
      gap: 28px;
      flex-wrap: wrap;
    }
    .readme-frame {
      width: 100%;
      max-width: 896px;
      padding: 24px;
      border-radius: 12px;
      border: 1px solid #30363d;
      background: #0d1117;
    }
    .readme-frame.readme-light {
      background: #ffffff;
      border-color: #d0d7de;
    }
    body.mode-both .readme-frame {
      max-width: 720px;
    }
    .readme-badge {
      font-size: 11px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.65;
      margin-bottom: 14px;
    }
    .readme-light .readme-badge {
      color: #1f2328;
    }
    .stack {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    img.full {
      width: 100%;
      display: block;
    }
    .pair {
      display: flex;
      justify-content: space-between;
      gap: 2%;
    }
    .pair > a, .pair > img.half {
      width: 49%;
      display: block;
    }
    .pair > a > img.half {
      width: 100%;
      display: block;
    }
    .links-row {
      display: flex;
      justify-content: space-between;
      gap: 2.66%;
    }
    .links-row > a {
      width: 23%;
      display: block;
    }
    .links-row > a > img.quarter {
      width: 100%;
      display: block;
    }
    .hidden { display: none; }
  </style>
</head>
<body class="mode-dark">
  <div class="toolbar">
    <div class="title">${config.username} — Profile Cards Preview</div>
    <div class="controls">
      <button id="btn-dark" class="active" onclick="setMode('dark')">Dark</button>
      <button id="btn-light" onclick="setMode('light')">Light</button>
      <button id="btn-both" onclick="setMode('both')">Side-by-Side</button>
      <button onclick="location.reload()">Reload</button>
    </div>
  </div>
  <div class="canvas">
    <div id="wrap-dark" style="width:100%;max-width:896px;">${renderCardSet("dark")}</div>
    <div id="wrap-light" class="hidden" style="width:100%;max-width:896px;">${renderCardSet("light")}</div>
  </div>
  <script>
    function setMode(mode) {
      document.body.className = 'mode-' + mode;
      const darkEl = document.getElementById('wrap-dark');
      const lightEl = document.getElementById('wrap-light');
      document.getElementById('btn-dark').classList.toggle('active', mode === 'dark');
      document.getElementById('btn-light').classList.toggle('active', mode === 'light');
      document.getElementById('btn-both').classList.toggle('active', mode === 'both');
      if (mode === 'dark') {
        darkEl.classList.remove('hidden');
        lightEl.classList.add('hidden');
        darkEl.style.maxWidth = '896px';
      } else if (mode === 'light') {
        darkEl.classList.add('hidden');
        lightEl.classList.remove('hidden');
        lightEl.style.maxWidth = '896px';
      } else {
        darkEl.classList.remove('hidden');
        lightEl.classList.remove('hidden');
        darkEl.style.maxWidth = '720px';
        lightEl.style.maxWidth = '720px';
      }
    }
  </script>
</body>
</html>`;
}

async function startServer(preferredPort) {
  const config = JSON.parse(await readFile(path.join(__dirname, "config.json"), "utf8"));

  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url ?? "/", "http://localhost");
      if (reqUrl.pathname === "/") {
        const html = buildPreviewHtml(config, Date.now());
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
        res.end(html);
        return;
      }

      const relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, "");
      const targetPath = path.resolve(rootDir, relPath);
      if (!targetPath.startsWith(rootDir + path.sep)) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }

      const info = await stat(targetPath);
      if (!info.isFile()) {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }

      const ext = path.extname(targetPath).toLowerCase();
      const contentType = MIME_TYPES[ext] ?? "application/octet-stream";
      const data = await readFile(targetPath);
      res.writeHead(200, { "Content-Type": contentType, "Cache-Control": "no-store" });
      res.end(data);
    } catch {
      res.writeHead(404);
      res.end("Not Found");
    }
  });

  await new Promise((resolve, reject) => {
    server.once("error", (err) => {
      if (err.code === "EADDRINUSE") {
        server.listen(0, resolve);
      } else {
        reject(err);
      }
    });
    server.listen(preferredPort, resolve);
  });

  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : preferredPort;
  console.log(`Profile cards preview running at http://localhost:${port}`);
}

const port = Number(process.env.PORT) || 4173;
startServer(port).catch((err) => {
  console.error(err);
  process.exit(1);
});
