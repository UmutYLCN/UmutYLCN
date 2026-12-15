import { getBrandColor, renderIcon } from "./icons.mjs";
import { buildNameBitmap, seededLevel } from "./pixelFont.mjs";
import { esc, formatNumber, formatShortDate, shortHash, wrapText } from "./svg.mjs";

function sampleBadge(theme, x, y) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="96" height="22" rx="11" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1" />
      <rect x="9" y="8" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" />
      <text x="21" y="15" class="mono" font-size="10.5" font-weight="700" fill="${theme.secondary}">Sample data</text>
    </g>
  `;
}

function sectionHeader(theme, title, rightMarkup = "", x = 36, y = 40) {
  return `
    <rect x="${x}" y="${y - 13}" width="12" height="12" rx="3" fill="${theme.squares[3]}" />
    <text x="${x + 22}" y="${y - 2}" class="mono" font-size="14" font-weight="700" letter-spacing="1.4" fill="${theme.secondary}">${esc(title)}</text>
    ${rightMarkup}
  `;
}

function makeDropOrPopCss(name, holdStartPct, clearStartPct = 5, clearEndPct = 10) {
  return `
    @keyframes ${name} {
      0%, ${clearStartPct}% { opacity: 1; transform: scale(1); }
      ${clearEndPct}% { opacity: 0.08; transform: scale(0.3); }
      ${holdStartPct}%, 96% { opacity: 1; transform: scale(1); }
      100% { opacity: 1; transform: scale(1); }
    }
  `;
}

export function renderHeader(config, theme, mode, avatarGrid) {
  const width = 1280;
  const height = 420;
  const shades = theme.avatarShades;
  const gridMatrix = mode === "dark" ? avatarGrid.dark : avatarGrid.light;

  // N x N portrait on left inside 360x360 area
  const gridN = avatarGrid.size;
  const avX = 36;
  const avY = 30;
  const sqPitch = 360 / gridN;
  const sqSize = Number((sqPitch * 0.85).toFixed(2));
  const sqRx = Number((sqSize * 0.22).toFixed(2));
  const maxCoordSum = Math.max(1, (gridN - 1) * 2);

  // Group rects by (waveBucket, shadeLevel) to keep SVG compact and animation smooth
  const groups = new Map();
  for (let y = 0; y < gridN; y += 1) {
    for (let x = 0; x < gridN; x += 1) {
      const lvl = Math.min(shades.length - 1, gridMatrix[y][x]);
      const bucket = Math.min(19, Math.floor(((x + y) / maxCoordSum) * 19));
      const key = `${bucket}:${lvl}`;
      const rx = Number((avX + x * sqPitch).toFixed(2));
      const ry = Number((avY + y * sqPitch).toFixed(2));
      let list = groups.get(key);
      if (!list) {
        list = [];
        groups.set(key, list);
      }
      list.push(`<rect x="${rx}" y="${ry}" width="${sqSize}" height="${sqSize}" rx="${sqRx}"/>`);
    }
  }

  const avatarGroups = [];
  for (const [key, rects] of groups.entries()) {
    const [bucket, lvl] = key.split(":");
    avatarGroups.push(
      `<g class="av av-${bucket}" fill="${shades[Number(lvl)]}">${rects.join("")}</g>`
    );
  }

  // Name 5x7 bitmap on right
  const cols = 29;
  const rows = 9;
  const bitmap = buildNameBitmap(config.shortName, cols, rows);
  const nameX = 438;
  const nameY = 40;
  const cellSize = 21;
  const cellPitch = 27; // 29*27 - 6 = 777px, 9*27 - 6 = 237px
  const litColor = theme.squares[4];
  const sweepColor = mode === "dark" ? "#FFFFFF" : "#FF6B6E";
  const offFinal = theme.squares[0];

  const nameRects = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const on = bitmap[r][c];
      const randLvl = seededLevel(c, r);
      const fill = on ? litColor : offFinal;
      const cx = nameX + c * cellPitch;
      const cy = nameY + r * cellPitch;
      const cls = on ? `nm-on-${randLvl} col-${c}` : `nm-off-${randLvl} col-${c}`;
      nameRects.push(
        `<rect x="${cx}" y="${cy}" width="${cellSize}" height="${cellSize}" rx="4" fill="${fill}" class="nm ${cls}" />`
      );
    }
  }

  const avatarDelays = Array.from({ length: 20 }, (_, i) => {
    return `.av-${i} { animation-delay: ${(i * 0.055).toFixed(3)}s; }`;
  }).join("\n");

  const colDelays = Array.from({ length: cols }, (_, c) => {
    return `.col-${c} { animation-delay: ${(c * 0.042).toFixed(3)}s; }`;
  }).join("\n");

  const nameKeyframes = [0, 1, 2, 3]
    .map((lvl) => {
      const rc = theme.squares[lvl];
      return `
        @keyframes nm-on-${lvl} {
          0%, 3% { fill: ${litColor}; transform: scale(1); }
          8%, 14% { fill: ${rc}; transform: scale(0.92); }
          22% { fill: ${litColor}; transform: scale(1.06); }
          30% { fill: ${sweepColor}; transform: scale(1.1); }
          38%, 94% { fill: ${litColor}; transform: scale(1); }
          100% { fill: ${litColor}; transform: scale(1); }
        }
        @keyframes nm-off-${lvl} {
          0%, 3% { fill: ${offFinal}; transform: scale(1); }
          8%, 14% { fill: ${rc}; transform: scale(0.94); }
          24%, 94% { fill: ${offFinal}; transform: scale(1); }
          100% { fill: ${offFinal}; transform: scale(1); }
        }
        .nm-on-${lvl} { animation: nm-on-${lvl} 12s ease-in-out infinite; }
        .nm-off-${lvl} { animation: nm-off-${lvl} 12s ease-in-out infinite; }
      `;
    })
    .join("\n");

  const styles = `
    .nm { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      @keyframes av-fade {
        0%, 4% { opacity: 1; }
        10% { opacity: 0.06; }
        20%, 96% { opacity: 1; }
        100% { opacity: 1; }
      }
      .av { animation: av-fade 12s ease-in-out infinite; }
      ${avatarDelays}
      ${nameKeyframes}
      ${colDelays}
      @keyframes role-in {
        0%, 4% { opacity: 1; transform: translateY(0); }
        8%, 16% { opacity: 0; transform: translateY(6px); }
        28%, 94% { opacity: 1; transform: translateY(0); }
        100% { opacity: 1; transform: translateY(0); }
      }
      .role-block { animation: role-in 12s ease-out infinite; }
    }
  `;

  const roleText = config.role;
  const locText = config.location;
  const handleText = `@${config.username}`;

  const body = `
    <rect x="26" y="20" width="379" height="379" rx="12" fill="${theme.squares[0]}" opacity="0.45" stroke="${theme.border}" stroke-width="1" />
    ${avatarGroups.join("\n    ")}

    <rect x="424" y="24" width="808" height="269" rx="12" fill="${theme.squares[0]}" opacity="0.32" stroke="${theme.border}" stroke-width="1" />
    ${nameRects.join("\n    ")}

    <g class="role-block">
      <text x="438" y="334" class="mono" font-size="18.5" font-weight="700" fill="${theme.text}">${esc(roleText)}</text>
      ${renderIcon("pin", { x: 438, y: 356, size: 18, color: theme.squares[3] })}
      <text x="462" y="370" class="mono" font-size="14.5" font-weight="400" fill="${theme.secondary}">${esc(locText)}</text>

      <rect x="1080" y="350" width="145" height="28" rx="14" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1" />
      <rect x="1093" y="361" width="6" height="6" rx="1.5" fill="${theme.squares[3]}" />
      <text x="1107" y="369" class="mono" font-size="12.5" font-weight="700" fill="${theme.text}">${esc(handleText)}</text>
    </g>
  `;

  return {
    width,
    height,
    title: `${config.shortName} — GitHub Profile Header`,
    styles,
    body,
    textForFont: `${roleText}${locText}${handleText}`,
  };
}

export function renderAbout(config, theme) {
  const width = 1280;
  const commits = config.about ?? [];
  const rowGap = 52;
  const startY = 98;
  const height = startY + commits.length * rowGap + 24;

  const lineStartY = startY;
  const lineEndY = startY + Math.max(0, commits.length - 1) * rowGap;
  const lineLen = Math.max(1, lineEndY - lineStartY);

  const cmdTitle = "git log --graph --oneline";
  const rightHint = `${commits.length} commits`;

  let textForFont = `$ ${cmdTitle}${rightHint}`;
  const rowsMarkup = [];

  commits.forEach((item, idx) => {
    const y = startY + idx * rowGap;
    const hash = shortHash(`${idx}-${item.message}-${item.date}`);
    const refText = item.ref ? `(${item.ref})` : "";
    textForFont += `${hash}${refText}${item.message}${item.date}`;

    const refWidth = refText ? refText.length * 7.8 + 18 : 0;
    const msgX = 166 + (refText ? refWidth + 10 : 0);

    rowsMarkup.push(`
      <g class="commit-row row-${idx}">
        <rect x="52" y="${y - 7}" width="14" height="14" rx="3.5" fill="${idx === 0 ? theme.squares[4] : theme.squares[3]}" stroke="${theme.card}" stroke-width="2" />
        <text x="82" y="${y + 5}" class="mono" font-size="14" font-weight="700" fill="${theme.squares[3]}">${esc(hash)}</text>
        ${
          refText
            ? `<rect x="156" y="${y - 12}" width="${refWidth}" height="22" rx="6" fill="${theme.squares[1]}" stroke="${theme.squares[3]}" stroke-width="1" />
               <text x="165" y="${y + 4}" class="mono" font-size="12" font-weight="700" fill="${theme.text}">${esc(refText)}</text>`
            : ""
        }
        <text x="${msgX}" y="${y + 5}" class="mono" font-size="14.5" font-weight="400" fill="${theme.text}">${esc(item.message)}</text>
        <text x="1238" y="${y + 5}" text-anchor="end" class="mono" font-size="13" font-weight="400" fill="${theme.secondary}">${esc(item.date)}</text>
      </g>
    `);
  });

  const rowDelays = commits
    .map((_, idx) => `.row-${idx} { animation-delay: ${(idx * 0.28).toFixed(2)}s; }`)
    .join("\n");

  const styles = `
    .commit-row { transform-box: fill-box; transform-origin: left center; }
    @media (prefers-reduced-motion: no-preference) {
      @keyframes branch-draw {
        0%, 4% { stroke-dashoffset: 0; opacity: 1; }
        8% { stroke-dashoffset: ${lineLen}; opacity: 0.25; }
        28%, 94% { stroke-dashoffset: 0; opacity: 1; }
        100% { stroke-dashoffset: 0; opacity: 1; }
      }
      .branch-line {
        stroke-dasharray: ${lineLen};
        stroke-dashoffset: 0;
        animation: branch-draw 12s ease-out infinite;
      }
      @keyframes row-pop {
        0%, 4% { opacity: 1; transform: translateX(0); }
        9%, 13% { opacity: 0; transform: translateX(-10px); }
        21%, 94% { opacity: 1; transform: translateX(0); }
        100% { opacity: 1; transform: translateX(0); }
      }
      .commit-row { animation: row-pop 12s ease-out infinite; }
      ${rowDelays}
    }
  `;

  const body = `
    <text x="36" y="44" class="mono" font-size="14" font-weight="700" fill="${theme.squares[3]}">$</text>
    <text x="54" y="44" class="mono" font-size="14" font-weight="700" fill="${theme.text}">${esc(cmdTitle)}</text>
    <text x="1238" y="44" text-anchor="end" class="mono" font-size="12.5" font-weight="400" fill="${theme.secondary}">${esc(rightHint)}</text>
    <line x1="36" y1="62" x2="1244" y2="62" stroke="${theme.border}" stroke-width="1" />

    <line x1="59" y1="${lineStartY}" x2="59" y2="${lineEndY}" stroke="${theme.squares[2]}" stroke-width="3" stroke-linecap="round" class="branch-line" />
    ${rowsMarkup.join("\n    ")}
  `;

  return {
    width,
    height,
    title: "About — git log",
    styles,
    body,
    textForFont,
  };
}

export function renderStack(config, theme, mode = "dark") {
  const width = 1280;
  const tools = (config.stack ?? []).slice(0, 24);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const tile = 132;
  const gap = 18;
  const totalGridW = cols * tile + (cols - 1) * gap; // 1182px
  const startX = (width - totalGridW) / 2; // 49px
  const startY = 82;
  const height = startY + rows * tile + Math.max(0, rows - 1) * gap + 32;

  const heading = "STACK";
  const countLabel = `${tools.length} tools`;
  let textForFont = `${heading}${countLabel}`;

  const tilesMarkup = [];
  const totalSlots = rows * cols;
  for (let idx = 0; idx < totalSlots; idx += 1) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (tile + gap);
    const y = startY + row * (tile + gap);
    const tool = tools[idx];

    if (!tool) {
      tilesMarkup.push(`
        <g class="stack-tile tile-${idx}">
          <rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="12" fill="${theme.squares[0]}" opacity="0.45" stroke="${theme.border}" stroke-width="1" />
          <rect x="${x + tile / 2 - 7}" y="${y + tile / 2 - 7}" width="14" height="14" rx="3" fill="${theme.squares[1]}" opacity="0.55" />
        </g>
      `);
      continue;
    }

    textForFont += tool;
    const iconSvg = renderIcon(tool, {
      x: x + tile / 2 - 23,
      y: y + 24,
      size: 46,
      color: getBrandColor(tool, mode),
    });

    tilesMarkup.push(`
      <g class="stack-tile tile-${idx}">
        <rect x="${x}" y="${y}" width="${tile}" height="${tile}" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.5" />
        ${iconSvg}
        <text x="${x + tile / 2}" y="${y + 104}" text-anchor="middle" class="mono" font-size="13" font-weight="700" fill="${theme.text}">${esc(tool)}</text>
      </g>
    `);
  }

  const tileDelays = Array.from({ length: totalSlots }, (_, idx) => {
    return `.tile-${idx} { animation-delay: ${(idx * 0.055).toFixed(2)}s; }`;
  }).join("\n");

  const styles = `
    .stack-tile { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      @keyframes tile-flip {
        0%, 4% { opacity: 1; transform: scaleX(1); }
        9%, 13% { opacity: 0.1; transform: scaleX(0.05); }
        20%, 94% { opacity: 1; transform: scaleX(1); }
        100% { opacity: 1; transform: scaleX(1); }
      }
      .stack-tile { animation: tile-flip 12s ease-out infinite; }
      ${tileDelays}
    }
  `;

  const body = `
    ${sectionHeader(theme, heading, `<text x="1231" y="38" text-anchor="end" class="mono" font-size="12.5" font-weight="400" fill="${theme.secondary}">${esc(countLabel)}</text>`, 49, 40)}
    ${tilesMarkup.join("\n    ")}
  `;

  return {
    width,
    height,
    title: "Tech Stack",
    styles,
    body,
    textForFont,
  };
}

export function renderStats(theme, data, isSample) {
  const width = 630;
  const height = 380;
  const stats = data.stats ?? {};
  const metrics = [
    { label: "Commits", value: stats.commits ?? 0 },
    { label: "PRs", value: stats.prs ?? 0 },
    { label: "Issues", value: stats.issues ?? 0 },
    { label: "Stars", value: stats.stars ?? 0 },
    { label: "Repos", value: stats.repos ?? 0 },
  ];

  const heading = "STATS";
  let textForFont = `${heading}${isSample ? "Sample data" : ""}`;

  const blockW = 62;
  const blockH = 16;
  const blockGap = 5;
  const baseBottomY = 318;
  const xCenters = [95, 205, 315, 425, 535];
  const maxBlocks = 10;

  const towersMarkup = [];
  let maxDelayIdx = 0;

  metrics.forEach((m, colIdx) => {
    const cx = xCenters[colIdx];
    const x = cx - blockW / 2;
    const valStr = formatNumber(m.value);
    textForFont += `${m.label}${valStr}`;

    const blocksCount =
      m.value <= 0
        ? 1
        : Math.min(maxBlocks, Math.max(2, Math.round(Math.log10(m.value + 1) * 3.1)));

    const blocks = [];
    for (let b = 0; b < blocksCount; b += 1) {
      const by = baseBottomY - (b + 1) * blockH - b * blockGap;
      const shadeIdx = Math.min(4, 1 + Math.floor((b / Math.max(1, blocksCount - 1)) * 3));
      const dIdx = colIdx * 3 + b;
      maxDelayIdx = Math.max(maxDelayIdx, dIdx);
      blocks.push(
        `<rect x="${x}" y="${by}" width="${blockW}" height="${blockH}" rx="4" fill="${theme.squares[shadeIdx]}" class="stat-blk sb-${dIdx}" />`
      );
    }

    const topY = baseBottomY - blocksCount * blockH - (blocksCount - 1) * blockGap - 14;
    towersMarkup.push(`
      ${blocks.join("\n      ")}
      <text x="${cx}" y="${topY}" text-anchor="middle" class="mono stat-val sv-${colIdx}" font-size="16" font-weight="700" fill="${theme.text}">${esc(valStr)}</text>
      <text x="${cx}" y="348" text-anchor="middle" class="mono" font-size="12.5" font-weight="400" fill="${theme.secondary}">${esc(m.label)}</text>
    `);
  });

  const blockDelays = Array.from({ length: maxDelayIdx + 1 }, (_, i) => {
    return `.sb-${i} { animation-delay: ${(i * 0.06).toFixed(2)}s; }`;
  }).join("\n");

  const valDelays = metrics
    .map((_, colIdx) => `.sv-${colIdx} { animation-delay: ${(colIdx * 0.18 + 0.3).toFixed(2)}s; }`)
    .join("\n");

  const styles = `
    .stat-blk, .stat-val { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      @keyframes block-drop {
        0%, 4% { opacity: 1; transform: translateY(0); }
        9%, 13% { opacity: 0; transform: translateY(-28px); }
        21%, 94% { opacity: 1; transform: translateY(0); }
        100% { opacity: 1; transform: translateY(0); }
      }
      @keyframes val-pop {
        0%, 4% { opacity: 1; transform: scale(1); }
        9%, 16% { opacity: 0; transform: scale(0.75); }
        24%, 94% { opacity: 1; transform: scale(1); }
        100% { opacity: 1; transform: scale(1); }
      }
      .stat-blk { animation: block-drop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite; }
      .stat-val { animation: val-pop 12s ease-out infinite; }
      ${blockDelays}
      ${valDelays}
    }
  `;

  const body = `
    ${sectionHeader(theme, heading, isSample ? sampleBadge(theme, 502, 21) : "", 32, 38)}
    <line x1="44" y1="322" x2="586" y2="322" stroke="${theme.border}" stroke-width="1.5" />
    ${towersMarkup.join("\n    ")}
  `;

  return {
    width,
    height,
    title: "GitHub Stats",
    styles,
    body,
    textForFont,
  };
}

export function renderLanguages(theme, mode, data, isSample) {
  const width = 630;
  const height = 380;
  const heading = "LANGUAGES";
  let textForFont = `${heading}${isSample ? "Sample data" : ""}`;

  const rawLangs = (data.languages ?? []).filter((l) => l.size > 0);
  const totalBytes = rawLangs.reduce((s, l) => s + l.size, 0) || 1;

  // Top 5 + Other
  const top = rawLangs.slice(0, 5);
  const restBytes = rawLangs.slice(5).reduce((s, l) => s + l.size, 0);
  if (restBytes > 0) {
    top.push({ name: "Other", size: restBytes });
  }

  // Largest-remainder rounding to exactly 100 squares
  const exact = top.map((l) => ({
    name: l.name,
    raw: (l.size / totalBytes) * 100,
  }));
  const floored = exact.map((e) => ({
    name: e.name,
    count: Math.floor(e.raw),
    rem: e.raw - Math.floor(e.raw),
  }));
  let diff = 100 - floored.reduce((s, f) => s + f.count, 0);
  const byRem = [...floored].sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < diff && i < byRem.length; i += 1) {
    byRem[i].count += 1;
  }

  const palette =
    mode === "dark"
      ? ["#FF5A5E", "#E1141A", "#FFA07A", "#D97757", "#B84A62", "#7A5E5A"]
      : ["#E1141A", "#9A0B10", "#F06A54", "#C94A29", "#7C2D3E", "#7A5E5A"];

  const entries = floored
    .filter((f) => f.count > 0)
    .map((f, idx) => ({
      ...f,
      color: palette[idx % palette.length],
    }));

  const squaresColors = [];
  for (const entry of entries) {
    for (let i = 0; i < entry.count; i += 1) {
      squaresColors.push(entry.color);
    }
  }
  while (squaresColors.length < 100) {
    squaresColors.push(theme.squares[0]);
  }

  const gridX = 36;
  const gridY = 82;
  const sq = 22;
  const gap = 4; // 10*22 + 9*4 = 256px
  const gridRects = [];

  for (let i = 0; i < 100; i += 1) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * (sq + gap);
    const y = gridY + r * (sq + gap);
    const bucket = Math.min(24, Math.floor((i / 99) * 24));
    gridRects.push(
      `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${squaresColors[i]}" class="lang-sq lq-${bucket}" />`
    );
  }

  const legendX = 330;
  const legendY = 98;
  const legendRows = entries.map((entry, idx) => {
    const y = legendY + idx * 42;
    const pctStr = `${entry.count}%`;
    textForFont += `${entry.name}${pctStr}`;
    return `
      <g class="lang-row lr-${idx}">
        <rect x="${legendX}" y="${y - 12}" width="16" height="16" rx="4" fill="${entry.color}" />
        <text x="${legendX + 26}" y="${y + 1}" class="mono" font-size="14" font-weight="700" fill="${theme.text}">${esc(entry.name)}</text>
        <text x="594" y="${y + 1}" text-anchor="end" class="mono" font-size="14" font-weight="400" fill="${theme.secondary}">${esc(pctStr)}</text>
      </g>
    `;
  });

  const sqDelays = Array.from({ length: 25 }, (_, i) => {
    return `.lq-${i} { animation-delay: ${(i * 0.055).toFixed(2)}s; }`;
  }).join("\n");

  const rowDelays = entries
    .map((_, idx) => `.lr-${idx} { animation-delay: ${(idx * 0.14 + 0.1).toFixed(2)}s; }`)
    .join("\n");

  const styles = `
    .lang-sq, .lang-row { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      ${makeDropOrPopCss("lq-pop", 20, 4, 9)}
      .lang-sq { animation: lq-pop 12s ease-out infinite; }
      @keyframes lr-in {
        0%, 4% { opacity: 1; transform: translateX(0); }
        9%, 14% { opacity: 0; transform: translateX(8px); }
        22%, 94% { opacity: 1; transform: translateX(0); }
        100% { opacity: 1; transform: translateX(0); }
      }
      .lang-row { animation: lr-in 12s ease-out infinite; }
      ${sqDelays}
      ${rowDelays}
    }
  `;

  const body = `
    ${sectionHeader(theme, heading, isSample ? sampleBadge(theme, 502, 21) : "", 32, 38)}
    ${gridRects.join("\n    ")}
    ${legendRows.join("\n    ")}
  `;

  return {
    width,
    height,
    title: "Top Languages",
    styles,
    body,
    textForFont,
  };
}

export function renderStreak(theme, mode, data, isSample) {
  const width = 1280;
  const height = 340;
  const heading = "STREAK";
  const days = data.calendar?.days ?? [];
  const longestDates = data.streak?.longest?.dates ?? [];
  const longestIndexMap = new Map(longestDates.map((d, idx) => [d, idx]));
  const peakColor = mode === "dark" ? "#FF8A8D" : "#E1141A";

  // Align days into Sunday-start week columns (up to 53 cols)
  const firstDate = days[0]?.date ? new Date(`${days[0].date}T00:00:00Z`) : new Date();
  const leadingPad = firstDate.getUTCDay(); // 0=Sun..6=Sat
  const padded = [...Array(leadingPad).fill(null), ...days];
  const numCols = Math.ceil(padded.length / 7);

  const gridX = 56;
  const gridY = 104;
  const sq = 12;
  const gap = 3.5; // 53*15.5 = 821.5px -> ends around x=877
  const pitch = sq + gap;

  let textForFont = `${heading}${isSample ? "Sample data" : ""}LessMoreMonWedFri`;

  const monthLabels = [];
  let lastMonth = -1;
  const cellRects = [];

  for (let c = 0; c < numCols; c += 1) {
    const colWave = Math.min(25, Math.floor((c / Math.max(1, numCols - 1)) * 25));
    for (let r = 0; r < 7; r += 1) {
      const idx = c * 7 + r;
      const day = padded[idx];
      if (!day) continue;

      if (r === 0 || (c === 0 && day)) {
        const dt = new Date(`${day.date}T00:00:00Z`);
        const m = dt.getUTCMonth();
        if (m !== lastMonth && c < numCols - 2) {
          lastMonth = m;
          const mLabel = dt.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
          textForFont += mLabel;
          monthLabels.push(
            `<text x="${(gridX + c * pitch).toFixed(1)}" y="90" class="mono" font-size="11" fill="${theme.secondary}">${esc(mLabel)}</text>`
          );
        }
      }

      const x = (gridX + c * pitch).toFixed(1);
      const y = (gridY + r * pitch).toFixed(1);
      const streakPos = longestIndexMap.get(day.date);

      if (streakPos !== undefined) {
        const stepBucket = Math.min(24, streakPos);
        cellRects.push(
          `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${peakColor}" stroke="${theme.text}" stroke-width="0.8" class="cal-sq cal-ls ls-${stepBucket}" />`
        );
      } else {
        const fill = theme.squares[day.level ?? 0];
        cellRects.push(
          `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${fill}" class="cal-sq cw-${colWave}" />`
        );
      }
    }
  }

  // Right-side stat cards
  const totalStr = formatNumber(data.calendar?.totalContributions ?? 0);
  const totalRange = `${formatShortDate(data.calendar?.startDate)} – ${formatShortDate(data.calendar?.endDate)}`;
  const curLen = `${data.streak?.current?.length ?? 0} days`;
  const curRange =
    data.streak?.current?.length > 0
      ? `${formatShortDate(data.streak.current.startDate)} – ${formatShortDate(data.streak.current.endDate)}`
      : "No active streak";
  const longLen = `${data.streak?.longest?.length ?? 0} days`;
  const longRange =
    data.streak?.longest?.length > 0
      ? `${formatShortDate(data.streak.longest.startDate)} – ${formatShortDate(data.streak.longest.endDate)}`
      : "—";

  const cards = [
    { label: "Total Contributions", value: totalStr, sub: totalRange, accent: theme.squares[3] },
    { label: "Current Streak", value: curLen, sub: curRange, accent: theme.squares[2] },
    { label: "Longest Streak", value: longLen, sub: longRange, accent: peakColor },
  ];

  const statPanelX = 916;
  const statPanelW = 328;
  const statCardsMarkup = cards
    .map((card, idx) => {
      const cy = 78 + idx * 78;
      textForFont += `${card.label}${card.value}${card.sub}`;
      return `
        <g>
          <rect x="${statPanelX}" y="${cy}" width="${statPanelW}" height="68" rx="10" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2" />
          <rect x="${statPanelX + 12}" y="${cy + 14}" width="6" height="40" rx="3" fill="${card.accent}" />
          <text x="${statPanelX + 28}" y="${cy + 25}" class="mono" font-size="11.5" font-weight="400" fill="${theme.secondary}">${esc(card.label)}</text>
          <text x="${statPanelX + 28}" y="${cy + 47}" class="mono" font-size="18" font-weight="700" fill="${theme.text}">${esc(card.value)}</text>
          <text x="${statPanelX + statPanelW - 14}" y="${cy + 47}" text-anchor="end" class="mono" font-size="10.5" fill="${theme.secondary}">${esc(card.sub)}</text>
        </g>
      `;
    })
    .join("\n    ");

  const waveDelays = Array.from({ length: 26 }, (_, i) => {
    return `.cw-${i} { animation-delay: ${(i * 0.04).toFixed(2)}s; }`;
  }).join("\n");

  const streakDelays = Array.from({ length: 25 }, (_, i) => {
    return `.ls-${i} { animation-delay: ${(i * 0.055).toFixed(3)}s; }`;
  }).join("\n");

  const styles = `
    .cal-sq { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      ${makeDropOrPopCss("cal-pop", 18, 4, 9)}
      .cal-sq { animation: cal-pop 13s ease-out infinite; }
      @keyframes streak-light {
        0%, 4% { fill: ${peakColor}; transform: scale(1); }
        9%, 20% { fill: ${theme.squares[1]}; transform: scale(0.85); }
        28% { fill: ${peakColor}; transform: scale(1.22); }
        34%, 94% { fill: ${peakColor}; transform: scale(1); }
        100% { fill: ${peakColor}; transform: scale(1); }
      }
      .cal-ls { animation: streak-light 13s ease-out infinite; }
      ${waveDelays}
      ${streakDelays}
    }
  `;

  const legendY = 236;
  const legendSwatches = theme.squares
    .map(
      (col, idx) =>
        `<rect x="${746 + idx * 17}" y="${legendY}" width="12" height="12" rx="3" fill="${col}" />`
    )
    .join("");

  const body = `
    ${sectionHeader(theme, heading, isSample ? sampleBadge(theme, 1148, 21) : "", 36, 40)}

    <text x="48" y="${(gridY + pitch * 1 + 10).toFixed(1)}" text-anchor="end" class="mono" font-size="10.5" fill="${theme.secondary}">Mon</text>
    <text x="48" y="${(gridY + pitch * 3 + 10).toFixed(1)}" text-anchor="end" class="mono" font-size="10.5" fill="${theme.secondary}">Wed</text>
    <text x="48" y="${(gridY + pitch * 5 + 10).toFixed(1)}" text-anchor="end" class="mono" font-size="10.5" fill="${theme.secondary}">Fri</text>

    ${monthLabels.join("\n    ")}
    ${cellRects.join("\n    ")}

    <text x="738" y="${legendY + 10}" text-anchor="end" class="mono" font-size="11" fill="${theme.secondary}">Less</text>
    ${legendSwatches}
    <text x="836" y="${legendY + 10}" class="mono" font-size="11" fill="${theme.secondary}">More</text>

    ${statCardsMarkup}
  `;

  return {
    width,
    height,
    title: "Contribution Streak",
    styles,
    body,
    textForFont,
  };
}

export function renderProjectsHeading(theme) {
  const width = 1280;
  const height = 72;
  const title = "PROJECTS";
  const sub = "Selected repositories";

  const squares = theme.squares
    .map(
      (col, idx) =>
        `<rect x="${1146 + idx * 20}" y="29" width="14" height="14" rx="3.5" fill="${col}" class="ph-sq ps-${idx}" />`
    )
    .join("");

  const styles = `
    .ph-sq { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      ${makeDropOrPopCss("ph-pop", 20, 4, 10)}
      .ph-sq { animation: ph-pop 11s ease-out infinite; }
      ${[0, 1, 2, 3, 4].map((i) => `.ps-${i} { animation-delay: ${(i * 0.1).toFixed(2)}s; }`).join("\n")}
    }
  `;

  const body = `
    ${sectionHeader(theme, title, `<text x="166" y="38" class="mono" font-size="12.5" fill="${theme.secondary}">— ${esc(sub)}</text>`, 36, 40)}
    ${squares}
  `;

  return {
    width,
    height,
    title: "Projects",
    styles,
    body,
    textForFont: `${title}— ${sub}`,
  };
}

export function renderProjectCard(project, index, theme) {
  const width = 630;
  const height = 214;
  const lines = wrapText(project.description, 68, 2);
  const tags = (project.tags ?? []).slice(0, 3);
  const langName = project.language ?? "Code";
  const langColor = project.languageColor ?? theme.squares[3];

  let textForFont = `${project.name}${lines.join("")}${langName}${tags.join("")}`;

  let tagX = 160;
  const tagsMarkup = tags
    .map((tag) => {
      const tw = tag.length * 7.2 + 20;
      const out = `
        <rect x="${tagX}" y="158" width="${tw.toFixed(1)}" height="24" rx="6" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1" />
        <text x="${(tagX + tw / 2).toFixed(1)}" y="174" text-anchor="middle" class="mono" font-size="11.5" font-weight="400" fill="${theme.secondary}">${esc(tag)}</text>
      `;
      tagX += tw + 8;
      return out;
    })
    .join("");

  const accentSquares = Array.from({ length: 6 }, (_, i) => {
    const shade = theme.squares[Math.min(4, Math.max(1, i % 5))];
    return `<rect x="${30 + i * 16}" y="22" width="10" height="10" rx="2.5" fill="${shade}" class="pr-sq pr-${i}" />`;
  }).join("");

  const styles = `
    .pr-sq, .pr-body { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      ${makeDropOrPopCss("pr-pop", 20, 4, 10)}
      .pr-sq { animation: pr-pop 11s ease-out infinite; }
      ${[0, 1, 2, 3, 4, 5].map((i) => `.pr-${i} { animation-delay: ${(i * 0.08 + index * 0.1).toFixed(2)}s; }`).join("\n")}
      @keyframes pr-fade {
        0%, 4% { opacity: 1; transform: translateY(0); }
        9%, 14% { opacity: 0.25; transform: translateY(4px); }
        22%, 94% { opacity: 1; transform: translateY(0); }
        100% { opacity: 1; transform: translateY(0); }
      }
      .pr-body { animation: pr-fade 11s ease-out infinite; animation-delay: ${(index * 0.12).toFixed(2)}s; }
    }
  `;

  const body = `
    ${accentSquares}
    ${renderIcon("arrow", { x: 576, y: 22, size: 22, color: theme.secondary })}
    <g class="pr-body">
      <text x="30" y="68" class="mono" font-size="20" font-weight="700" fill="${theme.text}">${esc(project.name)}</text>
      <text x="30" y="102" class="mono" font-size="13.5" fill="${theme.secondary}">${esc(lines[0] ?? "")}</text>
      <text x="30" y="124" class="mono" font-size="13.5" fill="${theme.secondary}">${esc(lines[1] ?? "")}</text>

      <circle cx="37" cy="170" r="6" fill="${langColor}" />
      <text x="51" y="174.5" class="mono" font-size="12.5" font-weight="700" fill="${theme.text}">${esc(langName)}</text>
      ${tagsMarkup}
    </g>
  `;

  return {
    width,
    height,
    title: `Project: ${project.name}`,
    styles,
    body,
    textForFont,
  };
}

export function renderLinkCard(link, index, theme) {
  const width = 300;
  const height = 88;
  const textForFont = `${link.label}${link.handle}`;

  const styles = `
    .lk-sq { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      ${makeDropOrPopCss("lk-pop", 20, 4, 10)}
      .lk-sq { animation: lk-pop 10.5s ease-out infinite; animation-delay: ${(index * 0.12).toFixed(2)}s; }
    }
  `;

  const body = `
    <rect x="16" y="18" width="52" height="52" rx="12" fill="${theme.squares[0]}" stroke="${theme.border}" stroke-width="1.2" class="lk-sq" />
    ${renderIcon(link.icon, { x: 28, y: 30, size: 28, color: theme.squares[4] })}
    <text x="82" y="40" class="mono" font-size="16" font-weight="700" fill="${theme.text}">${esc(link.label)}</text>
    <text x="82" y="62" class="mono" font-size="12" fill="${theme.secondary}">${esc(link.handle)}</text>
    ${renderIcon("arrow", { x: 262, y: 34, size: 18, color: theme.secondary })}
  `;

  return {
    width,
    height,
    title: `Link: ${link.label}`,
    styles,
    body,
    textForFont,
  };
}

export function renderFooter(theme) {
  const width = 1280;
  const height = 116;
  const cmd = "git push origin main";
  const doneMsg = "Everything up-to-date";
  const barCount = 30;
  const barX = 330;
  const barY = 47;
  const sq = 16;
  const gap = 4; // 30*20 - 4 = 596px -> ends at 926

  const bars = [];
  for (let i = 0; i < barCount; i += 1) {
    const shade = theme.squares[Math.min(4, 1 + Math.floor((i / (barCount - 1)) * 3.5))];
    bars.push(
      `<rect x="${barX + i * (sq + gap)}" y="${barY}" width="${sq}" height="${sq}" rx="3.5" fill="${shade}" class="ft-sq fs-${i}" />`
    );
  }

  const barDelays = Array.from({ length: barCount }, (_, i) => {
    return `.fs-${i} { animation-delay: ${(i * 0.045).toFixed(3)}s; }`;
  }).join("\n");

  const styles = `
    .ft-sq, .ft-done { transform-box: fill-box; transform-origin: center; }
    @media (prefers-reduced-motion: no-preference) {
      @keyframes ft-fill {
        0%, 4% { fill: ${theme.squares[4]}; opacity: 1; transform: scale(1); }
        8%, 12% { fill: ${theme.squares[0]}; opacity: 0.4; transform: scale(0.85); }
        18%, 94% { opacity: 1; transform: scale(1); }
        100% { opacity: 1; transform: scale(1); }
      }
      .ft-sq { animation: ft-fill 11s ease-out infinite; }
      @keyframes ft-done-in {
        0%, 4% { opacity: 1; transform: translateX(0); }
        8%, 26% { opacity: 0; transform: translateX(6px); }
        34%, 94% { opacity: 1; transform: translateX(0); }
        100% { opacity: 1; transform: translateX(0); }
      }
      .ft-done { animation: ft-done-in 11s ease-out infinite; }
      ${barDelays}
    }
  `;

  const body = `
    <text x="36" y="61" class="mono" font-size="15" font-weight="700" fill="${theme.squares[3]}">$</text>
    <text x="56" y="61" class="mono" font-size="15" font-weight="700" fill="${theme.text}">${esc(cmd)}</text>
    ${bars.join("\n    ")}
    <g class="ft-done">
      <rect x="962" y="48" width="14" height="14" rx="3.5" fill="${theme.squares[4]}" />
      <text x="988" y="61" class="mono" font-size="14.5" font-weight="700" fill="${theme.text}">${esc(doneMsg)}</text>
    </g>
  `;

  return {
    width,
    height,
    title: "Footer — git push origin main",
    styles,
    body,
    textForFont: `$ ${cmd}${doneMsg}`,
  };
}
